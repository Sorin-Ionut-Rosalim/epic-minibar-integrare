// Datele firmei și ale hotelului, într-un singur loc. Le folosesc subsolul, paginile legale și contactul.
//
// `real(...)` = preluat de pe epicboutique.ro.
// `mock(...)` = valoare inventată pentru demo; pe pagină apare cu eticheta „mock”.
// Înainte de lansare, fiecare `mock(...)` se înlocuiește cu datele reale ale firmei și devine `real(...)`.

export interface CompanyField {
  value: string;
  mock: boolean;
}

const real = (value: string): CompanyField => ({ value, mock: false });
const mock = (value: string): CompanyField => ({ value, mock: true });

export const COMPANY = {
  // Firma care încasează și emite documentele (din certificatul de înregistrare).
  legalName: mock('Exemplu Hospitality SRL'),
  cui: mock('RO12345678'),
  regCom: mock('J32/123/2020'),
  registeredOffice: mock('Str. Exemplu nr. 1, Sibiu, jud. Sibiu'),

  // Hotelul, adică locul unde se ridică produsele.
  brand: real('Epic Boutique Sibiu'),
  hotelAddress: real('Strada Konrad Haas nr. 1, Sibiu, România'),
  phone: real('0721 488 244'),
  email: real('office.epicboutique@gmail.com'),
  supportHours: mock('zilnic, 08:00–22:00'),

  // Adresa pentru cereri privind datele personale (GDPR). Poate fi aceeași cu emailul de contact.
  privacyEmail: mock('office.epicboutique@gmail.com'),
} as const;

// Data ultimei actualizări a textelor legale. Se schimbă la orice modificare de conținut.
export const LEGAL_UPDATED = { ro: '27 noiembrie 2026', en: '27 November 2026', de: '27. November 2026' };
