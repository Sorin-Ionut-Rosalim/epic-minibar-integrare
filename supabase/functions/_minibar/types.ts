// Rândul din tabela `minibar_orders`, așa cum îl întoarce baza de date.
export interface OrderRow {
  id: string;
  number: string;
  created_at: string;
  status: 'in_asteptare' | 'platita' | 'esuata' | 'expirata' | 'anulata';
  lines: { productId: string; name: string; unitPriceBani: number; quantity: number; vatPercent?: number }[];
  total_bani: number;
  room: string | null;
  email: string | null;
  provider_order_id: string;
  payment_id: string | null;
  status_message: string | null;
  access_token: string;
}

// Ce le trebuie funcțiilor din baza de date. În producție e implementat cu supabase-js (db.ts),
// în teste cu obiecte simple.
export interface Db {
  createPendingOrder(items: { productId: string; quantity: number }[], room: string | null, email: string): Promise<OrderRow>;
  setPaymentId(orderId: string, paymentId: string | null): Promise<void>;
  // amountBani = suma confirmată de NETOPIA; baza de date refuză dacă nu e totalul comenzii (SUMA_DIFERITA).
  markPaid(providerOrderId: string, paymentId: string | null, amountBani: number | null): Promise<OrderRow>;
  markFailed(providerOrderId: string, message: string): Promise<OrderRow>;
  markReversed(providerOrderId: string, message: string): Promise<OrderRow>;
  expirePending(): Promise<void>;
  getOrderForCustomer(orderId: string, accessToken: string): Promise<OrderRow | null>;
  logNotification(entry: {
    providerOrderId: string | null;
    providerStatus: number | null;
    verified: boolean;
    result: string;
    payload: unknown;
  }): Promise<void>;
}
