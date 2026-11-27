const leiFormat = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// 1250 → "12,50 lei"
export function formatLei(bani: number): string {
  return `${leiFormat.format(bani / 100)} lei`;
}

// 1250 → "12,50" (pentru câmpuri de editare și CSV)
export function baniToInput(bani: number): string {
  return (bani / 100).toFixed(2).replace('.', ',');
}

// "12,50" sau "12.5" → 1250. Întoarce null dacă nu e un preț valid.
export function parseLei(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

// `locale`: limba paginii (ro-RO, en-GB, de-DE); adminul folosește româna.
export function formatDateTime(iso: string, locale = 'ro-RO'): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

// Ziua în ora locală, "2026-11-10". Luna e primele 7 caractere.
export function localDayKey(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}
