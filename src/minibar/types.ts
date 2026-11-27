// Toate sumele sunt în bani (număr întreg), ca să nu apară erori de rotunjire: 12,50 lei = 1250.

// Categoriile din meniul minibarului, în ordinea în care apar pe pagină.
export type Category = 'soft-drinks' | 'bere' | 'vin' | 'spirtoase';

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'soft-drinks', label: 'Soft drinks' },
  { id: 'bere', label: 'Bere' },
  { id: 'vin', label: 'Vin' },
  { id: 'spirtoase', label: 'Spirtoase' },
];

// Categoriile cu alcool: dacă sunt în coș, clientul confirmă la plată că are peste 18 ani.
export const ALCOHOL_CATEGORIES: Category[] = ['bere', 'vin', 'spirtoase'];

export interface Product {
  id: string;
  name: string; // în română; se folosește și pe comandă și la NETOPIA
  nameEn?: string; // numele în engleză și germană, pentru pagina oaspetelui; lipsă = numele românesc
  nameDe?: string;
  description: string;
  category: Category;
  priceBani: number; // prețul final, cu TVA inclus
  vatPercent: number; // cota de TVA (21, 11, 0); se aplică doar când firma e plătitoare de TVA
  stock: number;
  lowStockThreshold: number;
  active: boolean; // produsele inactive nu apar clientului
  imageUrl?: string; // fără imagine se arată un placeholder cu iconița categoriei
}

export interface OrderLine {
  productId: string;
  name: string; // numele și prețul se copiază în comandă, ca să nu se schimbe la o editare ulterioară
  unitPriceBani: number; // cu TVA inclus
  quantity: number;
  vatPercent?: number; // cota din momentul comenzii (0 înainte ca firma să fie plătitoare de TVA)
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
  vatPayer: boolean; // firma e plătitoare de TVA: comenzile noi primesc cota fiecărui produs
}

// Coșul: id produs → cantitate.
export type Cart = Record<string, number>;
