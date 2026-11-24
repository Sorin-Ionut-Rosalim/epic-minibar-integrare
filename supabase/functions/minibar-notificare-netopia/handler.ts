// POST /functions/v1/minibar-notificare-netopia — NETOPIA anunță aici rezultatul fiecărei plăți (IPN).
//
// Notificarea se acceptă doar dacă semnătura ei se verifică (vezi verifyIpn). Apoi:
//   plătită → comanda „platita”; refuzată → „esuata” + stocul înapoi; rambursată → „anulata”.
// Fiecare notificare, validă sau nu, se salvează în minibar_payment_notifications.
// NETOPIA poate trimite aceeași notificare de mai multe ori; funcțiile din baza de date o ignoră a doua oară.
import type { ServerConfig } from '../_minibar/config.ts';
import { json } from '../_minibar/http.ts';
import { ipnAnswer, paymentOutcome, verifyIpn } from '../_minibar/netopia.ts';
import type { Db } from '../_minibar/types.ts';

interface Deps {
  config: ServerConfig;
  db: Db;
  now?: number;
}

function tryParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { text: text.slice(0, 2000) };
  }
}

export async function handleNotification(req: Request, deps: Deps): Promise<Response> {
  const { config, db } = deps;
  if (req.method !== 'POST') return json({ error: 'Metodă nepermisă.' }, 405);

  const rawBody = await req.text();
  const check = await verifyIpn({
    token: req.headers.get('Verification-Token'),
    rawBody,
    publicKeyPem: config.publicKeyPem,
    posSignature: config.posSignature,
    now: deps.now,
  });

  if (!check.ok) {
    console.warn('Notificare respinsă:', check.reason);
    await db.logNotification({
      providerOrderId: null,
      providerStatus: null,
      verified: false,
      result: `respinsă: ${check.reason}`,
      payload: tryParse(rawBody),
    });
    return json(ipnAnswer(2, check.reason, 0x10000101));
  }

  const { payment, order } = check.payload;
  const outcome = paymentOutcome(payment.status);
  const bankMessage = payment.message ? String(payment.message) : '';
  let result: string;

  try {
    switch (outcome) {
      case 'platita': {
        // Plătit doar suma exactă, în lei. Altfel comanda rămâne neplătită și se vede în jurnal.
        if (payment.currency !== undefined && payment.currency !== 'RON') throw new Error(`MONEDA_GRESITA:${payment.currency}`);
        const amountBani = typeof payment.amount === 'number' ? Math.round(payment.amount * 100) : null;
        const o = await db.markPaid(order.orderID, payment.ntpID ?? null, amountBani);
        result = `plătită → ${o.status}`;
        break;
      }
      case 'refuzata': {
        const o = await db.markFailed(order.orderID, bankMessage || 'Plata a fost refuzată.');
        result = `refuzată → ${o.status}`;
        break;
      }
      case 'anulata_dupa_plata': {
        const o = await db.markReversed(order.orderID, bankMessage || 'Plata a fost anulată sau rambursată la NETOPIA.');
        result = `anulată/rambursată → ${o.status}`;
        break;
      }
      default:
        result = `în așteptare (status ${payment.status}), nicio schimbare`;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const permanent = /^(COMANDA_NEGASITA|SUMA_DIFERITA|MONEDA_GRESITA)/.test(message);
    await db.logNotification({
      providerOrderId: order.orderID,
      providerStatus: payment.status,
      verified: true,
      result: `eroare: ${message}`,
      payload: check.payload,
    });
    // Comandă necunoscută sau sumă/monedă greșită: n-are rost să reîncerce. Altă eroare (ex. baza de date):
    // NETOPIA reîncearcă.
    return json(ipnAnswer(permanent ? 2 : 1, message, 0x10000101));
  }

  await db.logNotification({
    providerOrderId: order.orderID,
    providerStatus: payment.status,
    verified: true,
    result,
    payload: check.payload,
  });
  return json(ipnAnswer(0));
}
