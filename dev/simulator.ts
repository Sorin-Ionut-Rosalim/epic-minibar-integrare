// Simulator local: Supabase + NETOPIA, fără conturi, fără Docker, fără bani.
//
//   npm run simulator     (terminalul 1: http://localhost:54321)
//   npm run dev           (terminalul 2: http://localhost:5186/minibar)
//
// Real: migrările SQL (în PGlite, cu regulile RLS rulate pe rolurile anon/authenticated) și funcțiile de server
// minibar-creare-plata / minibar-notificare-netopia / minibar-stare-comanda, cu verificarea semnăturii.
// Simulat: NETOPIA (pagină de plată cu butoane, notificări semnate cu o cheie generată aici) și din Supabase
// doar cererile pe care le face modulul (REST pe tabelele minibar_*, autentificarea cu email și parolă).
// Comenzile, stocul și notificările: http://localhost:54321/simulare/stare
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { handleCreatePayment } from '../supabase/functions/minibar-creare-plata/handler.ts';
import { handleNotification } from '../supabase/functions/minibar-notificare-netopia/handler.ts';
import { handleOrderStatus } from '../supabase/functions/minibar-stare-comanda/handler.ts';
import type { ServerConfig } from '../supabase/functions/_minibar/config.ts';
import type { Db, OrderRow } from '../supabase/functions/_minibar/types.ts';
import { applyMigrations } from './tests/supabase-stubs.ts';

const PORT = 54321;
const BASE = `http://localhost:${PORT}`;
const APP_ORIGIN = 'http://localhost:5186';
const POS = 'SIMULARE-POS-0000';
const IPN_DELAY_MS = 3000; // NETOPIA confirmă în câteva secunde; așa se vede și „Se confirmă plata…”

// Contul de admin din simulator (valori de test, doar pe acest calculator).
const ADMIN = { id: '11111111-1111-4111-8111-111111111111', email: 'admin@minibar.test', password: 'simulare-admin' };

// --- Baza de date: migrările reale + produsele exemplu + adminul de test
const pg = new PGlite();
await applyMigrations(pg);
await pg.query('insert into minibar_admins (user_id) values ($1)', [ADMIN.id]);

async function one(sql: string, params: unknown[]): Promise<OrderRow> {
  return (await pg.query<OrderRow>(sql, params)).rows[0];
}

// Funcțiile de server folosesc cheia service_role (trec peste RLS): aici, utilizatorul principal al PGlite.
const db: Db = {
  createPendingOrder: (items, room, email) =>
    one('select * from minibar_create_pending_order($1::jsonb, $2, $3)', [JSON.stringify(items), room, email]),
  async setPaymentId(orderId, paymentId) {
    await pg.query('update minibar_orders set payment_id = $2 where id = $1', [orderId, paymentId]);
  },
  markPaid: (id, paymentId, amount) => one('select * from minibar_mark_order_paid($1, $2, $3)', [id, paymentId, amount]),
  markFailed: (id, message) => one('select * from minibar_mark_order_failed($1, $2)', [id, message]),
  markReversed: (id, message) => one('select * from minibar_mark_order_reversed($1, $2)', [id, message]),
  async expirePending() {
    await pg.query('select minibar_expire_pending_orders()');
  },
  async getOrderForCustomer(orderId, token) {
    const r = await pg.query<OrderRow>('select * from minibar_orders where id = $1 and access_token = $2', [orderId, token]);
    return r.rows[0] ?? null;
  },
  async logNotification(e) {
    await pg.query(
      'insert into minibar_payment_notifications (provider_order_id, provider_status, verified, result, payload) values ($1, $2, $3, $4, $5)',
      [e.providerOrderId, e.providerStatus, e.verified, e.result, JSON.stringify(e.payload)],
    );
    console.log(`  notificare: ${e.providerOrderId ?? '?'} status ${e.providerStatus ?? '?'} → ${e.result}`);
  },
};

