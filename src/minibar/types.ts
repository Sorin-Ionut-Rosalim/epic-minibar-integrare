// Toate sumele sunt în bani (număr întreg), ca să nu apară erori de rotunjire: 12,50 lei = 1250.

export type Category = 'vinuri' | 'bere' | 'cafea-ceai' | 'apa-sucuri' | 'snacks' | 'ciocolata';

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'vinuri', label: 'Vinuri & spumante' },
  { id: 'bere', label: 'Beri locale' },
  { id: 'cafea-ceai', label: 'Specialty coffee & ceai' },
  { id: 'apa-sucuri', label: 'Apă & sucuri' },
  { id: 'snacks', label: 'Snacks' },
  { id: 'ciocolata', label: 'Ciocolată' },
];

// Categoriile cu alcool: dacă sunt în coș, clientul confirmă la plată că are peste 18 ani.
export const ALCOHOL_CATEGORIES: Category[] = ['vinuri', 'bere'];

export interface Product {
  id: string;
  name: string;
  description: string;
  category: Category;
  priceBani: number;
  stock: number;
  lowStockThreshold: number;
  active: boolean; // produsele inactive nu apar clientului
  imageUrl?: string; // fără imagine se arată un placeholder cu iconița categoriei
}

export interface OrderLine {
  productId: string;
  name: string; // numele și prețul se copiază în comandă, ca să nu se schimbe la o editare ulterioară
  unitPriceBani: number;
  quantity: number;
}

// in_asteptare = plata NETOPIA pornită, încă neconfirmată (stocul e rezervat). esuata = refuzată.
// expirata = neplătită la timp. anulata = anulată din admin sau rambursată după plată.
export type OrderStatus = 'in_asteptare' | 'platita' | 'esuata' | 'expirata' | 'anulata';

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  in_asteptare: 'În așteptare',
  platita: 'Plătită',
  esuata: 'Eșuată',
  expirata: 'Expirată',
  anulata: 'Anulată',
};

export interface Order {
  id: string;
  number: string; // ex. EB-00012
  createdAt: string; // ISO
  lines: OrderLine[];
  totalBani: number;
  room: string | null;
  email: string | null;
  status: OrderStatus;
  paymentProvider: string;
  paymentId: string; // referința plății la procesator; date de card nu se păstrează niciodată
  statusMessage?: string | null; // ex. motivul refuzului sau o notă pentru admin
}

export interface Settings {
  feePercent: number;
  feeFixedBani: number;
}

// Coșul: id produs → cantitate.
export type Cart = Record<string, number>;
