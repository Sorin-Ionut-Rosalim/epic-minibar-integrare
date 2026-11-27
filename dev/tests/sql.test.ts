// Testează migrările Supabase pe un Postgres care rulează direct în Node (PGlite), fără Docker.
// Rulare: npm test
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { applyMigrations } from './supabase-stubs.ts';

const ADMIN_ID = '11111111-1111-1111-1111-111111111111';

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await applyMigrations(db);
  // Stocuri fixe pentru teste, independente de stocul din meniu.
  await db.exec(`update minibar_products set stock = 6 where id = 'p11'; update minibar_products set stock = 1 where id = 'p17'`);
});

async function stock(id: string): Promise<number> {
  const r = await db.query<{ stock: number }>('select stock from minibar_products where id = $1', [id]);
  return r.rows[0].stock;
}

interface OrderRow {
  id: string;
  number: string;
  status: string;
  total_bani: number;
  provider_order_id: string;
  lines: { productId: string; name: string; unitPriceBani: number; quantity: number; vatPercent: number }[];
  status_message: string | null;
  paid_at: string | null;
}

async function createOrder(items: unknown, room: string | null = null, email = 'oaspete@exemplu.ro') {
  const r = await db.query<OrderRow>('select * from minibar_create_pending_order($1::jsonb, $2, $3)', [
    JSON.stringify(items),
    room,
    email,
  ]);
  return r.rows[0];
}

async function call(fn: string, ...args: unknown[]) {
  const params = args.map((_, i) => `$${i + 1}`).join(', ');
  const r = await db.query<OrderRow>(`select * from ${fn}(${params})`, args);
  return r.rows[0];
}

describe('create_pending_order', () => {
  test('rezervă stocul și ia prețurile din baza de date', async () => {
    const before = await stock('p11');
    const order = await createOrder([{ productId: 'p11', quantity: 2, unitPriceBani: 1 }], 'Golden Room');

    assert.equal(order.status, 'in_asteptare');
    assert.equal(order.number, 'EB-00001');
    assert.equal(order.total_bani, 2 * 1800); // prețul trimis de telefon (1 ban) e ignorat
    assert.match(order.provider_order_id, /^EB-00001-[0-9a-f]{8}$/);
    assert.deepEqual(order.lines, [{ productId: 'p11', name: 'Corona', unitPriceBani: 1800, quantity: 2, vatPercent: 0 }]);
    assert.equal(await stock('p11'), before - 2);
  });

  test('adună același produs trimis de două ori', async () => {
    const order = await createOrder([
      { productId: 'p1', quantity: 1 },
      { productId: 'p1', quantity: 2 },
    ]);
    assert.equal(order.lines.length, 1);
    assert.equal(order.lines[0].quantity, 3);
  });

  test('stoc insuficient: eroare cu numele și cantitatea, fără să atingă stocul', async () => {
    const before = await stock('p17');
    await assert.rejects(createOrder([{ productId: 'p11', quantity: 1 }, { productId: 'p17', quantity: 99 }]), {
      message: 'CANTITATE_INVALIDA',
    });
    await assert.rejects(createOrder([{ productId: 'p11', quantity: 1 }, { productId: 'p17', quantity: 10 }]), {
      message: `STOC_INSUFICIENT:Jägermeister:${before}`,
    });
    assert.equal(await stock('p17'), before);
    assert.equal(await stock('p11'), 6); // nici primul produs nu rămâne rezervat
  });

  test('produs ascuns sau inexistent', async () => {
    await db.exec(`update minibar_products set active = false where id = 'p2'`);
    await assert.rejects(createOrder([{ productId: 'p2', quantity: 1 }]), { message: /^PRODUS_INDISPONIBIL:Apă minerală/ });
    await assert.rejects(createOrder([{ productId: 'nu-exista', quantity: 1 }]), { message: 'PRODUS_INDISPONIBIL:nu-exista' });
    await assert.rejects(createOrder([]), { message: 'COS_GOL' });
  });
});

