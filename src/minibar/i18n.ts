// Limbile paginilor pentru oaspeți: română, engleză, germană, ca pe epicboutique.ro.
// Pagina de administrare rămâne în română.
//
// Ce limbă se arată, în ordine:
// 1. cea din adresă, ?lang=en (așa poate trimite site-ul principal limba aleasă acolo, pentru că subdomeniul
//    nu vede ce a ales oaspetele pe epicboutique.ro); se ține minte;
// 2. cea aleasă înainte pe minibar (localStorage, cheia „epic-lang”, aceeași ca pe site);
// 3. limba telefonului, dacă e engleză sau germană (oaspetele străin care scanează QR-ul);
// 4. româna.
import { useCallback, useEffect, useState } from 'react';
import type { Category, Product } from './types';

export type Lang = 'ro' | 'en' | 'de';
export const LANGS: Lang[] = ['ro', 'en', 'de'];

const STORAGE_KEY = 'epic-lang';
const CHANGE_EVENT = 'epic-lang-change';

const asLang = (value: string | null | undefined): Lang | null =>
  value === 'ro' || value === 'en' || value === 'de' ? value : null;

function readLang(): Lang {
  const fromUrl = asLang(new URLSearchParams(window.location.search).get('lang'));
  let stored: Lang | null = null;
  try {
    if (fromUrl) localStorage.setItem(STORAGE_KEY, fromUrl);
    stored = asLang(localStorage.getItem(STORAGE_KEY));
  } catch {
    // fără localStorage (mod privat): doar adresa și limba telefonului
  }
  const fromPhone = asLang(navigator.language?.slice(0, 2).toLowerCase());
  return fromUrl ?? stored ?? (fromPhone === 'ro' ? null : fromPhone) ?? 'ro';
}

