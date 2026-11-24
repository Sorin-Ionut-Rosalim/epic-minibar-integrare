// Id unic pentru produsele adăugate din admin.
// crypto.randomUUID există doar pe HTTPS sau localhost; pe http (ex. o adresă de test din rețea)
// folosim crypto.getRandomValues, care merge peste tot.
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}
