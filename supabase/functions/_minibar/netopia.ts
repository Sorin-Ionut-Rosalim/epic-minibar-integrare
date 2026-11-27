// Tot ce ține de NETOPIA Payments API v2, fără dependențe: cererea de start, pornirea plății,
// verificarea notificării (IPN) și sensul codurilor de status.
//
// Sursa: SDK-ul oficial PHP (github.com/netopiapayments/composer: Request.php, IPN.php) și pluginul
// oficial WooCommerce (github.com/netopiapayments/WooCommerce, v2), care folosește pagina de plată
// găzduită de NETOPIA. Documentația publică nu descrie IPN-ul; codul de mai jos face exact ce face SDK-ul.

export const NETOPIA_START_URL = {
  sandbox: 'https://secure.sandbox.netopia-payments.com/payment/card/start',
  live: 'https://secure.mobilpay.ro/pay/payment/card/start',
} as const;

export type NetopiaEnv = keyof typeof NETOPIA_START_URL;

// ---------------------------------------------------------------------------------------------------------
// Pornirea plății
// ---------------------------------------------------------------------------------------------------------

export interface BillingData {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  city: string;
  state: string;
  postalCode: string;
  details: string;
}

export interface StartInput {
  posSignature: string;
  notifyUrl: string;
  redirectUrl: string;
  language?: 'ro' | 'en'; // limba paginii de plată NETOPIA (implicit română)
  orderId: string; // unic pentru fiecare încercare de plată
  description: string;
  amountBani: number;
  billing: BillingData;
  products: { name: string; code: string; priceBani: number; quantity: number }[];
  now?: Date;
}

// Corpul cererii POST /payment/card/start. `instrument` are doar tipul, fără datele cardului:
// așa NETOPIA răspunde cu `paymentURL`, pagina lor unde clientul introduce cardul.
export function buildStartRequest(input: StartInput) {
  const lei = (bani: number) => Math.round(bani) / 100;
  const address = { ...input.billing, country: 642 }; // 642 = România (cod ISO numeric)
  return {
    config: {
      emailTemplate: '',
      notifyUrl: input.notifyUrl,
      redirectUrl: input.redirectUrl,
      cancelUrl: input.redirectUrl,
      language: input.language ?? 'ro',
    },
    payment: {
      instrument: { type: 'card' },
      options: { installments: 0, bonus: 0 },
      data: null,
    },
    order: {
      ntpID: '',
      posSignature: input.posSignature,
      dateTime: (input.now ?? new Date()).toISOString(),
      description: input.description,
      orderID: input.orderId,
      amount: lei(input.amountBani),
      currency: 'RON',
      billing: address,
      shipping: address, // la minibar nu se livrează nimic; NETOPIA cere totuși câmpul
      products: input.products.map((p) => ({
        name: p.name,
        code: p.code,
        category: 'minibar',
        price: lei(p.priceBani),
        quantity: p.quantity,
      })),
      installments: { selected: 0, available: [0] },
      data: null,
    },
  };
}

export type StartResult =
  | { ok: true; paymentUrl: string; ntpId: string | null }
  | { ok: false; httpStatus: number; message: string };

// Trimite cererea de start. `fetchFn` se poate înlocui în teste.
export async function startPayment(
  env: NetopiaEnv,
  apiKey: string,
  body: unknown,
  fetchFn: typeof fetch = fetch,
): Promise<StartResult> {
  let response: Response;
  try {
    response = await fetchFn(NETOPIA_START_URL[env], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: apiKey },
      body: JSON.stringify(body),
    });
  } catch (error) {
    return { ok: false, httpStatus: 0, message: `NETOPIA nu răspunde: ${String(error)}` };
  }

  const text = await response.text();
  let data: { payment?: { paymentURL?: string; ntpID?: string }; error?: { code?: string; message?: string }; message?: string } = {};
  try {
    data = JSON.parse(text);
  } catch {
    // răspuns care nu e JSON; mesajul de mai jos îl include
  }

  const paymentUrl = data.payment?.paymentURL;
  if (response.ok && typeof paymentUrl === 'string' && isSafePaymentUrl(paymentUrl)) {
    return { ok: true, paymentUrl, ntpId: data.payment?.ntpID ?? null };
  }
  const detail = data.error?.message ?? data.message ?? text.slice(0, 300);
  return { ok: false, httpStatus: response.status, message: `NETOPIA ${response.status}: ${detail}` };
}

// Pagina de plată trebuie să fie pe HTTPS. Excepție: localhost, pentru simulatorul local (scripts/simulare-netopia.ts).
function isSafePaymentUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === 'localhost');
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------------------------------------
// Statusul plății (payment.status din notificare)
// ---------------------------------------------------------------------------------------------------------

// Codurile din IPN.php. Pe noi ne interesează doar ce facem cu comanda.
export type PaymentOutcome = 'platita' | 'refuzata' | 'anulata_dupa_plata' | 'in_asteptare';

