// Tot ce vorbește minibarul cu Supabase: produse, comenzi, setări, plata NETOPIA și autentificarea adminului.
//
// Reguli (impuse în baza de date, supabase/migrations):
// - oaspetele poate doar citi produsele active;
// - comenzile le creează și le marchează plătite DOAR funcțiile de server (supabase/functions);
// - restul îl vede și îl schimbă doar un utilizator trecut în tabela minibar_admins.
import { supabase } from './supabase';
import type { Order, OrderStatus, Product, Settings } from './types';

// ---------------------------------------------------------------------------------------------------------
// Produse, comenzi, setări
// ---------------------------------------------------------------------------------------------------------

interface ProductRow {
  id: string;
  name: string;
  name_en: string | null;
  name_de: string | null;
  description: string;
  category: Product['category'];
  price_bani: number;
  vat_percent: number | string;
  stock: number;
  low_stock_threshold: number;
  active: boolean;
  image_url: string | null;
}

interface OrderRow {
  id: string;
  number: string;
  created_at: string;
  status: OrderStatus;
  lines: Order['lines'];
  total_bani: number;
  room: string | null;
  email: string | null;
  payment_provider: string;
  payment_id: string | null;
  status_message: string | null;
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  name: r.name,
  nameEn: r.name_en ?? undefined,
  nameDe: r.name_de ?? undefined,
  description: r.description,
  category: r.category,
  priceBani: r.price_bani,
  vatPercent: Number(r.vat_percent),
  stock: r.stock,
  lowStockThreshold: r.low_stock_threshold,
  active: r.active,
  imageUrl: r.image_url ?? undefined,
});

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  number: r.number,
  createdAt: r.created_at,
  status: r.status,
  lines: r.lines,
  totalBani: r.total_bani,
  room: r.room,
  email: r.email,
  paymentProvider: r.payment_provider,
  paymentId: r.payment_id ?? '',
  statusMessage: r.status_message,
});

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export async function listProducts(): Promise<Product[]> {
  const rows = check(await supabase.from('minibar_products').select('*').order('sort_order').order('name'));
  return (rows as ProductRow[]).map(toProduct);
}

export async function saveProduct(p: Product): Promise<void> {
  check(
    await supabase.from('minibar_products').upsert({
      id: p.id,
      name: p.name,
      name_en: p.nameEn || null,
      name_de: p.nameDe || null,
      description: p.description,
      category: p.category,
      price_bani: p.priceBani,
      vat_percent: p.vatPercent,
      stock: p.stock,
      low_stock_threshold: p.lowStockThreshold,
      active: p.active,
      image_url: p.imageUrl ?? null,
    }),
  );
}

export async function deleteProduct(id: string): Promise<void> {
  check(await supabase.from('minibar_products').delete().eq('id', id));
}

export async function listOrders(): Promise<Order[]> {
  const rows = check(
    await supabase.from('minibar_orders').select('*').order('created_at', { ascending: false }).limit(2000),
  );
  return (rows as OrderRow[]).map(toOrder);
}

// Comanda plătită devine „anulata” și produsele se întorc pe stoc. Banii se returnează din panoul NETOPIA.
export async function cancelOrder(id: string): Promise<void> {
  check(await supabase.rpc('minibar_cancel_order', { p_order_id: id }));
}

export async function getSettings(): Promise<Settings> {
  const row = check(await supabase.from('minibar_settings').select('*').eq('id', 1).single()) as {
    fee_percent: number | string;
    fee_fixed_bani: number;
    vat_payer: boolean;
  };
  return { feePercent: Number(row.fee_percent), feeFixedBani: row.fee_fixed_bani, vatPayer: row.vat_payer };
}

export async function saveSettings(s: Settings): Promise<void> {
  check(
    await supabase
      .from('minibar_settings')
      .update({ fee_percent: s.feePercent, fee_fixed_bani: s.feeFixedBani, vat_payer: s.vatPayer })
      .eq('id', 1),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Plata NETOPIA (funcțiile de server minibar-creare-plata și minibar-stare-comanda)
// ---------------------------------------------------------------------------------------------------------

// Eroare de la funcțiile de server: `message` e textul în română, `code` (dacă există) îl traduce pagina.
// Fără răspuns de la server (fără internet), code = 'network'.
export class MinibarError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
    readonly params: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data as T;
  const context = (error as { context?: Response }).context;
  const payload = context && typeof context.json === 'function' ? await context.json().catch(() => null) : null;
  if (!payload?.error) throw new MinibarError('Nu ne-am putut conecta. Verifică internetul și încearcă din nou.', 'network');
  throw new MinibarError(payload.error, typeof payload.code === 'string' ? payload.code : null, payload.params ?? {});
}

// Serverul rezervă produsele, creează comanda și cere plata la NETOPIA. Întoarce pagina de plată NETOPIA.
export async function startPayment(input: {
  items: { productId: string; quantity: number }[];
  room: string | null;
  email: string;
  returnUrl: string; // adresa minibarului în site; clientul revine pe …/plata
  lang: 'ro' | 'en' | 'de'; // limba paginii de plată NETOPIA (germana nu există acolo: engleză)
}): Promise<{ orderId: string; accessToken: string; paymentUrl: string }> {
  return callFunction('minibar-creare-plata', { ...input });
}

export type PaymentState = 'platita' | 'in_asteptare' | 'esuata';

// După întoarcerea de la NETOPIA: a intrat plata? (o confirmă doar notificarea semnată primită de server)
export async function orderStatus(orderId: string, accessToken: string): Promise<{ state: PaymentState; order: Order }> {
  const { order: o } = await callFunction<{
    order: Omit<OrderRow, 'created_at' | 'total_bani' | 'status_message' | 'payment_provider' | 'payment_id'> & {
      createdAt: string;
      totalBani: number;
      statusMessage: string | null;
    };
  }>('minibar-stare-comanda', { comanda: orderId, cheie: accessToken });
  const order: Order = {
    id: o.id,
    number: o.number,
    createdAt: o.createdAt,
    status: o.status,
    lines: o.lines,
    totalBani: o.totalBani,
    room: o.room,
    email: o.email,
    paymentProvider: 'netopia',
    paymentId: '',
    statusMessage: o.statusMessage,
  };
  const state: PaymentState = o.status === 'platita' ? 'platita' : o.status === 'in_asteptare' ? 'in_asteptare' : 'esuata';
  return { state, order };
}

// ---------------------------------------------------------------------------------------------------------
// Adminul (cont Supabase care trebuie să fie și în tabela minibar_admins)
// ---------------------------------------------------------------------------------------------------------

export const adminAuth = {
  async currentEmail(): Promise<string | null> {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.email ?? null;
  },
  async signIn(email: string, password: string): Promise<string | null> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? 'Email sau parolă greșită.' : null;
  },
  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  },
  async isAdmin(): Promise<boolean> {
    const { data } = await supabase.from('minibar_admins').select('user_id').limit(1);
    return (data ?? []).length > 0;
  },
};
