# Epic Boutique Sibiu — Minibar (NETOPIA)

**[Română](#română) · [English](#english)**

---

## Română

Minibar self-service pentru **Epic Boutique Sibiu**. Oaspetele scanează codul QR, alege produsele, plătește cu
cardul pe pagina **NETOPIA Payments** și ia produsele din minibar. Hotelul are o pagină de administrare (comenzi,
stoc, produse, raport de vânzări, export CSV).

Minibarul e o **aplicație separată, pe subdomeniul lui** (ex. `https://minibar.epicboutique.ro`). Nu atinge site-ul
principal și nici baza lui de date:

- **pagina** = fișiere statice (HTML, JS, CSS), urcate prin FTP în folderul subdomeniului de pe cPanel; fără PHP;
- **baza de date și funcțiile de server** = un proiect **Supabase** separat, doar al minibarului.

### Ce conține

| Cale | Ce este |
| --- | --- |
| `scripts/urca-ftp.mjs` | urcă `dist/` prin FTP criptat (FTPS) sau SFTP: `npm run urca` |
| `app/` | aplicația de pe subdomeniu: pune paginile pe adrese; `app/public/.htaccess` = setările pentru cPanel |
| `src/minibar/` | paginile, stilurile, traducerile, accesul la Supabase |
| `supabase/migrations/` | tabelele, regulile de acces (RLS), funcțiile de stoc și plată |
| `supabase/functions/` | funcțiile de server: pornirea plății, notificarea NETOPIA, starea comenzii |
| `supabase/minibar-produse-exemplu.sql` | cele 17 produse și prețuri din meniu |
| `dev/` | simulator Supabase + NETOPIA și teste |

Pagini: `/` (oaspete), `/plata` (întoarcerea de la NETOPIA), `/admin`, `/qr` (afișul de printat) și paginile legale
cerute de NETOPIA: `/termeni`, `/confidentialitate`, `/ridicare`, `/anulare-retur`, `/contact`.

**Limbi.** Paginile oaspetelui sunt în RO / EN / DE, cu selectorul ro·en·de ca pe epicboutique.ro. Limba se alege
din adresă (`?lang=en`, pentru linkul de pe site-ul principal), apoi din alegerea de data trecută, apoi din limba
telefonului. Textele sunt în `src/minibar/i18n.ts` (cele legale în `pages/legal/LegalPages.tsx`); numele produselor în
EN/DE sunt câmpuri opționale în admin. Adminul e în română. Pagina NETOPIA se deschide în română sau engleză.

### ✅ 1. De la cel care administrează cPanel-ul

- [ ] Subdomeniul (ex. `minibar.epicboutique.ro`), cu **SSL activ** (plata merge doar pe HTTPS).
- [ ] Un cont FTP/SFTP **doar pe folderul subdomeniului**, nu contul principal de cPanel.

### ✅ 2. Supabase (proiectul minibarului)

- [ ] Proiect nou pe [supabase.com](https://supabase.com), regiunea **Frankfurt (eu-central-1)**. Parola bazei de
      date se păstrează în managerul de parole.
- [ ] Legătura cu proiectul, din folderul repo-ului:
      ```bash
      npx supabase login
      npx supabase link --project-ref <ref>   # ref = din adresa proiectului, https://<ref>.supabase.co
      ```
- [ ] Baza de date: `npx supabase db push` (tabelele, regulile, expirarea automată a comenzilor neplătite).
- [ ] Funcțiile de server: `npx supabase functions deploy`.
- [ ] Secretele, **nu în cod** (cheile NETOPIA vin la pasul 4; până atunci se pot pune mai târziu):
      ```bash
      npx supabase secrets set MINIBAR_NETOPIA_ENV=sandbox MINIBAR_NETOPIA_API_KEY=<cheia> MINIBAR_NETOPIA_POS_SIGNATURE=<semnătura> MINIBAR_ALLOWED_ORIGINS=https://minibar.epicboutique.ro
      ```
- [ ] *Authentication → Sign In / Providers*: **oprește înscrierea de conturi noi** (doar adminul are cont).
      *Authentication → URL Configuration*: Site URL = `https://minibar.epicboutique.ro`.
- [ ] Contul de admin: *Authentication → Users → Add user* (email + parolă de minim 12 caractere), apoi în SQL Editor:
      ```sql
      insert into public.minibar_admins (user_id) select id from auth.users where email = '<email>';
      ```
- [ ] Produsele: în SQL Editor, conținutul `supabase/minibar-produse-exemplu.sql`, o dată; stocul real se pune din `/admin`.

Planul gratuit Supabase nu costă nimic, dar pune proiectul pe pauză după 7 zile fără nicio cerere și nu face backup
automat. Pentru plăți reale: planul Pro (fără pauză, backup zilnic) sau, pe gratuit, o cerere zilnică automată și
backup făcut de noi.

### ✅ 3. Pagina pe subdomeniu

- [ ] Copiază `.env.production.example` în `.env.production.local` și completează adresa și cheia *publishable* din
      Supabase (*Project Settings → API*). `VITE_MINIBAR_NETOPIA_SANDBOX=true` până la validarea NETOPIA.
- [ ] `npm install`, apoi `npm run build` → folderul `dist/`.
- [ ] Datele FTP în `.env.ftp.local` (model: `.env.ftp.example`; fișierul nu intră în git), apoi
      `npm run urca -- --test`: se conectează criptat și arată ce e în folder, fără să schimbe nimic.
- [ ] `npm run urca`: urcă conținutul lui `dist/` (inclusiv `.htaccess`) în folderul subdomeniului.
- [ ] Verifică `https://minibar.epicboutique.ro`, `/admin` și `/qr`.

La fiecare schimbare de cod: `npm run build`, apoi `npm run urca`.

### ✅ 4. NETOPIA

- [ ] Punctul de vânzare cu adresa `https://minibar.epicboutique.ro`.
- [ ] Cheile: cheia API (*Profil → Securitate*) și semnătura punctului de vânzare → secretele de la pasul 2.
- [ ] Test în sandbox: plată aprobată, refuzată, cu 3D Secure.
- [ ] Cererea de validare la NETOPIA (verifică pagina live: datele firmei, logo-urile, paginile legale, SSL).
- [ ] După validare: `MINIBAR_NETOPIA_ENV=live` cu cheia live, `VITE_MINIBAR_NETOPIA_SANDBOX=false` în
      `.env.production.local`, apoi build și urcare din nou.

Adresa de notificare (`https://<ref>.supabase.co/functions/v1/minibar-notificare-netopia`) se trimite la NETOPIA
odată cu fiecare plată; nu se configurează nicăieri. `MINIBAR_NETOPIA_PUBLIC_KEY` se pune doar dacă NETOPIA dă altă
cheie publică pentru notificări decât cea din `supabase/functions/_minibar/config.ts`.

### ✅ Înainte de lansare

- [ ] Datele reale ale firmei în `src/minibar/company.ts` (câmpurile marcate `mock`).
- [ ] Textele legale verificate de un jurist; apoi se scoate avertismentul „Text model” din
      `src/minibar/pages/legal/LegalLayout.tsx`.
- [ ] Documentul fiscal (bon sau factură electronică) stabilit cu contabilul — **nu e implementat**.
- [ ] Siglele oficiale (NETOPIA, Visa, Mastercard, pictograma ANPC) în locul plăcuțelor text din
      `src/minibar/components/LegalFooter.tsx`.
- [ ] Pe site-ul principal: un link spre minibar (`https://minibar.epicboutique.ro/?lang=ro`, cu limba aleasă acolo).
- [ ] Afișul QR printat din `/qr` și lipit pe minibar.

### ✅ TVA (când firma devine plătitoare de TVA)

- [ ] Verifică cota de TVA a fiecărui produs în `/admin` → *Stoc & produse* (propus: 11% apa, 21% restul; de confirmat cu contabilul).
- [ ] Din prima zi ca plătitor de TVA: `/admin` → *Raport* → *TVA* → bifează **Firmă plătitoare de TVA** → *Salvează*.
      Comenzile noi primesc TVA după cota fiecărui produs; prețurile rămân aceleași (cu TVA inclus); comenzile vechi nu se schimbă.

### ❓ De întrebat NETOPIA

- [ ] Dacă punctul de vânzare poate fi pe subdomeniu și ce dovadă vor pentru domeniu.
- [ ] Ce câmpuri de facturare sunt obligatorii (oaspetele dă doar emailul; restul se completează cu datele hotelului
      în `supabase/functions/_minibar/config.ts`; codul poștal de acolo e provizoriu).
- [ ] Dacă alcoolul e acceptat la o vânzare fără personal.
- [ ] Dacă cheia publică pentru notificări e aceeași în sandbox și live.

### Cum merge o plată

1. „Plătește” → `minibar-creare-plata`: prețurile se iau din baza de date, stocul se rezervă, comanda se creează
   `in_asteptare` și se cere plata la NETOPIA (fără date de card). Răspunsul e pagina de plată NETOPIA.
2. Oaspetele introduce cardul **pe pagina NETOPIA** (cu 3D Secure).
3. NETOPIA trimite rezultatul la `minibar-notificare-netopia`, semnat (JWT, RS512). Funcția verifică semnătura,
   punctul de vânzare, hash-ul conținutului și suma exactă în lei, apoi marchează comanda `platita` sau `esuata`.
4. Oaspetele revine pe `/plata`, care întreabă `minibar-stare-comanda` până vede rezultatul.

Comenzile neplătite în 10 minute expiră și își eliberează stocul. Limite: max. 10 bucăți dintr-un produs și max. 10
plăți în curs în același timp.

### Test local (fără conturi)

```bash
npm install
npm test            # funcțiile SQL (PGlite) și funcțiile de server cu un NETOPIA simulat
npm run check       # verificarea de tipuri
npm run simulator   # terminalul 1: Supabase + NETOPIA simulate, http://localhost:54321
npm run dev         # terminalul 2: http://localhost:5186
```

Adminul în simulator: `http://localhost:5186/admin`, `admin@minibar.test` / `simulare-admin`.
Comenzi, stoc și notificări: `http://localhost:54321/simulare/stare`.

**Cu Supabase-ul real (înainte de DNS):** `npm run dev:productie` → `http://localhost:5187`, cu variabilele din
`.env.production.local`; `http://localhost:5187` trebuie să fie în `MINIBAR_ALLOWED_ORIGINS` (de scos la lansare).

**Cu NETOPIA sandbox real, pe Supabase local:** `npx supabase start` (Supabase local pe porturile 552xx, cu meniul), cheile în
`supabase/functions/.env` (exclus din git), `npm run dev:supabase` → `http://localhost:5187`. NETOPIA trebuie să
ajungă la adresa de notificare, deci doar ea se expune printr-un tunel (ex. Tailscale Funnel), cu `MINIBAR_NOTIFY_URL`.

---

## English

A self-service minibar for **Epic Boutique Sibiu**. The guest scans the QR code, picks products, pays by card on the
**NETOPIA Payments** page and takes the products from the minibar. The hotel gets an admin page (orders, stock,
products, sales report, CSV export).

The minibar is a **separate app on its own subdomain** (e.g. `https://minibar.epicboutique.ro`). It touches neither
the main site nor its database:

- **the page** = static files (HTML, JS, CSS), uploaded by FTP to the subdomain folder on cPanel; no PHP;
- **database and server functions** = a separate **Supabase** project, used only by the minibar.

### What's inside

| Path | What it is |
| --- | --- |
| `app/` | the subdomain app: maps pages to addresses; `app/public/.htaccess` = cPanel settings |
| `src/minibar/` | pages, styles, translations, Supabase access |
| `supabase/migrations/` | tables, access rules (RLS), stock and payment functions |
| `supabase/functions/` | server functions: start payment, NETOPIA notification, order status |
| `supabase/minibar-produse-exemplu.sql` | the 17 products and prices from the menu |
| `dev/` | Supabase + NETOPIA simulator and tests |

Pages: `/` (guest), `/plata` (return from NETOPIA), `/admin`, `/qr` (printable poster) and the legal pages NETOPIA
requires: `/termeni`, `/confidentialitate`, `/ridicare`, `/anulare-retur`, `/contact`.

**Languages.** Guest pages are in RO / EN / DE with the ro·en·de switcher used on epicboutique.ro. The language comes
from the address (`?lang=en`, for the link on the main site), then the previous choice, then the phone's language.
Admin is in Romanian. NETOPIA's page opens in Romanian or English.

### ✅ 1. From the cPanel administrator

- [ ] The subdomain (e.g. `minibar.epicboutique.ro`) with **SSL on** (payments require HTTPS).
- [ ] An FTP/SFTP account **limited to the subdomain folder**, not the main cPanel account.

### ✅ 2. Supabase (the minibar's project)

- [ ] New project on [supabase.com](https://supabase.com), region **Frankfurt (eu-central-1)**.
- [ ] `npx supabase login`, `npx supabase link --project-ref <ref>`.
- [ ] `npx supabase db push`, then `npx supabase functions deploy`.
- [ ] Secrets (never in code):
      ```bash
      npx supabase secrets set MINIBAR_NETOPIA_ENV=sandbox MINIBAR_NETOPIA_API_KEY=<key> MINIBAR_NETOPIA_POS_SIGNATURE=<signature> MINIBAR_ALLOWED_ORIGINS=https://minibar.epicboutique.ro
      ```
- [ ] Authentication: turn off new sign-ups; Site URL = `https://minibar.epicboutique.ro`.
- [ ] Admin account: *Authentication → Users → Add user*, then
      `insert into public.minibar_admins (user_id) select id from auth.users where email = '<email>';`
- [ ] Products: run `supabase/minibar-produse-exemplu.sql` once in the SQL Editor.

The free plan costs nothing but pauses the project after 7 days without requests and has no automatic backups. For
real payments: Pro, or on free a daily automatic request plus our own backups.

### ✅ 3. The page on the subdomain

- [ ] Copy `.env.production.example` to `.env.production.local` and fill in the Supabase URL and publishable key.
- [ ] `npm install`, then `npm run build` → `dist/`.
- [ ] FTP details in `.env.ftp.local` (template: `.env.ftp.example`, not in git); `npm run urca -- --test` connects
      (encrypted) and lists the folder; `npm run urca` uploads `dist/`.
- [ ] Check `https://minibar.epicboutique.ro`, `/admin` and `/qr`.

### ✅ 4. NETOPIA

- [ ] Point of sale with the address `https://minibar.epicboutique.ro`; API key and POS signature → step 2 secrets.
- [ ] Sandbox test: approved, declined, 3D Secure.
- [ ] Validation request to NETOPIA.
- [ ] After validation: `MINIBAR_NETOPIA_ENV=live` with the live key, `VITE_MINIBAR_NETOPIA_SANDBOX=false`, rebuild and
      upload.

### ✅ Before launch

- [ ] Real company data in `src/minibar/company.ts` (fields marked `mock`).
- [ ] Legal texts reviewed by a lawyer; then remove the "Text model" notice.
- [ ] Fiscal receipt agreed with the accountant — **not implemented**.
- [ ] Official NETOPIA, Visa, Mastercard and ANPC logos.
- [ ] A link to the minibar on the main site; the QR poster from `/qr` on the minibar.

### Local test (no accounts needed)

```bash
npm install
npm test
npm run check
npm run simulator   # terminal 1: http://localhost:54321
npm run dev         # terminal 2: http://localhost:5186
```

Simulator admin: `http://localhost:5186/admin`, `admin@minibar.test` / `simulare-admin`.