describe('rezultatul plății', () => {
  test('plătită, iar a doua notificare nu schimbă nimic', async () => {
    const order = await createOrder([{ productId: 'p11', quantity: 1 }]);
    const paid = await call('minibar_mark_order_paid', order.provider_order_id, 'ntp-1', order.total_bani);
    assert.equal(paid.status, 'platita');
    assert.equal(await stock('p11'), 5);

    const again = await call('minibar_mark_order_paid', order.provider_order_id, 'ntp-1', order.total_bani);
    assert.equal(String(again.paid_at), String(paid.paid_at));
    assert.equal(await stock('p11'), 5);
  });

  test('refuzată: stocul revine; o comandă plătită nu mai poate fi refuzată', async () => {
    const order = await createOrder([{ productId: 'p11', quantity: 2 }]);
    const failed = await call('minibar_mark_order_failed', order.provider_order_id, 'Card refuzat');
    assert.equal(failed.status, 'esuata');
    assert.equal(await stock('p11'), 6);

    const other = await createOrder([{ productId: 'p11', quantity: 1 }]);
    await call('minibar_mark_order_paid', other.provider_order_id, 'ntp-2', other.total_bani);
    const unchanged = await call('minibar_mark_order_failed', other.provider_order_id, 'întârziată');
    assert.equal(unchanged.status, 'platita');
    assert.equal(await stock('p11'), 5);
  });

  test('expirată, apoi plătită totuși: stocul se ia din nou și adminul primește un mesaj', async () => {
    const order = await createOrder([{ productId: 'p11', quantity: 2 }]);
    await db.exec(`update minibar_orders set expires_at = now() - interval '1 minute'`);
    assert.equal((await db.query<{ n: number }>('select minibar_expire_pending_orders() as n')).rows[0].n, 1);
    assert.equal(await stock('p11'), 6);

    const paid = await call('minibar_mark_order_paid', order.provider_order_id, 'ntp-3', order.total_bani);
    assert.equal(paid.status, 'platita');
    assert.match(paid.status_message ?? '', /expirase/);
    assert.equal(await stock('p11'), 4);
  });

  test('rambursată după plată: anulată, fără să pună stocul la loc', async () => {
    const order = await createOrder([{ productId: 'p11', quantity: 1 }]);
    await call('minibar_mark_order_paid', order.provider_order_id, 'ntp-4', order.total_bani);
    const reversed = await call('minibar_mark_order_reversed', order.provider_order_id, 'Rambursată');
    assert.equal(reversed.status, 'anulata');
    assert.equal(await stock('p11'), 5);
  });

  test('comandă necunoscută', async () => {
    await assert.rejects(call('minibar_mark_order_paid', 'EB-99999-x', null, 100), { message: 'COMANDA_NEGASITA' });
  });

  test('suma confirmată diferită de total: comanda rămâne neplătită', async () => {
    const order = await createOrder([{ productId: 'p11', quantity: 1 }]);
    await assert.rejects(call('minibar_mark_order_paid', order.provider_order_id, 'ntp-6', 100), {
      message: 'SUMA_DIFERITA:100:1800',
    });
    await assert.rejects(call('minibar_mark_order_paid', order.provider_order_id, 'ntp-6', null), /SUMA_DIFERITA/);
    const r = await db.query<{ status: string }>('select status from minibar_orders where id = $1', [order.id]);
    assert.equal(r.rows[0].status, 'in_asteptare');
  });
});

describe('TVA', () => {
  test('oprit implicit: comenzile au 0%, prețul rămâne același', async () => {
    const order = await createOrder([{ productId: 'p1', quantity: 1 }, { productId: 'p11', quantity: 1 }]);
    assert.deepEqual(order.lines.map((l) => [l.productId, l.vatPercent]), [['p1', 0], ['p11', 0]]);
    assert.equal(order.total_bani, 800 + 1800);
  });

  test('pornit din setări: fiecare linie primește cota produsului; comenzile vechi nu se schimbă', async () => {
    const before = await createOrder([{ productId: 'p1', quantity: 1 }]);
    await db.exec('update minibar_settings set vat_payer = true where id = 1');
    const after = await createOrder([{ productId: 'p1', quantity: 1 }, { productId: 'p11', quantity: 1 }]);
    assert.deepEqual(after.lines.map((l) => [l.productId, l.vatPercent]), [['p1', 11], ['p11', 21]]);
    assert.equal(after.total_bani, 800 + 1800);
    const old = await db.query<{ lines: OrderRow['lines'] }>('select lines from minibar_orders where id = $1', [before.id]);
    assert.equal(old.rows[0].lines[0].vatPercent, 0);
  });
});

