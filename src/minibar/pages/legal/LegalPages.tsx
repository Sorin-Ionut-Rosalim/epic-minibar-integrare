import { COMPANY } from '../../company';
import CompanyValue from '../../components/CompanyValue';
import { telHref } from '../../components/LegalFooter';
import { PATHS } from '../../config';
import { useI18n, type Lang } from '../../i18n';
import LegalLayout from './LegalLayout';

// Textele paginilor cerute de NETOPIA la validarea site-ului, în română, engleză și germană. Sunt texte MODEL,
// scrise pentru situația minibarului (plată online cu cardul, ridicare pe loc, fără personal). Un jurist le
// verifică înainte de lansare. Versiunea română prevalează; EN și DE sunt traduceri.

const Firma = ({ lang }: { lang: Lang }) => {
  const office = { ro: 'cu sediul social în', en: 'with its registered office at', de: 'mit Sitz in' }[lang];
  const reg = { ro: 'Nr. Reg. Com.', en: 'Trade Register no.', de: 'Handelsregister-Nr.' }[lang];
  return (
    <>
      <CompanyValue field={COMPANY.legalName} />, CUI <CompanyValue field={COMPANY.cui} />, {reg}{' '}
      <CompanyValue field={COMPANY.regCom} />, {office} <CompanyValue field={COMPANY.registeredOffice} />
    </>
  );
};
const Telefon = () => <a href={telHref(COMPANY.phone.value)}>{COMPANY.phone.value}</a>;
const Email = () => <a href={`mailto:${COMPANY.email.value}`}>{COMPANY.email.value}</a>;
const Ext = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener">
    {children}
  </a>
);
const Mock = ({ children }: { children: string }) => <span className="mb-mock-note">[mock: {children}]</span>;

