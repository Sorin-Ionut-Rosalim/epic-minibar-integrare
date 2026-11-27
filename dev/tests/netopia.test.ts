// Testează logica NETOPIA și funcțiile de server, fără rețea și fără Supabase:
// NETOPIA e simulat cu o cheie RSA generată aici, iar baza de date cu un obiect în memorie.
// Rulare: npm test
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { describe, test } from 'node:test';
import { handleCreatePayment } from '../../supabase/functions/minibar-creare-plata/handler.ts';
import { handleNotification } from '../../supabase/functions/minibar-notificare-netopia/handler.ts';
import { handleOrderStatus } from '../../supabase/functions/minibar-stare-comanda/handler.ts';
import { loadConfig, NETOPIA_PUBLIC_KEY_DEFAULT, type ServerConfig } from '../../supabase/functions/_minibar/config.ts';
import { buildStartRequest, paymentOutcome, verifyIpn } from '../../supabase/functions/_minibar/netopia.ts';
import type { Db, OrderRow } from '../../supabase/functions/_minibar/types.ts';

// --- O „NETOPIA” de test: cheie proprie, semnează notificări exact ca SDK-ul lor.
const netopiaKeys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const NETOPIA_TEST_PUBLIC = netopiaKeys.publicKey.export({ type: 'spki', format: 'pem' }).toString();
const POS = 'AAAA-BBBB-CCCC-DDDD-EEEE';
const ORIGIN = 'https://minibar.exemplu.ro';

const b64url = (data: Buffer | string) => Buffer.from(data).toString('base64url');

function signIpn(rawBody: string, opts: { aud?: string; iss?: string; sub?: string; exp?: number; key?: typeof netopiaKeys.privateKey } = {}) {
  const now = Date.now();
  const header = b64url(JSON.stringify({ typ: 'JWT', alg: 'RS512' }));
  const claims = b64url(
    JSON.stringify({
      iss: opts.iss ?? 'NETOPIA Payments',
      aud: [opts.aud ?? POS],
      sub: opts.sub ?? createHash('sha512').update(rawBody).digest('base64'),
      iat: now, // NETOPIA pune timpii în milisecunde
      nbf: now,
      exp: opts.exp ?? now + 60_000,
    }),
  );
  const signature = sign('sha512', Buffer.from(`${header}.${claims}`), opts.key ?? netopiaKeys.privateKey);
  return `${header}.${claims}.${b64url(signature)}`;
}

const config: ServerConfig = {
  netopiaEnv: 'sandbox',
  apiKey: 'cheie-sandbox-test',
  posSignature: POS,
  publicKeyPem: NETOPIA_TEST_PUBLIC,
  notifyUrl: 'https://proiect.supabase.co/functions/v1/minibar-notificare-netopia',
  allowedOrigins: [ORIGIN],
};

