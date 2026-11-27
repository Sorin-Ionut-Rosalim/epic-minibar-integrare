// POST /functions/v1/minibar-stare-comanda — pagina „Se confirmă plata…” întreabă aici dacă plata a intrat.
//
// Primește: { comanda, cheie } (din adresa de întoarcere de la NETOPIA). Fără cheia corectă, comanda nu se vede.
// Întoarce:  { order } cu numărul, statusul, produsele și totalul.
import type { ServerConfig } from '../_minibar/config.ts';
import { corsHeaders, json } from '../_minibar/http.ts';
import type { Db } from '../_minibar/types.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Deps {
  config: ServerConfig;
  db: Db;
}

export async function handleOrderStatus(req: Request, deps: Deps): Promise<Response> {
  const { config, db } = deps;
  const origin = req.headers.get('Origin');
  const cors = corsHeaders(origin, config.allowedOrigins);
  const reply = (body: unknown, status = 200) => json(body, status, cors);

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Metodă nepermisă.' }, 405);
  if (origin === null || !config.allowedOrigins.includes(origin)) return reply({ error: 'Origine nepermisă.' }, 403);

  let body: { comanda?: unknown; cheie?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply({ error: 'Cerere invalidă.' }, 400);
  }
  const orderId = String(body.comanda ?? '');
  const accessToken = String(body.cheie ?? '');
  if (!UUID_RE.test(orderId) || !UUID_RE.test(accessToken)) return reply({ error: 'Comanda nu a fost găsită.', code: 'COMANDA_NEGASITA' }, 404);

  try {
    await db.expirePending();
  } catch (error) {
    console.error('minibar_expire_pending_orders:', error);
  }

  const order = await db.getOrderForCustomer(orderId, accessToken);
  if (!order) return reply({ error: 'Comanda nu a fost găsită.', code: 'COMANDA_NEGASITA' }, 404);

  return reply({
    order: {
      id: order.id,
      number: order.number,
      createdAt: order.created_at,
      status: order.status,
      lines: order.lines,
      totalBani: order.total_bani,
      room: order.room,
      email: order.email,
      statusMessage: order.status_message,
    },
  });
}
