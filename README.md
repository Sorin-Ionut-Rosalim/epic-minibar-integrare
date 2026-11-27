# Epic Boutique Sibiu — Minibar (NETOPIA)

**[English](#english) · [Română](#română)**

---

## English

A self-service minibar page for **epicboutique.ro**. The guest scans a QR code, picks products, pays by card on
the **NETOPIA Payments** page and takes the products from the minibar. The hotel gets an admin page (orders,
stock, products, sales report, CSV export).

It is a **drop-in module** for the existing site (React + TanStack Router + Tailwind + Supabase, a Lovable
project). It touches nothing that already exists:

- UI with its **own CSS**, every class prefixed `mb-` (no Tailwind, no clash with the site theme);
- database tables and functions prefixed **`minibar_`**, server functions prefixed **`minibar-`**,
  secrets prefixed **`MINIBAR_`**;
- every page lives under **`/minibar`**.

### What's inside

| Path | What it is | Copy into the site |
| --- | --- | --- |
| `src/minibar/` | pages, styles, Supabase access | yes → `src/minibar/` |
| `integrare/routes/` | one TanStack route file per page | yes → `src/routes/` |
| `supabase/migrations/` | tables, access rules (RLS), stock and payment functions | yes |
| `supabase/functions/` | server functions: start payment, NETOPIA notification, order status | yes |
| `integrare/supabase-config.toml` | function settings for `supabase/config.toml` | yes (append) |
| `supabase/minibar-produse-exemplu.sql` | the 17 products and prices from the Epic Minibar menu (starting stock is a placeholder) | yes, run once |
| `dev/` | local Supabase + NETOPIA simulator, tests, test page | no |

**Languages.** Guest pages (minibar, payment return, legal pages) are in RO / EN / DE, with the same ro·en·de switcher as
the site header. The choice is shared with the site through `localStorage['epic-lang']`. Texts live in
`src/minibar/i18n.ts` (legal texts in `pages/legal/LegalPages.tsx`); product names in EN/DE are optional fields in
admin. The admin page stays in Romanian. NETOPIA's payment page opens in Romanian, or English for EN/DE guests.

Pages: `/minibar` (guest), `/minibar/plata` (return from NETOPIA), `/minibar/admin`, `/minibar/qr` (printable
poster), and the legal pages NETOPIA requires: `/minibar/termeni`, `/minibar/confidentialitate`,
`/minibar/ridicare`, `/minibar/anulare-retur`, `/minibar/contact`.

### ✅ Integration checklist

- [ ] **1. Files** — copy `src/minibar/` to `src/minibar/` and the files in `integrare/routes/` to `src/routes/`.
- [ ] **2. Supabase client** — replace the content of `src/minibar/supabase.ts` with one line, so the module
      uses the site's client:
      ```ts
      export { supabase } from '@/integrations/supabase/client';
      ```
- [ ] **3. Package** — `npm i qrcode.react` (`@supabase/supabase-js`, `lucide-react` and `react` are already in a
      Lovable project).
- [ ] **4. Database** — copy `supabase/migrations/*.sql` into the project and run `npx supabase db push`
      (or paste them, in order, into the SQL Editor). The second migration schedules the automatic expiry of
      unpaid orders (pg_cron).
- [ ] **5. Server functions** — copy `supabase/functions/minibar-*` and `supabase/functions/_minibar`, append
      `integrare/supabase-config.toml` to `supabase/config.toml`, then `npx supabase functions deploy`.
- [ ] **6. Admin account** — Supabase → *Authentication → Users → Add user* (email + password), then in the
      SQL Editor:
      ```sql
      insert into public.minibar_admins (user_id) select id from auth.users where email = '<email>';
      ```
      Only accounts listed in `minibar_admins` can see orders.
- [ ] **7. Products** — run `supabase/minibar-produse-exemplu.sql` once (the menu), then set the real stock in `/minibar/admin`.
- [ ] **8. Check** — open `/minibar`, `/minibar/admin` and `/minibar/qr` in the site.

### ✅ Turn on NETOPIA (once the account exists)

- [ ] **1. Keys** — from the NETOPIA admin panel: the API key (*Profile → Security*) and the point-of-sale
      signature (*Points of sale*).
- [ ] **2. Secrets** — in Supabase, **not in code**:
      ```bash
      npx supabase secrets set MINIBAR_NETOPIA_ENV=sandbox MINIBAR_NETOPIA_API_KEY=<key> MINIBAR_NETOPIA_POS_SIGNATURE=<signature> MINIBAR_ALLOWED_ORIGINS=https://epicboutique.ro
      ```
      `MINIBAR_ALLOWED_ORIGINS` = the site addresses the minibar is opened from, comma-separated (add the Lovable
      preview address for testing).
- [ ] **3. Sandbox test** — pay with the NETOPIA test cards: approved, declined, 3D Secure.
- [ ] **4. Live** — `MINIBAR_NETOPIA_ENV=live` with the live API key, and `VITE_MINIBAR_NETOPIA_SANDBOX=false` in
      the site's build variables (removes the "test environment" notice).

Nothing else to configure: the notification address (`…/functions/v1/minibar-notificare-netopia`) is sent to
NETOPIA with every payment. Set `MINIBAR_NETOPIA_PUBLIC_KEY` only if NETOPIA gives a notification public key
different from the one in `supabase/functions/_minibar/config.ts`.

### ✅ Before launch

- [ ] Real company data in `src/minibar/company.ts` (fields marked `mock`).
- [ ] Legal texts reviewed by a lawyer, then remove the "Text model" notice in
      `src/minibar/pages/legal/LegalLayout.tsx`.
- [ ] Fiscal receipt (cash register receipt or e-invoice) agreed with the accountant — **not implemented**.
- [ ] Official logos (NETOPIA, Visa, Mastercard, ANPC pictogram) instead of the text badges in
      `src/minibar/components/LegalFooter.tsx`.
- [ ] Security headers on the site's hosting: `Content-Security-Policy` (with `frame-ancestors 'none'`),
      `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- [ ] Supabase Auth: public sign-up off, unless the site needs it.
- [ ] Print the QR poster from `/minibar/qr` and stick it on the minibar.

### ✅ VAT (when the company becomes a VAT payer)

- [ ] Check each product's VAT rate in `/minibar/admin` → *Stoc & produse* (proposed: 11% water, 21% the rest; confirm with the accountant).
- [ ] On the first day as a VAT payer: `/minibar/admin` → *Raport* → *TVA* → tick **Firmă plătitoare de TVA** → *Salvează*.
      New orders then carry VAT at each product's rate; prices stay the same (VAT included); older orders are unchanged.
      The report shows the collected VAT and the CSV export has a VAT column.

### ❓ Ask NETOPIA

- [ ] Which billing fields are mandatory (the guest gives only an email; the rest is filled with the hotel's data
      in `supabase/functions/_minibar/config.ts`; the postal code there is a placeholder).
- [ ] Whether alcohol is accepted for an unattended sale.
- [ ] Whether the notification public key is the same in sandbox and live.
- [ ] Whether a notification is sent when the guest abandons the payment (otherwise the order expires after 10
      minutes).

### How a payment works

1. "Plătește" → `minibar-creare-plata`: prices come from the database, stock is reserved, an order is created as
   `in_asteptare` and a payment is requested from NETOPIA (no card data). The answer is the NETOPIA payment page.
2. The guest enters the card **on the NETOPIA page** (3D Secure included).
3. NETOPIA posts the result to `minibar-notificare-netopia`, signed (JWT, RS512). The function checks the
   signature, the point of sale, the payload hash and the exact amount in RON, then marks the order
   `platita` or `esuata`.
4. The guest returns to `/minibar/plata`, which polls `minibar-stare-comanda` until it sees the result.

Unpaid orders expire after 10 minutes and release their stock. Limits: max. 10 units per product, max. 10
payments in progress at the same time.

### Local test (no accounts needed)

```bash
npm install
npm test            # 34 tests: SQL functions (PGlite) and server functions with a simulated NETOPIA
npm run check       # type check
npm run simulator   # terminal 1: simulated Supabase + NETOPIA, http://localhost:54321
npm run dev         # terminal 2: http://localhost:5186/minibar
```

Admin in the simulator: `http://localhost:5186/minibar/admin`, `admin@minibar.test` / `simulare-admin`.
Orders, stock and notifications: `http://localhost:54321/simulare/stare`.

**With real NETOPIA sandbox:** `npx supabase start` (local Supabase on ports 552xx, menu included), keys in
`supabase/functions/.env` (git-ignored), `npm run dev:supabase` → `http://localhost:5187/minibar`. NETOPIA must reach the
notification URL, so expose only that path through a tunnel (e.g. Tailscale Funnel) and set `MINIBAR_NOTIFY_URL`.

---

## Română

Pagină de minibar self-service pentru **epicboutique.ro**. Oaspetele scanează un cod QR, alege produsele,
plătește cu cardul pe pagina **NETOPIA Payments** și ia produsele din minibar. Hotelul are o pagină de
administrare (comenzi, stoc, produse, raport de vânzări, export CSV).

Este un **modul care se adaugă** în site-ul existent (React + TanStack Router + Tailwind + Supabase, proiect
Lovable). Nu atinge nimic din ce există:

- interfață cu **CSS propriu**, toate clasele cu prefixul `mb-` (fără Tailwind, nu se amestecă cu tema site-ului);
- tabelele și funcțiile din baza de date au prefixul **`minibar_`**, funcțiile de server **`minibar-`**,
  secretele **`MINIBAR_`**;
- toate paginile stau sub **`/minibar`**.

### Ce conține

| Cale | Ce este | Se copiază în site |
| --- | --- | --- |
| `src/minibar/` | paginile, stilurile, accesul la Supabase | da → `src/minibar/` |
| `integrare/routes/` | câte un fișier de rută TanStack pe pagină | da → `src/routes/` |
| `supabase/migrations/` | tabelele, regulile de acces (RLS), funcțiile de stoc și plată | da |
| `supabase/functions/` | funcțiile de server: pornirea plății, notificarea NETOPIA, starea comenzii | da |
| `integrare/supabase-config.toml` | setările funcțiilor, pentru `supabase/config.toml` | da (se adaugă la final) |
| `supabase/minibar-produse-exemplu.sql` | cele 17 produse și prețuri din meniul Epic Minibar (stocul de pornire e provizoriu) | da, se rulează o dată |
| `dev/` | simulator Supabase + NETOPIA, teste, pagină de test | nu |

**Limbi.** Paginile oaspetelui (minibar, întoarcerea de la plată, paginile legale) sunt în RO / EN / DE, cu același
selector ro·en·de ca în antetul site-ului. Alegerea e comună cu site-ul, prin `localStorage['epic-lang']`. Textele sunt în
`src/minibar/i18n.ts` (cele legale în `pages/legal/LegalPages.tsx`); numele produselor în EN/DE sunt câmpuri opționale
în admin. Pagina de admin rămâne în română. Pagina de plată NETOPIA se deschide în română, sau în engleză pentru EN/DE.

Pagini: `/minibar` (oaspete), `/minibar/plata` (întoarcerea de la NETOPIA), `/minibar/admin`, `/minibar/qr`
(afișul de printat) și paginile legale cerute de NETOPIA: `/minibar/termeni`, `/minibar/confidentialitate`,
`/minibar/ridicare`, `/minibar/anulare-retur`, `/minibar/contact`.

### ✅ Pași de integrare

- [ ] **1. Fișierele** — copiază `src/minibar/` în `src/minibar/` și fișierele din `integrare/routes/` în
      `src/routes/`.
- [ ] **2. Clientul Supabase** — înlocuiește conținutul `src/minibar/supabase.ts` cu un singur rând, ca modulul să
      folosească clientul site-ului:
      ```ts
      export { supabase } from '@/integrations/supabase/client';
      ```
- [ ] **3. Pachetul** — `npm i qrcode.react` (`@supabase/supabase-js`, `lucide-react` și `react` există deja într-un
      proiect Lovable).
- [ ] **4. Baza de date** — copiază `supabase/migrations/*.sql` în proiect și rulează `npx supabase db push`
      (sau lipește-le, în ordine, în SQL Editor). A doua migrare programează expirarea automată a comenzilor
      neplătite (pg_cron).
- [ ] **5. Funcțiile de server** — copiază `supabase/functions/minibar-*` și `supabase/functions/_minibar`,
      adaugă `integrare/supabase-config.toml` la `supabase/config.toml`, apoi `npx supabase functions deploy`.
- [ ] **6. Contul de admin** — în Supabase: *Authentication → Users → Add user* (email + parolă), apoi în SQL Editor:
      ```sql
      insert into public.minibar_admins (user_id) select id from auth.users where email = '<email>';
      ```
      Doar conturile din `minibar_admins` văd comenzile.
- [ ] **7. Produsele** — rulează o dată `supabase/minibar-produse-exemplu.sql` (meniul), apoi pune stocul real din `/minibar/admin`.
- [ ] **8. Verificare** — deschide în site `/minibar`, `/minibar/admin` și `/minibar/qr`.

### ✅ Pornirea NETOPIA (când există contul)

- [ ] **1. Cheile** — din panoul NETOPIA: cheia API (*Profil → Securitate*) și semnătura punctului de vânzare
      (*Puncte de vânzare*).
- [ ] **2. Secretele** — în Supabase, **nu în cod**:
      ```bash
      npx supabase secrets set MINIBAR_NETOPIA_ENV=sandbox MINIBAR_NETOPIA_API_KEY=<cheia> MINIBAR_NETOPIA_POS_SIGNATURE=<semnătura> MINIBAR_ALLOWED_ORIGINS=https://epicboutique.ro
      ```
      `MINIBAR_ALLOWED_ORIGINS` = adresele site-ului de pe care se deschide minibarul, separate prin virgulă (pentru
      test, și adresa de preview Lovable).
- [ ] **3. Test în sandbox** — plăți cu cardurile de test NETOPIA: aprobată, refuzată, cu 3D Secure.
- [ ] **4. Live** — `MINIBAR_NETOPIA_ENV=live` cu cheia API live și `VITE_MINIBAR_NETOPIA_SANDBOX=false` în
      variabilele de build ale site-ului (scoate avertismentul „mediu de test”).

Nimic altceva de configurat: adresa de notificare (`…/functions/v1/minibar-notificare-netopia`) se trimite la
NETOPIA odată cu fiecare plată. `MINIBAR_NETOPIA_PUBLIC_KEY` se pune doar dacă NETOPIA dă altă cheie publică pentru
notificări decât cea din `supabase/functions/_minibar/config.ts`.

### ✅ Înainte de lansare

- [ ] Datele reale ale firmei în `src/minibar/company.ts` (câmpurile marcate `mock`).
- [ ] Textele legale verificate de un jurist; apoi se scoate avertismentul „Text model” din
      `src/minibar/pages/legal/LegalLayout.tsx`.
- [ ] Documentul fiscal (bon sau factură electronică) stabilit cu contabilul — **nu e implementat**.
- [ ] Siglele oficiale (NETOPIA, Visa, Mastercard, pictograma ANPC) în locul plăcuțelor text din
      `src/minibar/components/LegalFooter.tsx`.
- [ ] Antete de securitate pe găzduirea site-ului: `Content-Security-Policy` (cu `frame-ancestors 'none'`),
      `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- [ ] Supabase Auth: înscrierea publică oprită, dacă site-ul nu are nevoie de ea.
- [ ] Afișul QR printat din `/minibar/qr` și lipit pe minibar.

### ✅ TVA (când firma devine plătitoare de TVA)

- [ ] Verifică cota de TVA a fiecărui produs în `/minibar/admin` → *Stoc & produse* (propus: 11% apa, 21% restul; de confirmat cu contabilul).
- [ ] Din prima zi ca plătitor de TVA: `/minibar/admin` → *Raport* → *TVA* → bifează **Firmă plătitoare de TVA** → *Salvează*.
      Comenzile noi primesc TVA după cota fiecărui produs; prețurile rămân aceleași (cu TVA inclus); comenzile vechi nu se schimbă.
      Raportul arată TVA-ul colectat, iar exportul CSV are coloană de TVA.

### ❓ De întrebat NETOPIA

- [ ] Ce câmpuri de facturare sunt obligatorii (oaspetele dă doar emailul; restul se completează cu datele hotelului
      în `supabase/functions/_minibar/config.ts`; codul poștal de acolo e provizoriu).
- [ ] Dacă alcoolul e acceptat la o vânzare fără personal.
- [ ] Dacă cheia publică pentru notificări e aceeași în sandbox și live.
- [ ] Dacă trimit notificare când oaspetele renunță la plată (altfel comanda expiră după 10 minute).

### Cum merge o plată

1. „Plătește” → `minibar-creare-plata`: prețurile se iau din baza de date, stocul se rezervă, comanda se creează
   `in_asteptare` și se cere plata la NETOPIA (fără date de card). Răspunsul e pagina de plată NETOPIA.
2. Oaspetele introduce cardul **pe pagina NETOPIA** (cu 3D Secure).
3. NETOPIA trimite rezultatul la `minibar-notificare-netopia`, semnat (JWT, RS512). Funcția verifică semnătura,
   punctul de vânzare, hash-ul conținutului și suma exactă în lei, apoi marchează comanda `platita` sau `esuata`.
4. Oaspetele revine pe `/minibar/plata`, care întreabă `minibar-stare-comanda` până vede rezultatul.

Comenzile neplătite în 10 minute expiră și își eliberează stocul. Limite: max. 10 bucăți dintr-un produs și max. 10
plăți în curs în același timp.

### Test local (fără conturi)

```bash
npm install
npm test            # 34 de teste: funcțiile SQL (PGlite) și funcțiile de server cu un NETOPIA simulat
npm run check       # verificarea de tipuri
npm run simulator   # terminalul 1: Supabase + NETOPIA simulate, http://localhost:54321
npm run dev         # terminalul 2: http://localhost:5186/minibar
```

Adminul în simulator: `http://localhost:5186/minibar/admin`, `admin@minibar.test` / `simulare-admin`.
Comenzi, stoc și notificări: `http://localhost:54321/simulare/stare`.

**Cu NETOPIA sandbox real:** `npx supabase start` (Supabase local pe porturile 552xx, cu meniul), cheile în
`supabase/functions/.env` (exclus din git), `npm run dev:supabase` → `http://localhost:5187/minibar`. NETOPIA trebuie să
ajungă la adresa de notificare, deci doar ea se expune printr-un tunel (ex. Tailscale Funnel), cu `MINIBAR_NOTIFY_URL`.