// --- O bază de date în memorie, cu aceeași comportare ca funcțiile SQL (testate separat în sql.test.ts).
function fakeDb() {
  const orders = new Map<string, OrderRow>();
  const notifications: { verified: boolean; result: string }[] = [];
  let counter = 0;
  const byProvider = (id: string) => {
    const o = [...orders.values()].find((x) => x.provider_order_id === id);
    if (!o) throw new Error('COMANDA_NEGASITA');
    return o;
  };
  const db: Db & { orders: typeof orders; notifications: typeof notifications; failNext?: string } = {
    orders,
    notifications,
    async createPendingOrder(items, room, email) {
      if (db.failNext) {
        const message = db.failNext;
        db.failNext = undefined;
        throw new Error(message);
      }
      counter += 1;
      const number = `EB-${String(counter).padStart(5, '0')}`;
      const order: OrderRow = {
        id: `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`,
        number,
        created_at: new Date().toISOString(),
        status: 'in_asteptare',
        lines: items.map((i) => ({ productId: i.productId, name: `Produs ${i.productId}`, unitPriceBani: 1250, quantity: i.quantity })),
        total_bani: items.reduce((s, i) => s + 1250 * i.quantity, 0),
        room,
        email,
        provider_order_id: `${number}-abcd1234`,
        payment_id: null,
        status_message: null,
        access_token: '11111111-2222-4333-8444-555555555555',
      };
      orders.set(order.id, order);
      return order;
    },
    async setPaymentId(orderId, paymentId) {
      orders.get(orderId)!.payment_id = paymentId;
    },
    async markPaid(id, paymentId, amountBani) {
      const o = byProvider(id);
      if (amountBani !== o.total_bani) throw new Error(`SUMA_DIFERITA:${amountBani}:${o.total_bani}`);
      if (o.status !== 'platita' && o.status !== 'anulata') Object.assign(o, { status: 'platita', payment_id: paymentId });
      return o;
    },
    async markFailed(id, message) {
      const o = byProvider(id);
      if (o.status === 'in_asteptare') Object.assign(o, { status: 'esuata', status_message: message });
      return o;
    },
    async markReversed(id, message) {
      const o = byProvider(id);
      if (o.status === 'platita') Object.assign(o, { status: 'anulata', status_message: message });
      return o;
    },
    async expirePending() {},
    async getOrderForCustomer(orderId, token) {
      const o = orders.get(orderId);
      return o && o.access_token === token ? o : null;
    },
    async logNotification(entry) {
      notifications.push({ verified: entry.verified, result: entry.result });
    },
  };
  return db;
}

// --- Un NETOPIA simulat pentru pornirea plății.
function fakeNetopia(response: { status: number; body: unknown }) {
  const calls: { url: string; headers: Record<string, string>; body: any }[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify(response.body), { status: response.status });
  }) as unknown as typeof fetch;
  return { fetchFn, calls };
}

const createRequest = (body: unknown, origin: string | null = ORIGIN) =>
  new Request('https://proiect.supabase.co/functions/v1/creare-plata', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
    body: JSON.stringify(body),
  });

const validCart = {
  items: [{ productId: 'p1', quantity: 2 }],
  room: 'Camera 4',
  email: 'oaspete@exemplu.ro',
  returnUrl: `${ORIGIN}/minibar`,
};

const ipnRequest = (rawBody: string, token: string | null) =>
  new Request('https://proiect.supabase.co/functions/v1/minibar-notificare-netopia', {
    method: 'POST',
    headers: token ? { 'Verification-Token': token } : {},
    body: rawBody,
  });

const ipnBody = (orderID: string, status: number) =>
  JSON.stringify({ payment: { method: 1, ntpID: '1234567', status, amount: 12.5, currency: 'RON', message: 'Tranzacție aprobată' }, order: { orderID } });

// =========================================================================================================

describe('verifyIpn', () => {
  const body = ipnBody('EB-00001-abcd1234', 3);
  const check = (token: string | null, rawBody = body, posSignature = POS) =>
    verifyIpn({ token, rawBody, publicKeyPem: NETOPIA_TEST_PUBLIC, posSignature });

  test('acceptă o notificare semnată corect', async () => {
    const result = await check(signIpn(body));
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.payload.order.orderID, 'EB-00001-abcd1234');
  });

  test('respinge: fără token, conținut modificat, alt POS, alt emitent, expirat, altă cheie', async () => {
    assert.match((await check(null)).ok ? '' : 'respins', /respins/);
    const tampered = body.replace('"status":3', '"status":5');
    assert.deepEqual(await check(signIpn(body), tampered), { ok: false, reason: 'conținutul notificării nu corespunde semnăturii' });
    assert.deepEqual(await check(signIpn(body, { aud: 'ALT-POS' })), { ok: false, reason: 'notificarea e pentru alt punct de vânzare' });
    assert.equal((await check(signIpn(body, { iss: 'Altcineva' }))).ok, false);
    assert.deepEqual(await check(signIpn(body, { exp: Date.now() - 10 * 60_000 })), { ok: false, reason: 'token expirat' });
    const otherKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    assert.deepEqual(await check(signIpn(body, { key: otherKey })), { ok: false, reason: 'semnătură invalidă' });
  });

  test('cheia publică NETOPIA din config se poate importa', async () => {
    // Un token semnat de noi nu trece cu cheia lor, dar importul cheii trebuie să meargă.
    const result = await verifyIpn({ token: signIpn(body), rawBody: body, publicKeyPem: NETOPIA_PUBLIC_KEY_DEFAULT, posSignature: POS });
    assert.deepEqual(result, { ok: false, reason: 'semnătură invalidă' });
  });
});

