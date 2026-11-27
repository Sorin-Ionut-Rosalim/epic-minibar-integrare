import type { Order, Settings } from '../types';
import { localDayKey } from './format';
import { orderVatBani } from './vat';

// Perioada raportului: o zi ("2026-11-10") sau o lună ("2026-11").
export type Period = { kind: 'zi'; value: string } | { kind: 'luna'; value: string };

export function ordersInPeriod(orders: Order[], period: Period): Order[] {
  return orders.filter((order) => {
    const day = localDayKey(order.createdAt);
    return period.kind === 'zi' ? day === period.value : day.startsWith(period.value);
  });
}

// Comisionul estimat pentru o comandă: procent din total + sumă fixă pe tranzacție.
export function estimateFeeBani(totalBani: number, settings: Settings): number {
  return Math.round((totalBani * settings.feePercent) / 100) + settings.feeFixedBani;
}

export interface TopProduct {
  name: string;
  quantity: number;
  revenueBani: number;
}

export interface Report {
  orderCount: number;
  salesBani: number; // cu TVA
  vatBani: number; // TVA colectat (0 înainte ca firma să fie plătitoare de TVA)
  feeBani: number;
  netBani: number;
  topProducts: TopProduct[]; // cele mai vândute primele
}

// Se numără doar comenzile plătite; cele anulate sunt ignorate.
export function buildReport(orders: Order[], settings: Settings): Report {
  const paid = orders.filter((o) => o.status === 'platita');
  const salesBani = paid.reduce((sum, o) => sum + o.totalBani, 0);
  const vatBani = paid.reduce((sum, o) => sum + orderVatBani(o), 0);
  const feeBani = paid.reduce((sum, o) => sum + estimateFeeBani(o.totalBani, settings), 0);

  const byProduct = new Map<string, TopProduct>();
  for (const order of paid) {
    for (const line of order.lines) {
      const entry = byProduct.get(line.productId) ?? { name: line.name, quantity: 0, revenueBani: 0 };
      entry.quantity += line.quantity;
      entry.revenueBani += line.unitPriceBani * line.quantity;
      byProduct.set(line.productId, entry);
    }
  }
  const topProducts = [...byProduct.values()].sort(
    (a, b) => b.quantity - a.quantity || b.revenueBani - a.revenueBani,
  );

  return { orderCount: paid.length, salesBani, vatBani, feeBani, netBani: salesBani - vatBani - feeBani, topProducts };
}