// Emailul de retragere, deja completat; clientul adaugă doar numărul comenzii și datele lui.
function withdrawalHref(lang: Lang): string {
  const subject = { ro: 'Retragere din contract - comanda minibar', en: 'Withdrawal from contract - minibar order', de: 'Widerruf - Minibar-Bestellung' }[lang];
  const body = {
    ro: 'Vă notific prin prezenta retragerea mea din contractul de vânzare a următoarelor produse:\n\nNumăr comandă:\nData comenzii:\nNume:\nAdresă:\nData:\n',
    en: 'I hereby give notice that I withdraw from my contract of sale of the following goods:\n\nOrder number:\nOrder date:\nName:\nAddress:\nDate:\n',
    de: 'Hiermit widerrufe ich den von mir abgeschlossenen Vertrag über den Kauf der folgenden Waren:\n\nBestellnummer:\nBestelldatum:\nName:\nAnschrift:\nDatum:\n',
  }[lang];
  return `mailto:${COMPANY.email.value}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// ---------------------------------------------------------------------------------------------------------
// Termeni și condiții
// ---------------------------------------------------------------------------------------------------------

export function TermsPage() {
  const { lang, t } = useI18n();
  return (
    <LegalLayout page="termeni" title={t('legal.termeni')}>
      {lang === 'en' ? <TermsEn /> : lang === 'de' ? <TermsDe /> : <TermsRo />}
    </LegalLayout>
  );
}

function TermsRo() {
  return (
    <>
      <h2>1. Cine vinde</h2>
      <p>
        Vânzătorul (comerciantul) este <Firma lang="ro" />. Această firmă vinde produsele din minibarul self-service de
        pe holul {COMPANY.brand.value} ({COMPANY.hotelAddress.value}), încasează plata și emite documentul fiscal.
        NETOPIA Payments doar procesează plata cu cardul și nu este parte la contractul de vânzare. Ne poți contacta la{' '}
        <Telefon /> sau <Email />.
      </p>

      <h2>2. Ce acoperă acești termeni</h2>
      <p>
        Termenii se aplică cumpărării de produse din minibar prin pagina web la care ajungi scanând codul QR de pe
        minibar. Plasând o comandă, confirmi că ai citit și accepți acești termeni.
      </p>

      <h2>3. Comanda</h2>
      <p>
        Alegi produsele și cantitățile, apoi plătești cu cardul. Comanda este încheiată în momentul în care plata este
        confirmată; atunci primești pe ecran numărul comenzii, data și ora. Confirmarea și documentul fiscal se
        trimit și pe adresa de email pe care o completezi la comandă.
      </p>

      <h2>4. Prețuri</h2>
      <p>Prețurile sunt afișate în lei (RON) și includ TVA. Prețul plătit este cel afișat în momentul comenzii.</p>

      <h2>5. Plata</h2>
      <p>
        Plata se face exclusiv online, cu cardul (Visa, Mastercard), prin procesatorul de plăți NETOPIA Payments.
        Datele cardului se introduc pe pagina securizată a procesatorului; noi nu vedem și nu păstrăm datele cardului.
        Tichetele de vacanță nu se pot folosi la minibar.
      </p>

      <h2>6. Documentul fiscal</h2>
      <p>
        Pentru fiecare comandă plătită, vânzătorul emite documentul fiscal prevăzut de lege.{' '}
        <Mock>modul de emitere (bon, factură sau chitanță electronică) se stabilește cu contabilul</Mock>
      </p>

      <h2>7. Băuturi alcoolice</h2>
      <p>
        Băuturile alcoolice se vând numai persoanelor care au împlinit 18 ani. La comandă confirmi că ai peste 18 ani.
      </p>

      <h2>8. Ridicarea produselor</h2>
      <p>
        Produsele se ridică imediat din minibar, după confirmarea plății. Detalii în pagina{' '}
        <a href={PATHS.ridicare}>Ridicarea produselor</a>.
      </p>

      <h2>9. Anulare, retragere, retur și rambursare</h2>
      <p>
        Vezi pagina <a href={PATHS.anulareRetur}>Anulare și retur</a>, unde găsești și formularul de retragere.
      </p>

      <h2>10. Date personale</h2>
      <p>
        Vezi <a href={PATHS.confidentialitate}>Politica de confidențialitate</a>.
      </p>

      <h2>11. Reclamații și litigii</h2>
      <p>
        Pentru orice problemă, contactează-ne la <Telefon /> sau <Email /> și îți răspundem cât mai repede. Ca
        consumator, te poți adresa și Autorității Naționale pentru Protecția Consumatorilor (
        <Ext href="https://anpc.ro">anpc.ro</Ext>) sau poți apela la{' '}
        <Ext href="https://anpc.ro/ce-este-sal/">soluționarea alternativă a litigiilor</Ext>. Se aplică legea română.
      </p>
    </>
  );
}

function TermsEn() {
  return (
    <>
      <h2>1. Who sells</h2>
      <p>
        The seller (merchant) is <Firma lang="en" />. This company sells the products in the self-service minibar in
        the lobby of {COMPANY.brand.value} ({COMPANY.hotelAddress.value}), collects the payment and issues the tax
        document. NETOPIA Payments only processes the card payment and is not a party to the sales contract. You can
        contact us at <Telefon /> or <Email />.
      </p>

      <h2>2. What these terms cover</h2>
      <p>
        These terms apply to buying products from the minibar through the web page you reach by scanning the QR code
        on the minibar. By placing an order you confirm that you have read and accept these terms.
      </p>

      <h2>3. The order</h2>
      <p>
        You choose the products and quantities and then pay by card. The order is concluded when the payment is
        confirmed; you then see the order number, date and time on screen. The confirmation and the tax document are
        also sent to the email address you enter when ordering.
      </p>

      <h2>4. Prices</h2>
      <p>Prices are shown in lei (RON) and include VAT. The price paid is the one shown at the time of the order.</p>

      <h2>5. Payment</h2>
      <p>
        Payment is made only online, by card (Visa, Mastercard), through the payment processor NETOPIA Payments. Card
        details are entered on the processor’s secure page; we never see or store card details. Holiday vouchers
        cannot be used at the minibar.
      </p>

      <h2>6. Tax document</h2>
      <p>
        For every paid order the seller issues the tax document required by law.{' '}
        <Mock>how it is issued (receipt, invoice or e-receipt) is to be agreed with the accountant</Mock>
      </p>

      <h2>7. Alcoholic drinks</h2>
      <p>Alcoholic drinks are sold only to persons aged 18 or over. When ordering you confirm that you are over 18.</p>

      <h2>8. Product pickup</h2>
      <p>
        Products are taken from the minibar right after the payment is confirmed. Details on the{' '}
        <a href={PATHS.ridicare}>Product pickup</a> page.
      </p>

      <h2>9. Cancellation, withdrawal, returns and refunds</h2>
      <p>
        See the <a href={PATHS.anulareRetur}>Cancellation and returns</a> page, which also contains the withdrawal
        form.
      </p>

      <h2>10. Personal data</h2>
      <p>
        See the <a href={PATHS.confidentialitate}>Privacy policy</a>.
      </p>

      <h2>11. Complaints and disputes</h2>
      <p>
        For any problem, contact us at <Telefon /> or <Email /> and we will reply as soon as possible. As a consumer you
        may also contact the Romanian National Authority for Consumer Protection (<Ext href="https://anpc.ro">anpc.ro</Ext>)
        or use <Ext href="https://anpc.ro/ce-este-sal/">alternative dispute resolution</Ext>. Romanian law applies.
      </p>
    </>
  );
}

function TermsDe() {
  return (
    <>
      <h2>1. Verkäufer</h2>
      <p>
        Verkäufer (Händler) ist <Firma lang="de" />. Dieses Unternehmen verkauft die Produkte der Self-Service-Minibar in
        der Lobby von {COMPANY.brand.value} ({COMPANY.hotelAddress.value}), nimmt die Zahlung entgegen und stellt den
        Steuerbeleg aus. NETOPIA Payments wickelt nur die Kartenzahlung ab und ist nicht Partei des Kaufvertrags. Sie
        erreichen uns unter <Telefon /> oder <Email />.
      </p>

      <h2>2. Geltungsbereich</h2>
      <p>
        Diese Bedingungen gelten für den Kauf von Produkten aus der Minibar über die Webseite, die Sie durch Scannen
        des QR-Codes an der Minibar erreichen. Mit Ihrer Bestellung bestätigen Sie, dass Sie diese Bedingungen gelesen
        haben und akzeptieren.
      </p>

      <h2>3. Bestellung</h2>
      <p>
        Sie wählen Produkte und Mengen und bezahlen mit Karte. Der Vertrag kommt zustande, sobald die Zahlung bestätigt
        ist; dann sehen Sie Bestellnummer, Datum und Uhrzeit auf dem Bildschirm. Die Bestätigung und der Steuerbeleg
        werden auch an die bei der Bestellung angegebene E-Mail-Adresse gesendet.
      </p>

      <h2>4. Preise</h2>
      <p>
        Die Preise werden in Lei (RON) angezeigt und enthalten die MwSt. Es gilt der zum Zeitpunkt der Bestellung
        angezeigte Preis.
      </p>

      <h2>5. Zahlung</h2>
      <p>
        Die Zahlung erfolgt ausschließlich online mit Karte (Visa, Mastercard) über den Zahlungsdienstleister NETOPIA
        Payments. Die Kartendaten geben Sie auf der sicheren Seite des Dienstleisters ein; wir sehen und speichern
        keine Kartendaten. Urlaubsgutscheine können an der Minibar nicht verwendet werden.
      </p>

      <h2>6. Steuerbeleg</h2>
      <p>
        Für jede bezahlte Bestellung stellt der Verkäufer den gesetzlich vorgeschriebenen Steuerbeleg aus.{' '}
        <Mock>die Art des Belegs (Kassenbon, Rechnung oder E-Beleg) wird mit dem Buchhalter festgelegt</Mock>
      </p>

      <h2>7. Alkoholische Getränke</h2>
      <p>
        Alkoholische Getränke werden nur an Personen ab 18 Jahren verkauft. Bei der Bestellung bestätigen Sie, dass Sie
        über 18 sind.
      </p>

      <h2>8. Abholung</h2>
      <p>
        Die Produkte werden direkt nach der Zahlungsbestätigung aus der Minibar genommen. Einzelheiten auf der Seite{' '}
        <a href={PATHS.ridicare}>Abholung der Produkte</a>.
      </p>

      <h2>9. Stornierung, Widerruf, Rückgabe und Erstattung</h2>
      <p>
        Siehe die Seite <a href={PATHS.anulareRetur}>Stornierung und Rückgabe</a>, dort finden Sie auch das
        Widerrufsformular.
      </p>

      <h2>10. Personenbezogene Daten</h2>
      <p>
        Siehe die <a href={PATHS.confidentialitate}>Datenschutzerklärung</a>.
      </p>

      <h2>11. Beschwerden und Streitigkeiten</h2>
      <p>
        Bei Problemen kontaktieren Sie uns unter <Telefon /> oder <Email />; wir antworten so schnell wie möglich. Als
        Verbraucher können Sie sich auch an die rumänische Verbraucherschutzbehörde ANPC (
        <Ext href="https://anpc.ro">anpc.ro</Ext>) wenden oder die{' '}
        <Ext href="https://anpc.ro/ce-este-sal/">alternative Streitbeilegung</Ext> nutzen. Es gilt rumänisches Recht.
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Confidențialitate
// ---------------------------------------------------------------------------------------------------------

export function PrivacyPage() {
  const { lang, t } = useI18n();
  return (
    <LegalLayout page="confidentialitate" title={t('legal.privacyTitle')}>
      {lang === 'en' ? <PrivacyEn /> : lang === 'de' ? <PrivacyDe /> : <PrivacyRo />}
    </LegalLayout>
  );
}

const PrivacyEmail = () => (
  <a href={`mailto:${COMPANY.privacyEmail.value}`}>
    <CompanyValue field={COMPANY.privacyEmail} />
  </a>
);

function PrivacyRo() {
  return (
    <>
      <h2>1. Operatorul datelor</h2>
      <p>
        Operatorul datelor tale este <Firma lang="ro" />. Pentru orice întrebare despre datele personale ne scrii la{' '}
        <PrivacyEmail />.
      </p>

      <h2>2. Ce date prelucrăm</h2>
      <ul>
        <li>produsele comandate, suma, data și ora comenzii;</li>
        <li>camera în care stai, dacă alegi să o completezi (opțional);</li>
        <li>adresa de email, la care primești confirmarea comenzii și documentul fiscal;</li>
        <li>
          rezultatul plății și o referință a tranzacției de la procesator. <strong>Nu</strong> primim și nu păstrăm
          datele cardului.
        </li>
      </ul>

      <h2>3. De ce și pe ce temei</h2>
      <ul>
        <li>ca să încheiem și să executăm comanda (art. 6 alin. 1 lit. b din GDPR);</li>
        <li>ca să ținem evidențele contabile și fiscale cerute de lege (art. 6 alin. 1 lit. c);</li>
        <li>ca să îți trimitem confirmarea și documentul fiscal pe email (art. 6 alin. 1 lit. b și c).</li>
      </ul>
      <p>Nu folosim datele pentru marketing și nu facem profilare.</p>

      <h2>4. Cui le transmitem</h2>
      <ul>
        <li>
          NETOPIA Payments, procesatorul plăților cu cardul: primește suma, produsele comandate și emailul tău, iar
          datele cardului le introduci direct pe pagina lor;
        </li>
        <li>
          furnizorul de găzduire a aplicației <Mock>de completat la lansare</Mock>;
        </li>
        <li>contabilului, pentru evidența fiscală;</li>
        <li>autorităților, doar când legea o cere.</li>
      </ul>

      <h2>5. Cât timp le păstrăm</h2>
      <p>
        Datele comenzilor se păstrează cât cere legislația financiar-contabilă. Emailul folosit doar pentru confirmare se
        păstrează <Mock>perioadă de stabilit, de exemplu 12 luni</Mock>.
      </p>

      <h2>6. Drepturile tale</h2>
      <p>
        Ai dreptul de acces, de rectificare, de ștergere, de restricționare, de portabilitate și de opoziție. Le exerciți
        scriindu-ne la adresa de mai sus. Dacă ești nemulțumit, poți depune o plângere la Autoritatea Națională de
        Supraveghere a Prelucrării Datelor cu Caracter Personal (
        <Ext href="https://www.dataprotection.ro">dataprotection.ro</Ext>).
      </p>

      <h2>7. Stocare în browser</h2>
      <p>
        Pagina nu folosește cookie-uri de marketing sau de analiză. Folosește doar stocarea din browser necesară
        funcționării (de exemplu limba aleasă).
      </p>
    </>
  );
}

function PrivacyEn() {
  return (
    <>
      <h2>1. Data controller</h2>
      <p>
        The controller of your data is <Firma lang="en" />. For any question about your personal data, write to us at{' '}
        <PrivacyEmail />.
      </p>

      <h2>2. What data we process</h2>
      <ul>
        <li>the products ordered, the amount, the date and time of the order;</li>
        <li>your room, if you choose to enter it (optional);</li>
        <li>your email address, where you receive the order confirmation and the tax document;</li>
        <li>
          the payment result and a transaction reference from the processor. We do <strong>not</strong> receive or
          store card details.
        </li>
      </ul>

      <h2>3. Why and on what legal basis</h2>
      <ul>
        <li>to conclude and perform the order (Art. 6(1)(b) GDPR);</li>
        <li>to keep the accounting and tax records required by law (Art. 6(1)(c));</li>
        <li>to send you the confirmation and the tax document by email (Art. 6(1)(b) and (c)).</li>
      </ul>
      <p>We do not use the data for marketing and we do not do profiling.</p>

      <h2>4. Who we share it with</h2>
      <ul>
        <li>
          NETOPIA Payments, the card payment processor: it receives the amount, the products ordered and your email;
          you enter your card details directly on their page;
        </li>
        <li>
          the hosting provider of the application <Mock>to be filled in at launch</Mock>;
        </li>
        <li>our accountant, for tax records;</li>
        <li>public authorities, only when required by law.</li>
      </ul>

      <h2>5. How long we keep it</h2>
      <p>
        Order data is kept as long as required by accounting law. The email used only for the confirmation is kept for{' '}
        <Mock>period to be decided, for example 12 months</Mock>.
      </p>

      <h2>6. Your rights</h2>
      <p>
        You have the right of access, rectification, erasure, restriction, portability and objection. You can exercise
        them by writing to the address above. If you are not satisfied, you may complain to the Romanian data
        protection authority ANSPDCP (<Ext href="https://www.dataprotection.ro">dataprotection.ro</Ext>).
      </p>

      <h2>7. Browser storage</h2>
      <p>
        The page uses no marketing or analytics cookies. It only uses the browser storage needed for it to work (for
        example the chosen language).
      </p>
    </>
  );
}

function PrivacyDe() {
  return (
    <>
      <h2>1. Verantwortlicher</h2>
      <p>
        Verantwortlicher für Ihre Daten ist <Firma lang="de" />. Bei Fragen zu Ihren personenbezogenen Daten schreiben
        Sie uns an <PrivacyEmail />.
      </p>

      <h2>2. Welche Daten wir verarbeiten</h2>
      <ul>
        <li>die bestellten Produkte, den Betrag, Datum und Uhrzeit der Bestellung;</li>
        <li>Ihr Zimmer, falls Sie es angeben (optional);</li>
        <li>Ihre E-Mail-Adresse, an die die Bestellbestätigung und der Steuerbeleg gesendet werden;</li>
        <li>
          das Zahlungsergebnis und eine Transaktionsreferenz des Zahlungsdienstleisters. Kartendaten erhalten und
          speichern wir <strong>nicht</strong>.
        </li>
      </ul>

      <h2>3. Zweck und Rechtsgrundlage</h2>
      <ul>
        <li>zum Abschluss und zur Erfüllung der Bestellung (Art. 6 Abs. 1 lit. b DSGVO);</li>
        <li>zur gesetzlich vorgeschriebenen Buchführung und Steuerdokumentation (Art. 6 Abs. 1 lit. c);</li>
        <li>zum Versand der Bestätigung und des Steuerbelegs per E-Mail (Art. 6 Abs. 1 lit. b und c).</li>
      </ul>
      <p>Wir nutzen die Daten nicht für Werbung und erstellen keine Profile.</p>

      <h2>4. Empfänger</h2>
      <ul>
        <li>
          NETOPIA Payments, der Zahlungsdienstleister: erhält Betrag, bestellte Produkte und Ihre E-Mail; die
          Kartendaten geben Sie direkt auf dessen Seite ein;
        </li>
        <li>
          der Hosting-Anbieter der Anwendung <Mock>beim Start zu ergänzen</Mock>;
        </li>
        <li>unser Buchhalter, für die Steuerunterlagen;</li>
        <li>Behörden, nur wenn das Gesetz es verlangt.</li>
      </ul>

      <h2>5. Speicherdauer</h2>
      <p>
        Bestelldaten werden so lange aufbewahrt, wie es die Buchführungsvorschriften verlangen. Die nur für die
        Bestätigung genutzte E-Mail wird <Mock>Frist festzulegen, z. B. 12 Monate</Mock> gespeichert.
      </p>

      <h2>6. Ihre Rechte</h2>
      <p>
        Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch.
        Sie üben sie aus, indem Sie an die obige Adresse schreiben. Sie können sich auch bei der rumänischen
        Datenschutzbehörde ANSPDCP beschweren (<Ext href="https://www.dataprotection.ro">dataprotection.ro</Ext>).
      </p>

      <h2>7. Speicherung im Browser</h2>
      <p>
        Die Seite verwendet keine Werbe- oder Analyse-Cookies, nur den für die Funktion nötigen Browserspeicher (zum
        Beispiel die gewählte Sprache).
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Ridicarea produselor
// ---------------------------------------------------------------------------------------------------------

export function PickupPage() {
  const { lang, t } = useI18n();
  return (
    <LegalLayout page="ridicare" title={t('legal.ridicare')}>
      {lang === 'en' ? <PickupEn /> : lang === 'de' ? <PickupDe /> : <PickupRo />}
    </LegalLayout>
  );
}

const Hours = () => <CompanyValue field={COMPANY.supportHours} />;

function PickupRo() {
  return (
    <>
      <h2>Unde și când</h2>
      <p>
        Produsele se ridică din minibarul de pe holul {COMPANY.brand.value}, {COMPANY.hotelAddress.value}. Minibarul
        este disponibil 24 de ore din 24, 7 zile din 7, fără personal la fața locului.
      </p>

      <h2>Cum</h2>
      <ol>
        <li>Scanezi codul QR de pe minibar și alegi produsele.</li>
        <li>Plătești cu cardul.</li>
        <li>
          După confirmarea plății, pe ecran apare mesajul „Poți lua produsele din minibar”, cu numărul comenzii. Iei
          exact produsele și cantitățile din comandă.
        </li>
      </ol>

      <h2>Livrare</h2>
      <p>Produsele nu se livrează și nu se expediază. Nu există costuri de livrare.</p>

      <h2>Dacă un produs lipsește sau e deteriorat</h2>
      <p>
        Nu lua alt produs în locul lui. Sună-ne la <Telefon /> (<Hours />) sau scrie-ne la <Email />, cu numărul
        comenzii. Îți înlocuim produsul sau îți returnăm banii pentru el.
      </p>
    </>
  );
}

function PickupEn() {
  return (
    <>
      <h2>Where and when</h2>
      <p>
        Products are taken from the minibar in the lobby of {COMPANY.brand.value}, {COMPANY.hotelAddress.value}. The
        minibar is available 24 hours a day, 7 days a week, without staff on site.
      </p>

      <h2>How</h2>
      <ol>
        <li>Scan the QR code on the minibar and choose your products.</li>
        <li>Pay by card.</li>
        <li>
          Once the payment is confirmed, the screen shows “You can take your products from the minibar” with the order
          number. Take exactly the products and quantities in your order.
        </li>
      </ol>

      <h2>Delivery</h2>
      <p>Products are not delivered or shipped. There are no delivery costs.</p>

      <h2>If a product is missing or damaged</h2>
      <p>
        Do not take another product instead. Call us at <Telefon /> (<Hours />) or write to <Email /> with your order
        number. We will replace the product or refund it.
      </p>
    </>
  );
}

function PickupDe() {
  return (
    <>
      <h2>Wo und wann</h2>
      <p>
        Die Produkte werden aus der Minibar in der Lobby von {COMPANY.brand.value}, {COMPANY.hotelAddress.value}{' '}
        entnommen. Die Minibar ist rund um die Uhr, 7 Tage die Woche verfügbar, ohne Personal vor Ort.
      </p>

      <h2>So funktioniert es</h2>
      <ol>
        <li>QR-Code an der Minibar scannen und Produkte wählen.</li>
        <li>Mit Karte bezahlen.</li>
        <li>
          Nach der Zahlungsbestätigung erscheint „Sie können die Produkte aus der Minibar nehmen“ mit der
          Bestellnummer. Nehmen Sie genau die bestellten Produkte und Mengen.
        </li>
      </ol>

      <h2>Lieferung</h2>
      <p>Die Produkte werden nicht geliefert oder versendet. Es fallen keine Lieferkosten an.</p>

      <h2>Wenn ein Produkt fehlt oder beschädigt ist</h2>
      <p>
        Nehmen Sie kein anderes Produkt stattdessen. Rufen Sie uns an unter <Telefon /> (<Hours />) oder schreiben Sie
        an <Email /> mit der Bestellnummer. Wir ersetzen das Produkt oder erstatten den Preis.
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Anulare și retur (cu formularul de retragere, cerut de OUG 34/2014, art. 11¹)
// ---------------------------------------------------------------------------------------------------------

export function CancellationPage() {
  const { lang, t } = useI18n();
  return (
    <LegalLayout page="anulare-retur" title={t('legal.anulare-retur')}>
      {lang === 'en' ? <CancellationEn /> : lang === 'de' ? <CancellationDe /> : <CancellationRo />}
    </LegalLayout>
  );
}

const WithdrawalButton = ({ lang, label }: { lang: Lang; label: string }) => (
  <p>
    <a className="mb-btn mb-btn--ghost" href={withdrawalHref(lang)}>
      {label}
    </a>
  </p>
);

function CancellationRo() {
  return (
    <>
      <h2>Anularea comenzii</h2>
      <p>
        Până la apăsarea butonului „Plătește” poți modifica sau abandona comanda oricând, fără nicio obligație. După
        confirmarea plății, comanda nu mai poate fi anulată din pagină. Dacă ai plătit din greșeală și nu ai luat
        produsele, sună-ne la <Telefon /> și rezolvăm.
      </p>

      <h2>Dreptul de retragere</h2>
      <p>
        Produsele din minibar sunt alimente și băuturi care se pot deteriora sau expira rapid, iar unele sunt sigilate
        din motive de igienă. Pentru astfel de produse, dreptul de retragere de 14 zile nu se aplică (OUG nr. 34/2014,
        art. 16), mai ales după ce au fost desigilate.
      </p>

      <h2>Formularul de retragere</h2>
      <p>
        Dacă totuși vrei să te retragi din contract (de exemplu pentru produse pe care nu le-ai luat din minibar), ne
        trimiți o declarație clară pe email la <Email />. Butonul de mai jos deschide emailul deja completat cu
        modelul de formular; adaugi numărul comenzii, data, numele și adresa. Îți confirmăm primirea pe email.
      </p>
      <WithdrawalButton lang="ro" label="Mă retrag din contract" />

      <h2>Produse lipsă, deteriorate sau expirate</h2>
      <p>
        Dacă produsul nu era în minibar, era deteriorat sau expirat, ai dreptul la înlocuire sau la rambursarea integrală
        a prețului lui. Contactează-ne la <Telefon /> sau <Email />, cu numărul comenzii.
      </p>

      <h2>Rambursarea</h2>
      <p>
        Banii se returnează pe același card cu care ai plătit, prin NETOPIA Payments, în cel mult 14 zile de la
        aprobarea cererii. Timpul în care suma apare în cont depinde de banca ta.
      </p>
    </>
  );
}

function CancellationEn() {
  return (
    <>
      <h2>Cancelling the order</h2>
      <p>
        Until you press “Pay” you can change or abandon the order at any time, with no obligation. Once the payment is
        confirmed, the order can no longer be cancelled from the page. If you paid by mistake and did not take the
        products, call us at <Telefon /> and we will sort it out.
      </p>

      <h2>Right of withdrawal</h2>
      <p>
        Minibar products are food and drinks that can deteriorate or expire quickly, and some are sealed for hygiene
        reasons. For such products the 14-day right of withdrawal does not apply (Romanian GEO no. 34/2014, Art. 16),
        especially once they have been unsealed.
      </p>

      <h2>Withdrawal form</h2>
      <p>
        If you still wish to withdraw from the contract (for example for products you did not take from the minibar),
        send us a clear statement by email to <Email />. The button below opens an email already filled in with the
        model form; add the order number, date, your name and address. We will confirm receipt by email.
      </p>
      <WithdrawalButton lang="en" label="Withdraw from the contract" />

      <h2>Missing, damaged or expired products</h2>
      <p>
        If the product was not in the minibar, was damaged or expired, you are entitled to a replacement or a full
        refund of its price. Contact us at <Telefon /> or <Email /> with your order number.
      </p>

      <h2>Refunds</h2>
      <p>
        The money is refunded to the card you paid with, through NETOPIA Payments, within 14 days of the request being
        approved. How long it takes to appear in your account depends on your bank.
      </p>
    </>
  );
}

function CancellationDe() {
  return (
    <>
      <h2>Stornierung der Bestellung</h2>
      <p>
        Bis Sie auf „Bezahlen“ tippen, können Sie die Bestellung jederzeit ändern oder abbrechen, ohne jede
        Verpflichtung. Nach der Zahlungsbestätigung kann die Bestellung auf der Seite nicht mehr storniert werden.
        Wenn Sie versehentlich bezahlt und die Produkte nicht genommen haben, rufen Sie uns an unter <Telefon />.
      </p>

      <h2>Widerrufsrecht</h2>
      <p>
        Die Produkte der Minibar sind Lebensmittel und Getränke, die schnell verderben oder ablaufen können; einige sind
        aus Hygienegründen versiegelt. Für solche Produkte gilt das 14-tägige Widerrufsrecht nicht (rumänische
        Eilverordnung Nr. 34/2014, Art. 16), insbesondere nach dem Öffnen.
      </p>

      <h2>Widerrufsformular</h2>
      <p>
        Wenn Sie dennoch vom Vertrag zurücktreten möchten (zum Beispiel für Produkte, die Sie nicht aus der Minibar
        genommen haben), senden Sie uns eine eindeutige Erklärung per E-Mail an <Email />. Die Schaltfläche unten
        öffnet eine bereits mit dem Musterformular ausgefüllte E-Mail; ergänzen Sie Bestellnummer, Datum, Name und
        Anschrift. Wir bestätigen den Eingang per E-Mail.
      </p>
      <WithdrawalButton lang="de" label="Vertrag widerrufen" />

      <h2>Fehlende, beschädigte oder abgelaufene Produkte</h2>
      <p>
        War das Produkt nicht in der Minibar, beschädigt oder abgelaufen, haben Sie Anspruch auf Ersatz oder volle
        Erstattung des Preises. Kontaktieren Sie uns unter <Telefon /> oder <Email /> mit der Bestellnummer.
      </p>

      <h2>Erstattung</h2>
      <p>
        Das Geld wird über NETOPIA Payments auf die Karte zurückerstattet, mit der Sie bezahlt haben, spätestens 14
        Tage nach Genehmigung des Antrags. Wann der Betrag auf Ihrem Konto erscheint, hängt von Ihrer Bank ab.
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Contact
// ---------------------------------------------------------------------------------------------------------

const CONTACT_TEXT = {
  ro: { minibar: 'Minibarul', location: 'Locație', phone: 'Telefon', company: 'Datele firmei', name: 'Denumire', reg: 'Nr. Reg. Com.', office: 'Sediu social', consumer: 'Protecția consumatorilor', anpc: 'Autoritatea Națională pentru Protecția Consumatorilor', sal: 'Soluționarea alternativă a litigiilor' },
  en: { minibar: 'The minibar', location: 'Location', phone: 'Phone', company: 'Company details', name: 'Company name', reg: 'Trade Register no.', office: 'Registered office', consumer: 'Consumer protection', anpc: 'National Authority for Consumer Protection', sal: 'Alternative dispute resolution' },
  de: { minibar: 'Die Minibar', location: 'Standort', phone: 'Telefon', company: 'Unternehmensdaten', name: 'Firma', reg: 'Handelsregister-Nr.', office: 'Sitz', consumer: 'Verbraucherschutz', anpc: 'Nationale Verbraucherschutzbehörde', sal: 'Alternative Streitbeilegung' },
};

export function ContactPage() {
  const { lang, t } = useI18n();
  const c = CONTACT_TEXT[lang];
  return (
    <LegalLayout page="contact" title={t('legal.contact')}>
      <h2>{c.minibar}</h2>
      <dl>
        <dt>{c.location}</dt>
        <dd>
          {COMPANY.brand.value}, {COMPANY.hotelAddress.value}
        </dd>
        <dt>{c.phone}</dt>
        <dd>
          <Telefon /> · <Hours />
        </dd>
        <dt>Email</dt>
        <dd>
          <Email />
        </dd>
      </dl>

      <h2>{c.company}</h2>
      <dl>
        <dt>{c.name}</dt>
        <dd>
          <CompanyValue field={COMPANY.legalName} />
        </dd>
        <dt>CUI</dt>
        <dd>
          <CompanyValue field={COMPANY.cui} />
        </dd>
        <dt>{c.reg}</dt>
        <dd>
          <CompanyValue field={COMPANY.regCom} />
        </dd>
        <dt>{c.office}</dt>
        <dd>
          <CompanyValue field={COMPANY.registeredOffice} />
        </dd>
      </dl>

      <h2>{c.consumer}</h2>
      <p>
        {c.anpc}: <Ext href="https://anpc.ro">anpc.ro</Ext> · {c.sal}:{' '}
        <Ext href="https://anpc.ro/ce-este-sal/">anpc.ro/ce-este-sal</Ext>
      </p>
    </LegalLayout>
  );
}
