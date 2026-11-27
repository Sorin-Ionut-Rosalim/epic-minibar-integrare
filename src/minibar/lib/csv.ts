import { ORDER_STATUS_LABEL, type Order } from '../types';
import { baniToInput, formatDateTime } from './format';
import { orderVatBani } from './vat';
import type { TopProduct } from './reports';

// CSV cu ";" și zecimale cu virgulă, ca să se deschidă direct în Excel pe română.

function cell(value: string | number): string {
  let text = String(value);
  // Excel tratează celulele care încep cu = + - @ ca formule; un apostrof le face text simplu.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(header: string[], rows: (string | number)[][]): string {
  return [header, ...rows].map((row) => row.map(cell).join(';')).join('\r\n');
}

export function ordersCsv(orders: Order[]): string {
  return toCsv(
    ['Număr', 'Data', 'Produse', 'Total cu TVA (lei)', 'TVA (lei)', 'Cameră', 'Email', 'Status', 'Procesator', 'Referință plată'],
    orders.map((o) => [
      o.number,
      formatDateTime(o.createdAt),
      o.lines.map((l) => `${l.quantity} × ${l.name}`).join(', '),
      baniToInput(o.totalBani),
      baniToInput(orderVatBani(o)),
      o.room ?? '',
      o.email ?? '',
      ORDER_STATUS_LABEL[o.status],
      o.paymentProvider,
      o.paymentId,
    ]),
  );
}

export function topProductsCsv(products: TopProduct[]): string {
  return toCsv(
    ['Produs', 'Bucăți vândute', 'Vânzări (lei)'],
    products.map((p) => [p.name, p.quantity, baniToInput(p.revenueBani)]),
  );
}

export function downloadCsv(filename: string, csv: string): void {
  // BOM-ul de la început face Excel să citească diacriticele corect.
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
