// POST /functions/v1/minibar-creare-plata — pornește o plată NETOPIA pentru coșul clientului.
//
// Primește: { items: [{productId, quantity}], room, email, returnUrl, lang? ('ro' | 'en' | 'de') }
// Întoarce:  { orderId, accessToken, paymentUrl }; browserul trimite apoi clientul la paymentUrl.
// La eroare: { error, code?, params? }; `error` e mesajul în română, `code` îl traduce pagina în limba aleasă.
//
// Pașii: verifică datele → rezervă stocul și creează comanda „in_asteptare” (prețurile din baza de date)
// → cere plata la NETOPIA → dacă NETOPIA refuză, comanda devine „esuata” și stocul se eliberează.
import { BILLING_DEFAULTS, HOTEL_ADDRESS, ROOMS, type ServerConfig } from '../_minibar/config.ts';
import { corsHeaders, json } from '../_minibar/http.ts';
import { buildStartRequest, startPayment } from '../_minibar/netopia.ts';
import type { Db } from '../_minibar/types.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Deps {
  config: ServerConfig;
  db: Db;
  fetchFn?: typeof fetch;
}

// Mesajele de eroare din minibar_create_pending_order, pe înțelesul clientului.
export function customerMessage(dbError: string): string {
  const [code, name, available] = dbError.split(':');
  switch (code) {
    case 'COS_GOL':
      return 'Coșul este gol.';
    case 'CANTITATE_INVALIDA':
      return 'Cantitatea nu este validă.';
    case 'PRODUS_INDISPONIBIL':
      return `„${name}” nu mai este disponibil.`;
    case 'PREA_MULTE_PLATI_IN_CURS':
      return 'Sunt prea multe plăți în curs. Te rugăm să încerci din nou peste câteva minute.';
    case 'STOC_INSUFICIENT':
      return `Stoc insuficient pentru „${name}” (au mai rămas ${available}).`;
    default:
      return 'A apărut o eroare. Te rugăm să încerci din nou.';
  }
}

export async function handleCreatePayment(req: Request, deps: Deps): Promise<Response> {
  const { config, db } = deps;
  const origin = req.headers.get('Origin');
  const cors = corsHeaders(origin, config.allowedOrigins);
  const reply = (body: unknown, status = 200) => json(body, status, cors);

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Metodă nepermisă.' }, 405);
  if (origin === null || !config.allowedOrigins.includes(origin)) return reply({ error: 'Origine nepermisă.' }, 403);

  // --- Datele primite
  let body: { items?: unknown; room?: unknown; email?: unknown; returnUrl?: unknown; lang?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply({ error: 'Cerere invalidă.' }, 400);
  }

  const items = Array.isArray(body.items) ? body.items : [];
  const validItems =
    items.length > 0 &&
    items.length <= 30 &&
    items.every(
      (i) =>
        typeof i?.productId === 'string' &&
        i.productId.length <= 100 &&
        Number.isInteger(i?.quantity) &&
        i.quantity >= 1 &&
        i.quantity <= 10,
    );
  if (!validItems) return reply({ error: 'Coșul nu este valid.', code: 'COS_INVALID' }, 400);

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!EMAIL_RE.test(email) || email.length > 200) return reply({ error: 'Adresa de email nu este validă.', code: 'EMAIL_INVALID' }, 400);

  const room = body.room === null || body.room === undefined || body.room === '' ? null : body.room;
  if (room !== null && (typeof room !== 'string' || !ROOMS.includes(room))) {
    return reply({ error: 'Camera nu este validă.', code: 'CAMERA_INVALIDA' }, 400);
  }

  // Clientul revine pe aceeași adresă de pe care a pornit plata (și doar pe una permisă).
  let returnBase: URL;
  try {
    returnBase = new URL(String(body.returnUrl));
  } catch {
    return reply({ error: 'Adresa de întoarcere nu este validă.' }, 400);
  }
  if (returnBase.origin !== origin) return reply({ error: 'Adresa de întoarcere nu este permisă.' }, 400);

  // --- Comanda și rezervarea stocului
  const cleanItems = items.map((i: { productId: string; quantity: number }) => ({
    productId: i.productId,
    quantity: i.quantity,
  }));
  let order;
  try {
    order = await db.createPendingOrder(cleanItems, room, email);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const known = /^(COS_GOL|CANTITATE_INVALIDA|PRODUS_INDISPONIBIL|STOC_INSUFICIENT|PREA_MULTE_PLATI_IN_CURS)/.test(message);
    const busy = message.startsWith('PREA_MULTE_PLATI_IN_CURS');
    if (!known) console.error('minibar_create_pending_order:', message);
    const [code, name = '', available = ''] = message.split(':');
    const details = known ? { code, params: { name, available } } : {};
    return reply({ error: customerMessage(message), ...details }, busy ? 429 : known ? 409 : 500);
  }

  // --- Plata la NETOPIA
  // returnUrl = adresa minibarului în site (ex. https://epicboutique.ro/minibar); clientul revine pe …/plata.
  const redirectUrl = new URL('plata', returnBase.href.endsWith('/') ? returnBase : `${returnBase.href}/`);
  redirectUrl.searchParams.set('comanda', order.id);
  redirectUrl.searchParams.set('cheie', order.access_token);

  const request = buildStartRequest({
    posSignature: config.posSignature,
    notifyUrl: config.notifyUrl,
    redirectUrl: redirectUrl.href,
    language: body.lang === 'ro' || body.lang === undefined ? 'ro' : 'en', // pagina NETOPIA: română sau engleză
    orderId: order.provider_order_id,
    description: `Minibar Epic Boutique, comanda ${order.number}`,
    amountBani: order.total_bani,
    billing: {
      ...BILLING_DEFAULTS,
      email,
      details: room ? `${HOTEL_ADDRESS}, ${room}` : HOTEL_ADDRESS,
    },
    products: order.lines.map((l) => ({
      name: l.name,
      code: l.productId,
      priceBani: l.unitPriceBani,
      quantity: l.quantity,
    })),
  });

  const started = await startPayment(config.netopiaEnv, config.apiKey, request, deps.fetchFn);
  if (!started.ok) {
    console.error('NETOPIA start:', started.message);
    try {
      await db.markFailed(order.provider_order_id, `Plata nu a putut fi pornită (${started.message})`);
    } catch (error) {
      console.error('mark_order_failed:', error);
    }
    return reply({ error: 'Plata nu a putut fi pornită. Te rugăm să încerci din nou.', code: 'PLATA_NEPORNITA' }, 502);
  }

  try {
    await db.setPaymentId(order.id, started.ntpId);
  } catch (error) {
    console.error('setPaymentId:', error); // nu e grav: ntpID vine și în notificare
  }

  return reply({ orderId: order.id, accessToken: order.access_token, paymentUrl: started.paymentUrl });
}