const ro = {
  'lang.label': 'Limba',
  'home.eyebrow': 'Minibar · Self-service',
  'home.title': 'Un mic răsfăț, la orice oră',
  'home.lead': 'Alege ce îți face poftă, plătește cu cardul și ia produsele direct din minibar.',
  'home.loading': 'Se încarcă produsele…',
  'home.loadError': 'Produsele nu s-au putut încărca. Reîncarcă pagina.',
  'home.note': 'Prețuri în lei, cu TVA inclus. Băuturile alcoolice se vând exclusiv persoanelor peste 18 ani.',
  'cat.soft-drinks': 'Soft drinks',
  'cat.bere': 'Bere',
  'cat.vin': 'Vin',
  'cat.spirtoase': 'Spirtoase',
  'product.soldOut': 'Stoc epuizat',
  'product.less': 'Scade cantitatea pentru {name}',
  'product.add': 'Adaugă {name}',
  'cart.empty': 'Coșul e gol',
  'cart.one': '1 produs',
  'cart.many': '{n} produse',
  'cart.toPayment': 'Spre plată',
  'cart.pay': 'Plătește',
  'cart.redirecting': 'Te trimitem la plată…',
  'checkout.back': 'Înapoi la produse',
  'checkout.yourOrder': 'Comanda ta',
  'checkout.total': 'Total',
  'checkout.details': 'Detalii',
  'checkout.email': 'Email pentru confirmare și chitanță',
  'checkout.emailPlaceholder': 'nume@exemplu.ro',
  'checkout.room': 'Camera ta (opțional)',
  'checkout.noRoom': 'Nu doresc să precizez',
  'room': 'Camera {n}',
  'checkout.payByCard': 'Plată cu cardul',
  'checkout.netopia':
    'Plătești pe pagina securizată NETOPIA Payments, apoi revii automat aici. Datele cardului le introduci doar la NETOPIA; noi nu le vedem.',
  'checkout.sandboxTitle': 'Mediu de test NETOPIA (sandbox).',
  'checkout.sandbox': 'Nu se iau bani reali. Folosește cardurile de test NETOPIA, nu un card adevărat.',
  'checkout.accept1': 'Am citit și accept',
  'checkout.acceptTerms': 'Termenii și condițiile',
  'checkout.acceptAnd': 'și',
  'checkout.acceptPrivacy': 'Politica de confidențialitate',
  'checkout.adult': 'Confirm că am împlinit 18 ani (comanda conține băuturi alcoolice).',
  'checkout.cardOnly': 'Plata se face doar cu cardul. Tichetele de vacanță nu se pot folosi la minibar.',
  'confirm.eyebrow': 'Plată confirmată',
  'confirm.title': 'Poți lua produsele din minibar',
  'confirm.thanks': 'Îți mulțumim! Savurează-le în tihnă.',
  'confirm.number': 'Număr comandă',
  'confirm.date': 'Data și ora',
  'confirm.room': 'Cameră',
  'confirm.totalPaid': 'Total plătit',
  'confirm.vat': 'din care TVA',
  'confirm.problem1': 'Lipsește un produs sau e deteriorat? Sună-ne la',
  'confirm.problem2': 'și spune numărul comenzii.',
  'confirm.newOrder': 'Comandă nouă',
  'return.checking': 'Se confirmă plata…',
  'return.wait': 'Nu închide pagina. De obicei durează doar câteva secunde.',
  'return.slow1': 'Confirmarea durează mai mult decât de obicei. Dacă banii ți-au fost luați și pagina nu se schimbă, sună-ne la',
  'return.slow2': 'Dacă ai renunțat la plată, nu ți s-a luat niciun ban; comanda se anulează automat în cel mult 10 minute.',
  'return.back': 'Înapoi la minibar',
  'return.failedTitle': 'Plata nu a reușit',
  'return.failed': 'Nu ți s-a luat niciun ban; poți încerca din nou.',
  'return.failedNoTake': 'Nu lua produse din minibar pentru această comandă.',
  'return.notFoundTitle': 'Comanda nu a fost găsită',
  'return.notFound': 'Dacă ai plătit și ai ajuns aici, sună-ne la',
  'footer.legal': 'Informații legale',
  'footer.cards': 'Metode de plată acceptate',
  'footer.payments': 'plăți procesate de NETOPIA Payments',
  'footer.anpc': 'ANPC · Soluționarea alternativă a litigiilor',
  'footer.office': 'Sediu social',
  'footer.phone': 'Tel.',
  'footer.prices': 'Prețurile sunt în lei (RON) și includ TVA. Plata se face doar cu cardul.',
  'legal.termeni': 'Termeni și condiții',
  'legal.confidentialitate': 'Confidențialitate (GDPR)',
  'legal.ridicare': 'Ridicarea produselor',
  'legal.anulare-retur': 'Anulare și retur',
  'legal.contact': 'Contact',
  'legal.back': 'Înapoi la minibar',
  'legal.privacyTitle': 'Politica de confidențialitate',
  'legal.nav': 'Pagini legale',
  'legal.eyebrow': 'Minibar · Informații legale',
  'legal.updated': 'Ultima actualizare',
  'legal.modelTitle': 'Text model.',
  'legal.model': 'Se verifică de un jurist și de contabil înainte de lansare. Valorile marcate „mock” sunt de exemplu.',
  'legal.prevails': '',
  'err.network': 'Nu ne-am putut conecta. Verifică internetul și încearcă din nou.',
  'err.COS_GOL': 'Coșul este gol.',
  'err.COS_INVALID': 'Coșul nu este valid.',
  'err.CANTITATE_INVALIDA': 'Cantitatea nu este validă.',
  'err.PRODUS_INDISPONIBIL': '„{name}” nu mai este disponibil.',
  'err.STOC_INSUFICIENT': 'Stoc insuficient pentru „{name}” (au mai rămas {available}).',
  'err.PREA_MULTE_PLATI_IN_CURS': 'Sunt prea multe plăți în curs. Te rugăm să încerci din nou peste câteva minute.',
  'err.EMAIL_INVALID': 'Adresa de email nu este validă.',
  'err.CAMERA_INVALIDA': 'Camera nu este validă.',
  'err.PLATA_NEPORNITA': 'Plata nu a putut fi pornită. Te rugăm să încerci din nou.',
  'err.generic': 'A apărut o eroare. Te rugăm să încerci din nou.',
};

export type MessageKey = keyof typeof ro;