// --- „NETOPIA”: cheie proprie, pagină de plată, notificări semnate exact ca ale lor
const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const config: ServerConfig = {
  netopiaEnv: 'sandbox',
  apiKey: 'simulare',
  posSignature: POS,
  publicKeyPem: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
  notifyUrl: `${BASE}/functions/v1/minibar-notificare-netopia`,
  allowedOrigins: [APP_ORIGIN],
};

interface SimPayment {
  orderID: string;
  amount: number;
  description: string;
  redirectUrl: string;
}
const simPayments = new Map<string, SimPayment>();

const fakeStart = (async (_url: string, init: RequestInit) => {
  const body = JSON.parse(String(init.body));
  const id = randomUUID();
  simPayments.set(id, {
    orderID: body.order.orderID,
    amount: body.order.amount,
    description: body.order.description,
    redirectUrl: body.config.redirectUrl,
  });
  console.log(`start plată: ${body.order.orderID}, ${body.order.amount} lei, ${body.order.billing.email}`);
  return Response.json({
    payment: { paymentURL: `${BASE}/netopia-sim/plata?id=${id}`, ntpID: id.slice(0, 8), status: 1 },
    error: { code: '101', message: 'Redirect user to payment page' },
  });
}) as unknown as typeof fetch;

const b64url = (d: Buffer | string) => Buffer.from(d).toString('base64url');

function signIpn(rawBody: string): string {
  const now = Date.now();
  const header = b64url(JSON.stringify({ typ: 'JWT', alg: 'RS512' }));
  const claims = b64url(
    JSON.stringify({
      iss: 'NETOPIA Payments',
      aud: [POS],
      sub: createHash('sha512').update(rawBody).digest('base64'),
      iat: now,
      nbf: now,
      exp: now + 60_000,
    }),
  );
  return `${header}.${claims}.${b64url(sign('sha512', Buffer.from(`${header}.${claims}`), keys.privateKey))}`;
}