describe('statusuri și cererea de start', () => {
  test('ce înseamnă codurile NETOPIA pentru comandă', () => {
    assert.equal(paymentOutcome(3), 'platita');
    assert.equal(paymentOutcome(5), 'platita');
    assert.equal(paymentOutcome(12), 'refuzata');
    assert.equal(paymentOutcome(8), 'anulata_dupa_plata');
    assert.equal(paymentOutcome(15), 'in_asteptare');
  });

  test('cererea nu conține date de card și are suma în lei', () => {
    const request = buildStartRequest({
      posSignature: POS,
      notifyUrl: 'https://n',
      redirectUrl: 'https://r',
      orderId: 'EB-00001-x',
      description: 'd',
      amountBani: 1950,
      billing: { email: 'a@b.ro', phone: '1', firstName: 'f', lastName: 'l', city: 'c', state: 's', postalCode: 'p', details: 'd' },
      products: [{ name: 'Cold brew', code: 'p9', priceBani: 1950, quantity: 1 }],
    });
    assert.deepEqual(request.payment.instrument, { type: 'card' });
    assert.equal(request.order.amount, 19.5);
    assert.equal(request.order.currency, 'RON');
    assert.equal(request.order.billing.country, 642);
  });

  test('configurarea cere secretele și citește originile permise', () => {
    const env = { MINIBAR_NETOPIA_API_KEY: 'k', MINIBAR_NETOPIA_POS_SIGNATURE: 's', SUPABASE_URL: 'https://x.supabase.co', MINIBAR_ALLOWED_ORIGINS: 'https://a.ro/, https://b.ro' } as Record<string, string>;
    const loaded = loadConfig((n) => env[n]);
    assert.equal(loaded.netopiaEnv, 'sandbox');
    assert.deepEqual(loaded.allowedOrigins, ['https://a.ro', 'https://b.ro']);
    assert.equal(loaded.notifyUrl, 'https://x.supabase.co/functions/v1/minibar-notificare-netopia');
    assert.throws(() => loadConfig((n) => (n === 'MINIBAR_NETOPIA_API_KEY' ? undefined : env[n])), /MINIBAR_NETOPIA_API_KEY/);
  });
});