const en: Record<MessageKey, string> = {
  'lang.label': 'Language',
  'home.eyebrow': 'Minibar · Self-service',
  'home.title': 'A little treat, any time',
  'home.lead': 'Pick what you fancy, pay by card and take your drinks straight from the minibar.',
  'home.loading': 'Loading products…',
  'home.loadError': 'Products could not be loaded. Please reload the page.',
  'home.note': 'Prices in lei (RON), VAT included. Alcoholic drinks are sold only to persons aged 18 or over.',
  'cat.soft-drinks': 'Soft drinks',
  'cat.bere': 'Beer',
  'cat.vin': 'Wine',
  'cat.spirtoase': 'Spirits',
  'product.soldOut': 'Sold out',
  'product.less': 'Decrease quantity of {name}',
  'product.add': 'Add {name}',
  'cart.empty': 'Your cart is empty',
  'cart.one': '1 item',
  'cart.many': '{n} items',
  'cart.toPayment': 'Checkout',
  'cart.pay': 'Pay',
  'cart.redirecting': 'Taking you to payment…',
  'checkout.back': 'Back to products',
  'checkout.yourOrder': 'Your order',
  'checkout.total': 'Total',
  'checkout.details': 'Details',
  'checkout.email': 'Email for confirmation and receipt',
  'checkout.emailPlaceholder': 'name@example.com',
  'checkout.room': 'Your room (optional)',
  'checkout.noRoom': 'Prefer not to say',
  'room': 'Room {n}',
  'checkout.payByCard': 'Card payment',
  'checkout.netopia':
    'You pay on the secure NETOPIA Payments page and then return here automatically. You enter your card details only at NETOPIA; we never see them.',
  'checkout.sandboxTitle': 'NETOPIA test environment (sandbox).',
  'checkout.sandbox': 'No real money is taken. Use the NETOPIA test cards, not a real card.',
  'checkout.accept1': 'I have read and accept the',
  'checkout.acceptTerms': 'Terms and conditions',
  'checkout.acceptAnd': 'and the',
  'checkout.acceptPrivacy': 'Privacy policy',
  'checkout.adult': 'I confirm I am 18 or older (the order contains alcoholic drinks).',
  'checkout.cardOnly': 'Card payment only. Holiday vouchers cannot be used at the minibar.',
  'confirm.eyebrow': 'Payment confirmed',
  'confirm.title': 'You can take your products from the minibar',
  'confirm.thanks': 'Thank you! Enjoy.',
  'confirm.number': 'Order number',
  'confirm.date': 'Date and time',
  'confirm.room': 'Room',
  'confirm.totalPaid': 'Total paid',
  'confirm.vat': 'of which VAT',
  'confirm.problem1': 'A product is missing or damaged? Call us at',
  'confirm.problem2': 'and give us the order number.',
  'confirm.newOrder': 'New order',
  'return.checking': 'Confirming your payment…',
  'return.wait': 'Please keep this page open. It usually takes only a few seconds.',
  'return.slow1': 'The confirmation is taking longer than usual. If you were charged and the page does not change, call us at',
  'return.slow2': 'If you cancelled the payment, you were not charged; the order is cancelled automatically within 10 minutes.',
  'return.back': 'Back to the minibar',
  'return.failedTitle': 'The payment did not go through',
  'return.failed': 'You were not charged; you can try again.',
  'return.failedNoTake': 'Please do not take products from the minibar for this order.',
  'return.notFoundTitle': 'Order not found',
  'return.notFound': 'If you paid and ended up here, call us at',
  'footer.legal': 'Legal information',
  'footer.cards': 'Accepted payment methods',
  'footer.payments': 'payments processed by NETOPIA Payments',
  'footer.anpc': 'ANPC · Alternative dispute resolution',
  'footer.office': 'Registered office',
  'footer.phone': 'Phone',
  'footer.prices': 'Prices are in lei (RON) and include VAT. Card payment only.',
  'legal.termeni': 'Terms and conditions',
  'legal.confidentialitate': 'Privacy (GDPR)',
  'legal.ridicare': 'Product pickup',
  'legal.anulare-retur': 'Cancellation and returns',
  'legal.contact': 'Contact',
  'legal.back': 'Back to the minibar',
  'legal.privacyTitle': 'Privacy policy',
  'legal.nav': 'Legal pages',
  'legal.eyebrow': 'Minibar · Legal information',
  'legal.updated': 'Last updated',
  'legal.modelTitle': 'Model text.',
  'legal.model': 'To be reviewed by a lawyer and the accountant before launch. Values marked “mock” are examples.',
  'legal.prevails': 'This is a translation; the Romanian version prevails.',
  'err.network': 'We could not connect. Check your internet connection and try again.',
  'err.COS_GOL': 'Your cart is empty.',
  'err.COS_INVALID': 'Your cart is not valid.',
  'err.CANTITATE_INVALIDA': 'The quantity is not valid.',
  'err.PRODUS_INDISPONIBIL': '“{name}” is no longer available.',
  'err.STOC_INSUFICIENT': 'Not enough stock for “{name}” ({available} left).',
  'err.PREA_MULTE_PLATI_IN_CURS': 'Too many payments in progress. Please try again in a few minutes.',
  'err.EMAIL_INVALID': 'The email address is not valid.',
  'err.CAMERA_INVALIDA': 'The room is not valid.',
  'err.PLATA_NEPORNITA': 'The payment could not be started. Please try again.',
  'err.generic': 'Something went wrong. Please try again.',
};

