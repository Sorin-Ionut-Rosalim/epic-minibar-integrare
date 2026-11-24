import { COMPANY } from '../../company';
import CompanyValue from '../../components/CompanyValue';
import { telHref } from '../../components/LegalFooter';
import { PATHS } from '../../config';
import LegalLayout from './LegalLayout';

// Textele paginilor cerute de NETOPIA la validarea site-ului. Sunt texte MODEL, scrise pentru situația
// minibarului (plată online cu cardul, ridicare pe loc, fără personal). Un jurist le verifică înainte de lansare.

const Firma = () => (
  <>
    <CompanyValue field={COMPANY.legalName} />, CUI <CompanyValue field={COMPANY.cui} />, Nr. Reg. Com.{' '}
    <CompanyValue field={COMPANY.regCom} />, cu sediul social în <CompanyValue field={COMPANY.registeredOffice} />
  </>
);
const Telefon = () => (
  <a href={telHref(COMPANY.phone.value)}>{COMPANY.phone.value}</a>
);
const Email = () => <a href={`mailto:${COMPANY.email.value}`}>{COMPANY.email.value}</a>;

export function TermsPage() {
  return (
    <LegalLayout page="termeni" title="Termeni și condiții">
      <h2>1. Cine suntem</h2>
      <p>
        Minibarul self-service de pe holul {COMPANY.brand.value} ({COMPANY.hotelAddress.value}) este operat de{' '}
        <Firma />. Ne poți contacta la <Telefon /> sau <Email />.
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
      <p>
        Prețurile sunt afișate în lei (RON) și includ TVA. Prețul plătit este cel afișat în momentul comenzii.
      </p>

      <h2>5. Plata</h2>
      <p>
        Plata se face exclusiv online, cu cardul (Visa, Mastercard), prin procesatorul de plăți NETOPIA Payments.
        Datele cardului se introduc pe pagina securizată a procesatorului; noi nu vedem și nu păstrăm datele cardului.
        Tichetele de vacanță nu se pot folosi la minibar.
      </p>

      <h2>6. Documentul fiscal</h2>
      <p>
        Pentru fiecare comandă plătită se emite documentul fiscal prevăzut de lege.{' '}
        <span className="mb-mock-note">[mock: modul de emitere (bon, factură sau chitanță electronică) se stabilește cu
        contabilul]</span>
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

      <h2>9. Anulare, retur și rambursare</h2>
      <p>
        Vezi pagina <a href={PATHS.anulareRetur}>Anulare și retur</a>.
      </p>

      <h2>10. Date personale</h2>
      <p>
        Vezi <a href={PATHS.confidentialitate}>Politica de confidențialitate</a>.
      </p>

      <h2>11. Reclamații și litigii</h2>
      <p>
        Pentru orice problemă, contactează-ne la <Telefon /> sau <Email /> și îți răspundem cât mai repede. Ca
        consumator, te poți adresa și Autorității Naționale pentru Protecția Consumatorilor (
        <a href="https://anpc.ro" target="_blank" rel="noopener">anpc.ro</a>) sau poți apela la{' '}
        <a href="https://anpc.ro/ce-este-sal/" target="_blank" rel="noopener">soluționarea alternativă a litigiilor</a>.
        Se aplică legea română.
      </p>
    </LegalLayout>
  );
}

export function PrivacyPage() {
  return (
    <LegalLayout page="confidentialitate" title="Politica de confidențialitate">
      <h2>1. Operatorul datelor</h2>
      <p>
        Operatorul datelor tale este <Firma />. Pentru orice întrebare despre datele personale ne scrii la{' '}
        <a href={`mailto:${COMPANY.privacyEmail.value}`}>
          <CompanyValue field={COMPANY.privacyEmail} />
        </a>
        .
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
          furnizorul de găzduire a aplicației <span className="mb-mock-note">[mock: de completat la lansare]</span>;
        </li>
        <li>contabilului, pentru evidența fiscală;</li>
        <li>autorităților, doar când legea o cere.</li>
      </ul>

      <h2>5. Cât timp le păstrăm</h2>
      <p>
        Datele comenzilor se păstrează cât cere legislația financiar-contabilă. Emailul folosit doar pentru confirmare se
        păstrează <span className="mb-mock-note">[mock: perioadă de stabilit, de exemplu 12 luni]</span>.
      </p>

      <h2>6. Drepturile tale</h2>
      <p>
        Ai dreptul de acces, de rectificare, de ștergere, de restricționare, de portabilitate și de opoziție. Le exerciți
        scriindu-ne la adresa de mai sus. Dacă ești nemulțumit, poți depune o plângere la Autoritatea Națională de
        Supraveghere a Prelucrării Datelor cu Caracter Personal (
        <a href="https://www.dataprotection.ro" target="_blank" rel="noopener">dataprotection.ro</a>).
      </p>

      <h2>7. Stocare în browser</h2>
      <p>
        Pagina nu folosește cookie-uri de marketing sau de analiză. Folosește doar stocarea din browser necesară
        funcționării (de exemplu coșul).
      </p>
    </LegalLayout>
  );
}

export function PickupPage() {
  return (
    <LegalLayout page="ridicare" title="Ridicarea produselor">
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
        Nu lua alt produs în locul lui. Sună-ne la <Telefon /> (<CompanyValue field={COMPANY.supportHours} />) sau
        scrie-ne la <Email />, cu numărul comenzii. Îți înlocuim produsul sau îți returnăm banii pentru el.
      </p>
    </LegalLayout>
  );
}

export function CancellationPage() {
  return (
    <LegalLayout page="anulare-retur" title="Anulare și retur">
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
    </LegalLayout>
  );
}

export function ContactPage() {
  return (
    <LegalLayout page="contact" title="Contact">
      <h2>Minibarul</h2>
      <dl>
        <dt>Locație</dt>
        <dd>
          {COMPANY.brand.value}, {COMPANY.hotelAddress.value}
        </dd>
        <dt>Telefon</dt>
        <dd>
          <Telefon /> · <CompanyValue field={COMPANY.supportHours} />
        </dd>
        <dt>Email</dt>
        <dd>
          <Email />
        </dd>
      </dl>

      <h2>Datele firmei</h2>
      <dl>
        <dt>Denumire</dt>
        <dd>
          <CompanyValue field={COMPANY.legalName} />
        </dd>
        <dt>CUI</dt>
        <dd>
          <CompanyValue field={COMPANY.cui} />
        </dd>
        <dt>Nr. Reg. Com.</dt>
        <dd>
          <CompanyValue field={COMPANY.regCom} />
        </dd>
        <dt>Sediu social</dt>
        <dd>
          <CompanyValue field={COMPANY.registeredOffice} />
        </dd>
      </dl>

      <h2>Protecția consumatorilor</h2>
      <p>
        Autoritatea Națională pentru Protecția Consumatorilor:{' '}
        <a href="https://anpc.ro" target="_blank" rel="noopener">anpc.ro</a> · Soluționarea alternativă a litigiilor:{' '}
        <a href="https://anpc.ro/ce-este-sal/" target="_blank" rel="noopener">anpc.ro/ce-este-sal</a>
      </p>
    </LegalLayout>
  );
}