describe('creare-plata', () => {
  test('creează comanda, cere plata și întoarce pagina NETOPIA', async () => {
    const db = fakeDb();
    const netopia = fakeNetopia({ status: 200, body: { payment: { paymentURL: 'https://secure.sandbox.netopia-payments.com/ui/card?p=X', ntpID: '777' }, error: { code: '101', message: 'Redirect user to payment page' } } });

    const res = await handleCreatePayment(createRequest(validCart), { config, db, fetchFn: netopia.fetchFn });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
    const data = await res.json();
    assert.equal(data.paymentUrl, 'https://secure.sandbox.netopia-payments.com/ui/card?p=X');

    const call = netopia.calls[0];
    assert.equal(call.url, 'https://secure.sandbox.netopia-payments.com/payment/card/start');
    assert.equal(call.headers.Authorization, 'cheie-sandbox-test');
    assert.equal(call.body.order.orderID, 'EB-00001-abcd1234');
    assert.equal(call.body.order.amount, 25);
    assert.equal(call.body.order.billing.email, 'oaspete@exemplu.ro');
    assert.match(call.body.order.billing.details, /Camera 4/);
    assert.equal(
      call.body.config.redirectUrl,
      `${ORIGIN}/minibar/plata?comanda=${data.orderId}&cheie=${data.accessToken}`,
    );
    assert.equal(db.orders.get(data.orderId)!.payment_id, '777');
    assert.equal(call.body.config.language, 'ro');
  });

  test('pagina NETOPIA în limba clientului: engleză pentru en și de (germana nu există acolo)', async () => {
    for (const [lang, expected] of [['en', 'en'], ['de', 'en'], ['ro', 'ro']]) {
      const netopia = fakeNetopia({ status: 200, body: { payment: { paymentURL: 'https://secure.sandbox.netopia-payments.com/x' } } });
      await handleCreatePayment(createRequest({ ...validCart, lang }), { config, db: fakeDb(), fetchFn: netopia.fetchFn });
      assert.equal(netopia.calls[0].body.config.language, expected);
    }
  });

  test('minibarul mutat la altă adresă: clientul revine sub aceeași adresă', async () => {
    const db = fakeDb();
    const netopia = fakeNetopia({ status: 200, body: { payment: { paymentURL: 'https://secure.sandbox.netopia-payments.com/x' } } });
    await handleCreatePayment(createRequest({ ...validCart, returnUrl: `${ORIGIN}/hotel/minibar/` }), { config, db, fetchFn: netopia.fetchFn });
    assert.match(netopia.calls[0].body.config.redirectUrl, new RegExp(`^${ORIGIN}/hotel/minibar/plata\\?`));
  });

  test('NETOPIA refuză pornirea: comanda devine eșuată (stocul se eliberează)', async () => {
    const db = fakeDb();
    const netopia = fakeNetopia({ status: 401, body: { code: 401, message: 'Invalid API key' } });
    const res = await handleCreatePayment(createRequest(validCart), { config, db, fetchFn: netopia.fetchFn });
    assert.equal(res.status, 502);
    assert.equal([...db.orders.values()][0].status, 'esuata');
  });

  test('o pagină de plată care nu e pe HTTPS e refuzată (excepție doar localhost, pentru simulator)', async () => {
    for (const [paymentURL, status] of [
      ['http://netopia-falsa.ro/plata', 502],
      ['javascript:alert(1)', 502],
      ['http://localhost:54321/netopia-sim/plata?id=1', 200],
    ] as const) {
      const netopia = fakeNetopia({ status: 200, body: { payment: { paymentURL } } });
      const res = await handleCreatePayment(createRequest(validCart), { config, db: fakeDb(), fetchFn: netopia.fetchFn });
      assert.equal(res.status, status, paymentURL);
    }
  });

  test('respinge datele greșite înainte să atingă stocul', async () => {
    const cases: [unknown, number][] = [
      [{ ...validCart, email: '' }, 400],
      [{ ...validCart, email: 'nu-e-email' }, 400],
      [{ ...validCart, room: 'Camera 999' }, 400],
      [{ ...validCart, items: [] }, 400],
      [{ ...validCart, items: [{ productId: 'p1', quantity: 0 }] }, 400],
      [{ ...validCart, returnUrl: 'https://site-strain.ro/' }, 400],
    ];
    for (const [body, status] of cases) {
      const db = fakeDb();
      const res = await handleCreatePayment(createRequest(body), { config, db, fetchFn: fakeNetopia({ status: 200, body: {} }).fetchFn });
      assert.equal(res.status, status, JSON.stringify(body));
      assert.equal(db.orders.size, 0);
    }
    const res = await handleCreatePayment(createRequest(validCart, 'https://site-strain.ro'), { config, db: fakeDb() });
    assert.equal(res.status, 403);
  });

  test('stoc insuficient: mesaj pe înțelesul clientului', async () => {
    const db = fakeDb();
    db.failNext = 'STOC_INSUFICIENT:Șampanie brut:1';
    const res = await handleCreatePayment(createRequest(validCart), { config, db });
    assert.equal(res.status, 409);
    const data = await res.json();
    assert.equal(data.error, 'Stoc insuficient pentru „Șampanie brut” (au mai rămas 1).');
    // codul și valorile, ca pagina să traducă mesajul în limba aleasă
    assert.equal(data.code, 'STOC_INSUFICIENT');
    assert.deepEqual(data.params, { name: 'Șampanie brut', available: '1' });
  });
});

