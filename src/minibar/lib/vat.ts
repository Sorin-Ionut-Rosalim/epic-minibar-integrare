import type { Order, OrderLine } from '../types';

// TVA-ul cuprins într-un preț care îl include deja: preț × cotă / (100 + cotă), rotunjit la ban.
export function vatOfGross(grossBani: number, percent: number): number {
  return percent > 0 ? Math.round((grossBani * percent) / (100 + percent)) : 0;
}

export function lineVatBani(line: OrderLine): number {
  return vatOfGross(line.unitPriceBani * line.quantity, line.vatPercent ?? 0);
}

export function orderVatBani(order: Order): number {
  return order.lines.reduce((sum, line) => sum + lineVatBani(line), 0);
}