describe('limite împotriva blocării stocului', () => {
  test('maximum 10 bucăți dintr-un produs', async () => {
    await assert.rejects(createOrder([{ productId: 'p1', quantity: 11 }]), { message: 'CANTITATE_INVALIDA' });
    assert.equal((await createOrder([{ productId: 'p1', quantity: 10 }])).lines[0].quantity, 10);
  });

  test('maximum 10 plăți neterminate în același timp; după expirare se poate din nou', async () => {
    for (let i = 0; i < 10; i++) await createOrder([{ productId: 'p1', quantity: 1 }]);
    await assert.rejects(createOrder([{ productId: 'p1', quantity: 1 }]), { message: 'PREA_MULTE_PLATI_IN_CURS' });

    await db.exec(`update minibar_orders set expires_at = now() - interval '1 minute'`);
    assert.equal((await createOrder([{ productId: 'p1', quantity: 1 }])).status, 'in_asteptare');
  });
});

describe('admin și drepturi', () => {
  test('anularea din admin cere un admin și pune stocul la loc', async () => {
    const order = await createOrder([{ productId: 'p11', quantity: 1 }]);
    await call('minibar_mark_order_paid', order.provider_order_id, 'ntp-5', order.total_bani);

    await assert.rejects(db.query('select minibar_cancel_order($1)', [order.id]), { message: 'DOAR_ADMIN' });

    await db.query('insert into minibar_admins (user_id) values ($1)', [ADMIN_ID]);
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [ADMIN_ID]);
    await db.query('select minibar_cancel_order($1)', [order.id]);
    const r = await db.query<{ status: string }>('select status from minibar_orders where id = $1', [order.id]);
    assert.equal(r.rows[0].status, 'anulata');
    assert.equal(await stock('p11'), 6);
  });

  test('anonimul vede doar produsele active și nu poate apela funcțiile de plată', async () => {
    await createOrder([{ productId: 'p11', quantity: 1 }]);
    await db.exec(`update minibar_products set active = false where id = 'p2'`);

    await db.exec('set role anon');
    const products = await db.query('select id from minibar_products');
    assert.equal(products.rows.length, 16);
    assert.equal((await db.query('select * from minibar_orders')).rows.length, 0);
    assert.equal((await db.query('select * from minibar_settings')).rows.length, 0);
    await assert.rejects(createOrder([{ productId: 'p11', quantity: 1 }]), /permission denied/);
    await assert.rejects(db.query(`select minibar_mark_order_paid('x', 'y', 1)`), /permission denied/);
    // RLS nu dă eroare la o modificare nepermisă, doar nu modifică niciun rând; verificăm prețul mai jos.
    await db.exec(`update minibar_products set price_bani = 1`);
    await db.exec('reset role');
    assert.equal((await db.query<{ price_bani: number }>(`select price_bani from minibar_products where id = 'p11'`)).rows[0].price_bani, 1800);
  });

  test('un utilizator autentificat care nu e admin nu vede comenzile', async () => {
    await createOrder([{ productId: 'p11', quantity: 1 }]);
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, ['22222222-2222-2222-2222-222222222222']);
    await db.exec('set role authenticated');
    assert.equal((await db.query('select * from minibar_orders')).rows.length, 0);
    await db.exec('reset role');

    await db.query('insert into minibar_admins (user_id) values ($1)', ['22222222-2222-2222-2222-222222222222']);
    await db.exec('set role authenticated');
    assert.equal((await db.query('select * from minibar_orders')).rows.length, 1);
    await db.exec('reset role');
  });
});