const de: Record<MessageKey, string> = {
  'lang.label': 'Sprache',
  'home.eyebrow': 'Minibar · Self-Service',
  'home.title': 'Ein kleiner Genuss, zu jeder Zeit',
  'home.lead': 'Wählen Sie, worauf Sie Lust haben, zahlen Sie mit Karte und nehmen Sie die Produkte direkt aus der Minibar.',
  'home.loading': 'Produkte werden geladen…',
  'home.loadError': 'Die Produkte konnten nicht geladen werden. Bitte laden Sie die Seite neu.',
  'home.note': 'Preise in Lei (RON), inklusive MwSt. Alkoholische Getränke nur an Personen ab 18 Jahren.',
  'cat.soft-drinks': 'Erfrischungsgetränke',
  'cat.bere': 'Bier',
  'cat.vin': 'Wein',
  'cat.spirtoase': 'Spirituosen',
  'product.soldOut': 'Ausverkauft',
  'product.less': 'Menge von {name} verringern',
  'product.add': '{name} hinzufügen',
  'cart.empty': 'Ihr Warenkorb ist leer',
  'cart.one': '1 Artikel',
  'cart.many': '{n} Artikel',
  'cart.toPayment': 'Zur Kasse',
  'cart.pay': 'Bezahlen',
  'cart.redirecting': 'Weiter zur Zahlung…',
  'checkout.back': 'Zurück zu den Produkten',
  'checkout.yourOrder': 'Ihre Bestellung',
  'checkout.total': 'Summe',
  'checkout.details': 'Angaben',
  'checkout.email': 'E-Mail für Bestätigung und Beleg',
  'checkout.emailPlaceholder': 'name@beispiel.de',
  'checkout.room': 'Ihr Zimmer (optional)',
  'checkout.noRoom': 'Keine Angabe',
  'room': 'Zimmer {n}',
  'checkout.payByCard': 'Kartenzahlung',
  'checkout.netopia':
    'Sie bezahlen auf der sicheren Seite von NETOPIA Payments und kehren danach automatisch hierher zurück. Ihre Kartendaten geben Sie nur bei NETOPIA ein; wir sehen sie nie.',
  'checkout.sandboxTitle': 'NETOPIA-Testumgebung (Sandbox).',
  'checkout.sandbox': 'Es wird kein echtes Geld abgebucht. Verwenden Sie die NETOPIA-Testkarten, keine echte Karte.',
  'checkout.accept1': 'Ich habe die',
  'checkout.acceptTerms': 'Allgemeinen Geschäftsbedingungen',
  'checkout.acceptAnd': 'und die',
  'checkout.acceptPrivacy': 'Datenschutzerklärung gelesen und akzeptiere sie',
  'checkout.adult': 'Ich bestätige, dass ich mindestens 18 Jahre alt bin (die Bestellung enthält alkoholische Getränke).',
  'checkout.cardOnly': 'Nur Kartenzahlung. Urlaubsgutscheine können an der Minibar nicht verwendet werden.',
  'confirm.eyebrow': 'Zahlung bestätigt',
  'confirm.title': 'Sie können die Produkte aus der Minibar nehmen',
  'confirm.thanks': 'Vielen Dank! Genießen Sie es.',
  'confirm.number': 'Bestellnummer',
  'confirm.date': 'Datum und Uhrzeit',
  'confirm.room': 'Zimmer',
  'confirm.totalPaid': 'Bezahlt',
  'confirm.vat': 'davon MwSt.',
  'confirm.problem1': 'Fehlt ein Produkt oder ist es beschädigt? Rufen Sie uns an unter',
  'confirm.problem2': 'und nennen Sie die Bestellnummer.',
  'confirm.newOrder': 'Neue Bestellung',
  'return.checking': 'Zahlung wird bestätigt…',
  'return.wait': 'Bitte lassen Sie die Seite geöffnet. Das dauert meist nur wenige Sekunden.',
  'return.slow1': 'Die Bestätigung dauert länger als üblich. Wenn Ihnen Geld abgebucht wurde und sich die Seite nicht ändert, rufen Sie uns an unter',
  'return.slow2': 'Wenn Sie die Zahlung abgebrochen haben, wurde nichts abgebucht; die Bestellung wird innerhalb von 10 Minuten automatisch storniert.',
  'return.back': 'Zurück zur Minibar',
  'return.failedTitle': 'Die Zahlung ist fehlgeschlagen',
  'return.failed': 'Es wurde nichts abgebucht; Sie können es erneut versuchen.',
  'return.failedNoTake': 'Bitte nehmen Sie für diese Bestellung keine Produkte aus der Minibar.',
  'return.notFoundTitle': 'Bestellung nicht gefunden',
  'return.notFound': 'Wenn Sie bezahlt haben und hier gelandet sind, rufen Sie uns an unter',
  'footer.legal': 'Rechtliche Informationen',
  'footer.cards': 'Akzeptierte Zahlungsmethoden',
  'footer.payments': 'Zahlungen abgewickelt von NETOPIA Payments',
  'footer.anpc': 'ANPC · Alternative Streitbeilegung',
  'footer.office': 'Sitz',
  'footer.phone': 'Tel.',
  'footer.prices': 'Preise in Lei (RON), inklusive MwSt. Nur Kartenzahlung.',
  'legal.termeni': 'AGB',
  'legal.confidentialitate': 'Datenschutz (DSGVO)',
  'legal.ridicare': 'Abholung der Produkte',
  'legal.anulare-retur': 'Stornierung und Rückgabe',
  'legal.contact': 'Kontakt',
  'legal.back': 'Zurück zur Minibar',
  'legal.privacyTitle': 'Datenschutzerklärung',
  'legal.nav': 'Rechtliche Seiten',
  'legal.eyebrow': 'Minibar · Rechtliche Informationen',
  'legal.updated': 'Zuletzt aktualisiert',
  'legal.modelTitle': 'Mustertext.',
  'legal.model': 'Wird vor dem Start von einem Juristen und dem Buchhalter geprüft. Mit „mock“ markierte Werte sind Beispiele.',
  'legal.prevails': 'Dies ist eine Übersetzung; maßgeblich ist die rumänische Fassung.',
  'err.network': 'Keine Verbindung möglich. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.',
  'err.COS_GOL': 'Ihr Warenkorb ist leer.',
  'err.COS_INVALID': 'Ihr Warenkorb ist ungültig.',
  'err.CANTITATE_INVALIDA': 'Die Menge ist ungültig.',
  'err.PRODUS_INDISPONIBIL': '„{name}“ ist nicht mehr verfügbar.',
  'err.STOC_INSUFICIENT': 'Nicht genug Bestand für „{name}“ (noch {available}).',
  'err.PREA_MULTE_PLATI_IN_CURS': 'Zu viele laufende Zahlungen. Bitte versuchen Sie es in einigen Minuten erneut.',
  'err.EMAIL_INVALID': 'Die E-Mail-Adresse ist ungültig.',
  'err.CAMERA_INVALIDA': 'Das Zimmer ist ungültig.',
  'err.PLATA_NEPORNITA': 'Die Zahlung konnte nicht gestartet werden. Bitte versuchen Sie es erneut.',
  'err.generic': 'Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.',
};