describe('notificare-netopia', () => {
  async function paidOrderFlow(status: number) {
    const db = fakeDb();
    const order = await db.createPendingOrder([{ productId: 'p1', quantity: 1 }], null, 'a@b.ro');
    const body = ipnBody(order.provider_order_id, status);
    const res = await handleNotification(ipnRequest(body, signIpn(body)), { config, db });
    return { db, order, res, body };
  }

  test('plătită: comanda devine plătită și NETOPIA primește errorType 0', async () => {
    const { db, order, res, body } = await paidOrderFlow(3);
    assert.deepEqual(await res.json(), { errorType: 0, errorCode: null, errorMessage: '' });
    assert.equal(db.orders.get(order.id)!.status, 'platita');

    // a doua notificare identică: tot errorType 0, nimic schimbat
    const again = await handleNotification(ipnRequest(body, signIpn(body)), { config, db });
    assert.equal((await again.json()).errorType, 0);
    assert.equal(db.notifications.length, 2);
  });

  test('refuzată: comanda devine eșuată', async () => {
    const { db, order } = await paidOrderFlow(12);
    assert.equal(db.orders.get(order.id)!.status, 'esuata');
  });

  test('în așteptare (3D Secure): nicio schimbare', async () => {
    const { db, order } = await paidOrderFlow(15);
    assert.equal(db.orders.get(order.id)!.status, 'in_asteptare');
  });

  test('notificare falsă: respinsă, salvată în jurnal, comanda neatinsă', async () => {
    const db = fakeDb();
    const order = await db.createPendingOrder([{ productId: 'p1', quantity: 1 }], null, 'a@b.ro');
    const body = ipnBody(order.provider_order_id, 3);
    const otherKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    const res = await handleNotification(ipnRequest(body, signIpn(body, { key: otherKey })), { config, db });
    const answer = await res.json();
    assert.equal(answer.errorType, 2);
    assert.equal(db.orders.get(order.id)!.status, 'in_asteptare');
    assert.deepEqual(db.notifications, [{ verified: false, result: 'respinsă: semnătură invalidă' }]);
  });

  test('sumă sau monedă greșită: comanda rămâne neplătită, eroare permanentă', async () => {
    for (const change of [{ amount: 1 }, { currency: 'EUR' }]) {
      const db = fakeDb();
      const order = await db.createPendingOrder([{ productId: 'p1', quantity: 1 }], null, 'a@b.ro');
      const body = JSON.stringify({
        payment: { ntpID: '1', status: 3, amount: 12.5, currency: 'RON', ...change },
        order: { orderID: order.provider_order_id },
      });
      const res = await handleNotification(ipnRequest(body, signIpn(body)), { config, db });
      assert.equal((await res.json()).errorType, 2, JSON.stringify(change));
      assert.equal(db.orders.get(order.id)!.status, 'in_asteptare');
    }
  });

  test('comandă necunoscută: eroare permanentă', async () => {
    const db = fakeDb();
    const body = ipnBody('EB-99999-x', 3);
    const res = await handleNotification(ipnRequest(body, signIpn(body)), { config, db });
    assert.equal((await res.json()).errorType, 2);
  });
});

describe('stare-comanda', () => {
  const statusRequest = (body: unknown) =>
    new Request('https://proiect.supabase.co/functions/v1/stare-comanda', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
      body: JSON.stringify(body),
    });

  test('cu cheia corectă vede comanda; fără ea, nu', async () => {
    const db = fakeDb();
    const order = await db.createPendingOrder([{ productId: 'p1', quantity: 2 }], 'Camera 2', 'a@b.ro');

    const ok = await handleOrderStatus(statusRequest({ comanda: order.id, cheie: order.access_token }), { config, db });
    assert.equal(ok.status, 200);
    const data = await ok.json();
    assert.equal(data.order.number, 'EB-00001');
    assert.equal(data.order.status, 'in_asteptare');
    assert.equal(data.order.totalBani, 2500);
    assert.equal(data.order.access_token, undefined);

    const wrong = await handleOrderStatus(statusRequest({ comanda: order.id, cheie: '99999999-2222-4333-8444-555555555555' }), { config, db });
    assert.equal(wrong.status, 404);
  });
});
