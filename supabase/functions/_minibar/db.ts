// Implementarea `Db` cu supabase-js și cheia service_role (o primește automat orice funcție Supabase).
// Cheia service_role trece peste regulile RLS, deci stă doar pe server.
import { createClient } from 'npm:@supabase/supabase-js@2';
import type { Db, OrderRow } from './types.ts';

export function createDb(url: string, serviceRoleKey: string): Db {
  const supabase = createClient(url, serviceRoleKey, { auth: { persistSession: false } });

  async function rpc(fn: string, args: Record<string, unknown>): Promise<OrderRow> {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) throw new Error(error.message);
    return data as OrderRow;
  }

  return {
    createPendingOrder: (items, room, email) =>
      rpc('minibar_create_pending_order', { p_items: items, p_room: room, p_email: email }),
    async setPaymentId(orderId, paymentId) {
      const { error } = await supabase.from('minibar_orders').update({ payment_id: paymentId }).eq('id', orderId);
      if (error) throw new Error(error.message);
    },
    markPaid: (id, paymentId, amountBani) =>
      rpc('minibar_mark_order_paid', { p_provider_order_id: id, p_payment_id: paymentId, p_amount_bani: amountBani }),
    markFailed: (id, message) => rpc('minibar_mark_order_failed', { p_provider_order_id: id, p_message: message }),
    markReversed: (id, message) => rpc('minibar_mark_order_reversed', { p_provider_order_id: id, p_message: message }),
    async expirePending() {
      const { error } = await supabase.rpc('minibar_expire_pending_orders');
      if (error) throw new Error(error.message);
    },
    async getOrderForCustomer(orderId, accessToken) {
      const { data, error } = await supabase
        .from('minibar_orders')
        .select('*')
        .eq('id', orderId)
        .eq('access_token', accessToken)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data as OrderRow | null;
    },
    async logNotification(entry) {
      const { error } = await supabase.from('minibar_payment_notifications').insert({
        provider_order_id: entry.providerOrderId,
        provider_status: entry.providerStatus,
        verified: entry.verified,
        result: entry.result,
        payload: entry.payload,
      });
      if (error) console.error('Nu am putut salva notificarea:', error.message);
    },
  };
}
