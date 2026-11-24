import { Download } from 'lucide-react';
import { cancelOrder } from '../../api';
import { downloadCsv, ordersCsv } from '../../lib/csv';
import { formatDateTime, formatLei, localDayKey } from '../../lib/format';
import { ORDER_STATUS_LABEL, type Order } from '../../types';

export default function OrdersTab({ orders, onChanged }: { orders: Order[]; onChanged: () => void }) {
  async function cancel(order: Order) {
    const ok = window.confirm(
      `Anulezi comanda ${order.number}? Produsele se întorc pe stoc. Banii NU se returnează automat: rambursarea o faci din panoul NETOPIA.`,
    );
    if (!ok) return;
    try {
      await cancelOrder(order.id);
    } catch (error) {
      window.alert(`Comanda nu a putut fi anulată: ${error instanceof Error ? error.message : error}`);
    }
    onChanged();
  }

  return (
    <section>
      <div className="mb-between" style={{ marginBottom: 16 }}>
        <h2 className="mb-h2">
          Comenzi <span className="mb-small">({orders.length})</span>
        </h2>
        <button
          type="button"
          className="mb-btn mb-btn--ghost"
          disabled={orders.length === 0}
          onClick={() => downloadCsv(`comenzi-minibar-${localDayKey(new Date())}.csv`, ordersCsv(orders))}
        >
          <Download className="mb-icon" aria-hidden /> Export CSV
        </button>
      </div>

      {orders.length === 0 ? (
        <p className="mb-card mb-card--pad mb-center mb-small">Încă nu există comenzi.</p>
      ) : (
        <div className="mb-card mb-table-wrap">
          <table className="mb-table" style={{ minWidth: 720 }}>
            <thead>
              <tr>
                <th>Număr</th>
                <th>Data</th>
                <th>Produse</th>
                <th className="mb-right">Total</th>
                <th>Cameră</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className={order.status === 'platita' ? '' : 'mb-dim'}>
                  <td className="mb-nowrap mb-num">{order.number}</td>
                  <td className="mb-nowrap mb-num">{formatDateTime(order.createdAt)}</td>
                  <td>
                    {order.lines.map((l) => `${l.quantity} × ${l.name}`).join(', ')}
                    {order.email && <div className="mb-small">{order.email}</div>}
                  </td>
                  <td className="mb-nowrap mb-right mb-num mb-strong">{formatLei(order.totalBani)}</td>
                  <td className="mb-nowrap">{order.room ?? '—'}</td>
                  <td>
                    <span className={`mb-badge mb-badge--${order.status}`}>{ORDER_STATUS_LABEL[order.status]}</span>
                    {order.statusMessage && (
                      <div className="mb-small" style={{ marginTop: 6, maxWidth: 220 }}>
                        {order.statusMessage}
                      </div>
                    )}
                  </td>
                  <td className="mb-right">
                    {order.status === 'platita' && (
                      <button type="button" className="mb-btn--text mb-small" onClick={() => cancel(order)}>
                        Anulează
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