async function sendIpn(payment: SimPayment, ntpID: string, status: number, message: string) {
  const rawBody = JSON.stringify({
    payment: { method: 1, ntpID, status, amount: payment.amount, currency: 'RON', code: '00', message },
    order: { orderID: payment.orderID },
  });
  const req = new Request(config.notifyUrl, { method: 'POST', headers: { 'Verification-Token': signIpn(rawBody) }, body: rawBody });
  const res = await handleNotification(req, { config, db });
  console.log(`  răspuns către „NETOPIA”: ${await res.text()}`);
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function paymentPage(id: string, p: SimPayment): string {
  const button = (status: string, label: string, bg: string) =>
    `<button name="status" value="${status}" style="background:${bg}">${label}</button>`;
  return `<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NETOPIA (simulare)</title>
<style>body{font:16px system-ui;margin:0;background:#eef1f5;color:#1d2433}main{max-width:420px;margin:0 auto;padding:24px 16px}
.card{background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 10px #0001}.warn{background:#fff4d6;border:1px solid #e8c15a;border-radius:10px;padding:10px 12px;font-size:14px;margin-bottom:16px}
h1{font-size:20px;margin:0 0 4px}.sum{font-size:32px;font-weight:700;margin:12px 0}button{display:block;width:100%;border:0;border-radius:10px;padding:14px;margin-top:10px;font-size:16px;color:#fff;font-weight:600;cursor:pointer}</style>
<main><div class="warn"><b>SIMULARE NETOPIA</b> — pagină locală pentru test. Nu introduce niciun card.</div>
<div class="card"><h1>Plată cu cardul</h1><div>${escapeHtml(p.description)}</div><div class="sum">${p.amount.toFixed(2).replace('.', ',')} lei</div>
<form method="post" action="/netopia-sim/rezultat"><input type="hidden" name="id" value="${id}">
${button('3', 'Plătește (plată aprobată)', '#1f8a4c')}${button('12', 'Card refuzat de bancă', '#b3261e')}${button('renunta', 'Renunță și revino la magazin', '#6b7280')}
</form></div></main></html>`;
}

// --- Supabase emulat: autentificare și REST pe tabelele minibar_*
const sessions = new Map<string, typeof ADMIN>();

function issueToken(): string {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64url(
    JSON.stringify({ sub: ADMIN.id, email: ADMIN.email, role: 'authenticated', aud: 'authenticated', exp }),
  )}.simulare`;
  sessions.set(token, ADMIN);
  return token;
}

const userJson = () => ({
  id: ADMIN.id,
  aud: 'authenticated',
  role: 'authenticated',
  email: ADMIN.email,
  app_metadata: { provider: 'email' },
  user_metadata: {},
  created_at: '2026-11-24T00:00:00Z',
});

// Rulează o interogare ca vizitator (anon) sau ca utilizatorul autentificat, cu regulile RLS reale.
async function asUser<T>(req: Request, work: (tx: Transaction) => Promise<T>): Promise<T> {
  const token = req.headers.get('authorization')?.replace(/^Bearer /i, '') ?? '';
  const user = sessions.get(token);
  return pg.transaction(async (tx) => {
    await tx.exec(user ? 'set local role authenticated' : 'set local role anon');
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user?.id ?? '']);
    return work(tx);
  });
}

const PRODUCT_COLUMNS = ['id', 'name', 'name_en', 'name_de', 'description', 'category', 'price_bani', 'vat_percent', 'stock', 'low_stock_threshold', 'active', 'image_url'];

async function restApi(req: Request, url: URL, cors: Record<string, string>): Promise<Response> {
  const table = url.pathname.replace('/rest/v1/', '');
  const ok = (body: unknown, status = 200) =>
    body === null ? new Response(null, { status: 204, headers: cors }) : Response.json(body, { status, headers: cors });
  const fail = (message: string, status = 400) => Response.json({ message, code: 'SIM' }, { status, headers: cors });
  const eqId = (url.searchParams.get('id') ?? '').replace(/^eq\./, '');

  try {
    if (table === 'minibar_products' && req.method === 'GET') {
      return ok(await asUser(req, async (tx) => (await tx.query('select * from minibar_products order by sort_order, name')).rows));
    }
    if (table === 'minibar_products' && req.method === 'POST') {
      const row = (await req.json()) as Record<string, unknown>;
      const cols = PRODUCT_COLUMNS.filter((c) => c in row);
      const sql = `insert into minibar_products (${cols.join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')})
        on conflict (id) do update set ${cols.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ')}`;
      await asUser(req, (tx) => tx.query(sql, cols.map((c) => row[c])));
      return ok(null);
    }
    if (table === 'minibar_products' && req.method === 'DELETE') {
      await asUser(req, (tx) => tx.query('delete from minibar_products where id = $1', [eqId]));
      return ok(null);
    }
    if (table === 'minibar_orders' && req.method === 'GET') {
      return ok(await asUser(req, async (tx) => (await tx.query('select * from minibar_orders order by created_at desc limit 2000')).rows));
    }
    if (table === 'minibar_settings' && req.method === 'GET') {
      const rows = await asUser(req, async (tx) => (await tx.query('select * from minibar_settings where id = 1')).rows);
      if (rows.length === 0) return fail('JSON object requested, multiple (or no) rows returned', 406);
      return ok(rows[0]);
    }
    if (table === 'minibar_settings' && req.method === 'PATCH') {
      const s = (await req.json()) as { fee_percent: number; fee_fixed_bani: number; vat_payer: boolean };
      await asUser(req, (tx) => tx.query('update minibar_settings set fee_percent = $1, fee_fixed_bani = $2, vat_payer = $3 where id = 1', [s.fee_percent, s.fee_fixed_bani, s.vat_payer]));
      return ok(null);
    }
    if (table === 'minibar_admins' && req.method === 'GET') {
      return ok(await asUser(req, async (tx) => (await tx.query('select user_id from minibar_admins limit 1')).rows));
    }
    if (table === 'rpc/minibar_cancel_order' && req.method === 'POST') {
      const { p_order_id } = (await req.json()) as { p_order_id: string };
      await asUser(req, (tx) => tx.query('select minibar_cancel_order($1)', [p_order_id]));
      return ok(null);
    }
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
  return fail(`Simulatorul nu știe ${req.method} ${url.pathname}`, 404);
}

async function authApi(req: Request, url: URL, cors: Record<string, string>): Promise<Response> {
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
    const { email, password } = (await req.json()) as { email: string; password: string };
    if (email !== ADMIN.email || password !== ADMIN.password) {
      return Response.json({ error: 'invalid_grant', error_description: 'Invalid login credentials', code: 400 }, { status: 400, headers: cors });
    }
    const access_token = issueToken();
    return Response.json(
      { access_token, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'simulare', user: userJson() },
      { headers: cors },
    );
  }
  if (url.pathname === '/auth/v1/user') return Response.json(userJson(), { headers: cors });
  if (url.pathname === '/auth/v1/logout') return new Response(null, { status: 204, headers: cors });
  return Response.json({ message: 'nu există' }, { status: 404, headers: cors });
}

// --- Server HTTP
async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}

