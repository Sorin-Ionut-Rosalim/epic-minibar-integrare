// Setările minibarului.

// Minibarul stă pe subdomeniul lui (ex. https://minibar.epicboutique.ro), deci paginile pornesc de la rădăcină.
// Dacă ar sta vreodată sub o cale (ex. /minibar), aici se pune calea, fără „/” la final.
export const MINIBAR_BASE = '';

export const PATHS = {
  home: MINIBAR_BASE || '/',
  plata: `${MINIBAR_BASE}/plata`, // aici revine clientul de la NETOPIA
  termeni: `${MINIBAR_BASE}/termeni`,
  confidentialitate: `${MINIBAR_BASE}/confidentialitate`,
  ridicare: `${MINIBAR_BASE}/ridicare`,
  anulareRetur: `${MINIBAR_BASE}/anulare-retur`,
  contact: `${MINIBAR_BASE}/contact`,
  admin: `${MINIBAR_BASE}/admin`,
  qr: `${MINIBAR_BASE}/qr`,
} as const;

// Logo-ul hotelului, inclus în modul (copia celui de pe site): fără cereri spre alte domenii.
export { default as LOGO_URL } from './assets/logo.svg';

// Camerele, cum se salvează pe comandă (pe pagină se traduc: Room 1, Zimmer 1). Câmpul rămâne opțional.
export const ROOMS = ['Camera 1', 'Camera 2', 'Camera 3', 'Camera 4', 'Camera 5', 'Camera 6'];

// Același plafon ca pe server (minibar_create_pending_order).
export const MAX_PER_PRODUCT = 10;

// Avertismentul „mediu de test NETOPIA” la plată. La lansare: VITE_MINIBAR_NETOPIA_SANDBOX=false.
export const NETOPIA_SANDBOX = import.meta.env.VITE_MINIBAR_NETOPIA_SANDBOX !== 'false';