const PAID = new Set([3, 5]); // 3 = capturată, 5 = confirmată
const DECLINED = new Set([11, 12, 23]); // 11 = eroare, 12 = refuzată, 23 = expirată
const REVERSED = new Set([4, 8, 9, 10, 16, 17]); // anulată (void), rambursată, chargeback, inversată

export function paymentOutcome(status: number): PaymentOutcome {
  if (PAID.has(status)) return 'platita';
  if (DECLINED.has(status)) return 'refuzata';
  if (REVERSED.has(status)) return 'anulata_dupa_plata';
  // 1 nouă, 2 deschisă, 6 în așteptare, 13 suspect de fraudă (în verificare), 14/15 autentificare 3D etc.
  return 'in_asteptare';
}

// ---------------------------------------------------------------------------------------------------------
// Verificarea notificării (IPN)
// ---------------------------------------------------------------------------------------------------------

// NETOPIA trimite în antetul `Verification-Token` un JWT semnat RS512 cu cheia ei privată. Îl acceptăm doar dacă:
//   - semnătura se verifică cu cheia publică NETOPIA;
//   - iss = "NETOPIA Payments";
//   - aud = semnătura punctului nostru de vânzare (POS);
//   - sub = base64(SHA-512(corpul exact al cererii)), adică notificarea n-a fost modificată pe drum;
//   - nu a expirat (NETOPIA pune timpii în milisecunde; acceptăm și secunde).

export interface IpnPayload {
  payment: { status: number; ntpID?: string; amount?: number; currency?: string; code?: string | number; message?: string };
  order: { orderID: string };
}

export type IpnCheck = { ok: true; payload: IpnPayload } | { ok: false; reason: string };

const textEncoder = new TextEncoder();

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function pemToDer(pem: string): Uint8Array<ArrayBuffer> {
  const body = pem.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, '').replace(/\s+/g, '');
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}

const toMillis = (t: number) => (t < 1e12 ? t * 1000 : t);
const CLOCK_SKEW_MS = 5 * 60 * 1000;

export async function verifyIpn(input: {
  token: string | null;
  rawBody: string;
  publicKeyPem: string;
  posSignature: string;
  now?: number;
}): Promise<IpnCheck> {
  const { token, rawBody, publicKeyPem, posSignature } = input;
  const now = input.now ?? Date.now();
  if (!token) return { ok: false, reason: 'lipsește antetul Verification-Token' };

  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'tokenul nu e un JWT' };
  const [headerB64, claimsB64, signatureB64] = parts;

  let header: { alg?: string; typ?: string };
  let claims: { iss?: string; aud?: string | string[]; sub?: string; exp?: number; nbf?: number; iat?: number };
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(headerB64)));
    claims = JSON.parse(new TextDecoder().decode(base64UrlToBytes(claimsB64)));
  } catch {
    return { ok: false, reason: 'JWT ilizibil' };
  }
  if (header.alg !== 'RS512') return { ok: false, reason: `algoritm neașteptat: ${header.alg}` };

  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey(
      'spki',
      pemToDer(publicKeyPem),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' },
      false,
      ['verify'],
    );
  } catch {
    return { ok: false, reason: 'cheia publică NETOPIA nu e validă' };
  }
  const signatureOk = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlToBytes(signatureB64),
    textEncoder.encode(`${headerB64}.${claimsB64}`),
  );
  if (!signatureOk) return { ok: false, reason: 'semnătură invalidă' };

  if (claims.iss !== 'NETOPIA Payments') return { ok: false, reason: `emitent neașteptat: ${claims.iss}` };
  const audience = Array.isArray(claims.aud) ? claims.aud[0] : claims.aud;
  if (audience !== posSignature) return { ok: false, reason: 'notificarea e pentru alt punct de vânzare' };

  if (typeof claims.exp === 'number' && toMillis(claims.exp) + CLOCK_SKEW_MS < now) {
    return { ok: false, reason: 'token expirat' };
  }
  if (typeof claims.nbf === 'number' && toMillis(claims.nbf) - CLOCK_SKEW_MS > now) {
    return { ok: false, reason: 'token încă nevalid (nbf)' };
  }

  const bodyHash = bytesToBase64(new Uint8Array(await crypto.subtle.digest('SHA-512', textEncoder.encode(rawBody))));
  if (claims.sub !== bodyHash) return { ok: false, reason: 'conținutul notificării nu corespunde semnăturii' };

  let payload: IpnPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return { ok: false, reason: 'conținutul notificării nu e JSON' };
  }
  if (typeof payload?.payment?.status !== 'number' || typeof payload?.order?.orderID !== 'string') {
    return { ok: false, reason: 'notificare fără payment.status sau order.orderID' };
  }
  return { ok: true, payload };
}

// Răspunsul pe care îl așteaptă NETOPIA la o notificare (ca în IPN.php):
// errorType 0 = am primit-o; 1 = eroare temporară (NETOPIA reîncearcă); 2 = eroare permanentă.
export function ipnAnswer(errorType: 0 | 1 | 2, errorMessage = '', errorCode: number | null = null) {
  return { errorType, errorCode, errorMessage };
}