async function send(res: ServerResponse, response: Response) {
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function route(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', BASE);
  const body = await readBody(req);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  const request = new Request(url, { method: req.method, headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body });

  if (url.pathname === '/functions/v1/minibar-creare-plata') return send(res, await handleCreatePayment(request, { config, db, fetchFn: fakeStart }));
  if (url.pathname === '/functions/v1/minibar-stare-comanda') return send(res, await handleOrderStatus(request, { config, db }));
  if (url.pathname === '/functions/v1/minibar-notificare-netopia') return send(res, await handleNotification(request, { config, db }));

  if (url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/auth/v1/')) {
    const cors = {
      'Access-Control-Allow-Origin': APP_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] ?? '*',
    };
    if (req.method === 'OPTIONS') return send(res, new Response(null, { status: 204, headers: cors }));
    return send(res, url.pathname.startsWith('/rest/') ? await restApi(request, url, cors) : await authApi(request, url, cors));
  }

  if (url.pathname === '/netopia-sim/plata') {
    const id = url.searchParams.get('id') ?? '';
    const p = simPayments.get(id);
    if (!p) return send(res, new Response('Plată necunoscută', { status: 404 }));
    return send(res, new Response(paymentPage(id, p), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  }

  if (url.pathname === '/netopia-sim/rezultat' && req.method === 'POST') {
    const form = new URLSearchParams(body);
    const id = form.get('id') ?? '';
    const p = simPayments.get(id);
    if (!p) return send(res, new Response('Plată necunoscută', { status: 404 }));
    const status = form.get('status');
    if (status === '3') setTimeout(() => sendIpn(p, id.slice(0, 8), 3, 'Tranzacție aprobată'), IPN_DELAY_MS);
    if (status === '12') setTimeout(() => sendIpn(p, id.slice(0, 8), 12, 'Card refuzat de banca emitentă'), IPN_DELAY_MS);
    // „renunta”: NETOPIA nu trimite nimic; comanda expiră singură după 10 minute
    console.log(`clientul a ales: ${status} pentru ${p.orderID}`);
    return send(res, new Response(null, { status: 303, headers: { Location: p.redirectUrl } }));
  }

  if (url.pathname === '/simulare/stare') {
    const orders = (await pg.query('select number, status, total_bani, email, room, status_message, lines from minibar_orders order by created_at desc')).rows;
    const stock = (await pg.query('select id, name, stock from minibar_products order by sort_order')).rows;
    const notifications = (await pg.query('select provider_order_id, provider_status, verified, result from minibar_payment_notifications order by id')).rows;
    return send(res, Response.json({ orders, stock, notifications }));
  }

  return send(res, new Response('Nu există', { status: 404 }));
}

createServer((req, res) => {
  route(req, res).catch((error) => {
    console.error(error);
    res.writeHead(500).end(String(error));
  });
}).listen(PORT, () => {
  console.log(`Simulator Supabase + NETOPIA pe ${BASE}`);
  console.log(`Aplicația: npm run dev → ${APP_ORIGIN}/minibar  (admin: ${APP_ORIGIN}/minibar/admin, ${ADMIN.email} / ${ADMIN.password})`);
  console.log(`Comenzi și stoc: ${BASE}/simulare/stare`);
});