const DICT: Record<Lang, Record<MessageKey, string>> = { ro, en, de };

export const LOCALE: Record<Lang, string> = { ro: 'ro-RO', en: 'en-GB', de: 'de-DE' };

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function translate(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  const text = DICT[lang][key] ?? ro[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m)) : text;
}

// Numele produsului în limba aleasă; dacă lipsește traducerea, numele românesc.
export function productName(product: Pick<Product, 'name' | 'nameEn' | 'nameDe'>, lang: Lang): string {
  if (lang === 'en' && product.nameEn) return product.nameEn;
  if (lang === 'de' && product.nameDe) return product.nameDe;
  return product.name;
}

// „Camera 3” (cum se salvează pe comandă) → „Room 3” / „Zimmer 3”.
export function roomLabel(room: string, t: Translate): string {
  const n = room.match(/^Camera (\d+)$/)?.[1];
  return n ? t('room', { n }) : room;
}

export const categoryKey = (category: Category) => `cat.${category}` as MessageKey;

// La încărcarea paginii pornește în română (așa se randează și pe server), apoi citește limba din browser.
// Ce apare mai târziu (de ex. pasul de plată) pornește direct în limba aleasă, fără să clipească în română.
let pageLoaded = false;

export function useI18n() {
  const [lang, setLangState] = useState<Lang>(() => (pageLoaded ? readLang() : 'ro'));

  useEffect(() => {
    pageLoaded = true;
    const sync = () => setLangState(readLang());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // fără localStorage (mod privat): limba se schimbă doar pe pagina curentă
    }
    setLangState(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const t: Translate = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  return { lang, setLang, t };
}

// Textul unei erori în limba paginii: după codul trimis de server; altfel mesajul (în română) așa cum e.
export function errorMessage(error: unknown, t: Translate): string {
  const coded = error as { code?: unknown; params?: Record<string, string>; message?: unknown };
  const key = `err.${String(coded?.code)}` as MessageKey;
  if (typeof coded?.code === 'string' && key in ro) return t(key, coded.params);
  return typeof coded?.message === 'string' && coded.message ? coded.message : t('err.generic');
}
