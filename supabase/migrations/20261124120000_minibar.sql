-- Minibarul: produse, comenzi, setări, jurnalul notificărilor de plată și funcțiile de stoc.
-- Toate obiectele au prefixul minibar_, ca să nu se ciocnească cu tabelele site-ului.
--
-- Fluxul unei plăți:
--   1. minibar_create_pending_order  — rezervă stocul, creează comanda „in_asteptare” (expiră în 10 minute)
--   2. clientul plătește pe pagina NETOPIA
--   3. minibar_mark_order_paid / _failed / _reversed — la notificarea NETOPIA (funcția minibar-notificare-netopia)
--   4. minibar_expire_pending_orders — comenzile neplătite la timp își eliberează stocul
--
-- Stocul din minibar_products.stock este cel DISPONIBIL: scade la rezervare, crește la loc dacă plata nu reușește.
-- Funcțiile de plată le apelează doar serverul (Edge Functions, cu cheia service_role), niciodată browserul.

-- ---------------------------------------------------------------------------------------------------------
-- Tabele
-- ---------------------------------------------------------------------------------------------------------

create table public.minibar_products (
  id text primary key default gen_random_uuid()::text,
  name text not null check (length(trim(name)) > 0),
  description text not null default '',
  category text not null check (category in ('soft-drinks', 'bere', 'vin', 'spirtoase')),
  price_bani integer not null check (price_bani > 0), -- prețul final, cu TVA inclus
  -- Cota de TVA a produsului (21 standard, 11 redus). Se aplică doar când firma e plătitoare de TVA (settings).
  vat_percent numeric(5, 2) not null default 21 check (vat_percent >= 0 and vat_percent < 100),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  active boolean not null default true,
  image_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create sequence public.minibar_order_number_seq;

create table public.minibar_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default 'EB-' || lpad(nextval('public.minibar_order_number_seq')::text, 5, '0'),
  created_at timestamptz not null default now(),
  status text not null default 'in_asteptare'
    check (status in ('in_asteptare', 'platita', 'esuata', 'expirata', 'anulata')),
  -- Liniile cu numele, prețul (cu TVA) și cota de TVA din momentul comenzii:
  -- [{productId, name, unitPriceBani, quantity, vatPercent}]
  lines jsonb not null,
  total_bani integer not null check (total_bani > 0),
  room text,
  email text,
  payment_provider text not null default 'netopia',
  provider_order_id text unique, -- orderID trimis la NETOPIA (numărul comenzii + un sufix aleator)
  payment_id text,               -- ntpID primit de la NETOPIA
  status_message text,
  expires_at timestamptz not null default now() + interval '10 minutes',
  paid_at timestamptz,
  -- Cheia cu care clientul (și doar el) poate vedea starea comenzii după ce revine de la NETOPIA.
  access_token uuid not null default gen_random_uuid()
);

create index minibar_orders_pending_idx on public.minibar_orders (expires_at) where status = 'in_asteptare';

create table public.minibar_settings (
  id integer primary key default 1 check (id = 1),
  fee_percent numeric(5, 2) not null default 1.19 check (fee_percent >= 0 and fee_percent <= 100),
  fee_fixed_bani integer not null default 30 check (fee_fixed_bani >= 0),
  -- Firma e plătitoare de TVA? Comenzile noi primesc cota fiecărui produs; altfel 0%. Prețurile nu se schimbă.
  vat_payer boolean not null default false
);
insert into public.minibar_settings default values;

-- Fiecare notificare primită de la NETOPIA, validă sau nu. Pentru depanare și pentru contabil.
create table public.minibar_payment_notifications (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  provider_order_id text,
  provider_status integer,
  verified boolean not null,
  result text not null,
  payload jsonb
);

-- Utilizatorii care au acces la admin. Se adaugă de mână (README); un cont Supabase obișnuit nu e admin.
create table public.minibar_admins (
  user_id uuid primary key
);

-- ---------------------------------------------------------------------------------------------------------
-- Cine e admin
-- ---------------------------------------------------------------------------------------------------------

create function public.minibar_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.minibar_admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------------------------------------
-- Stoc și comenzi
-- ---------------------------------------------------------------------------------------------------------

-- Pune la loc pe stoc cantitățile din liniile unei comenzi.
create function public.minibar_release_stock(p_lines jsonb) returns void
language sql security definer set search_path = public as $$
  update public.minibar_products p
     set stock = p.stock + (l ->> 'quantity')::integer
    from jsonb_array_elements(p_lines) as l
   where p.id = l ->> 'productId';
$$;

-- Comenzile neplătite la timp devin „expirata” și își eliberează stocul.
create function public.minibar_expire_pending_orders() returns integer
language plpgsql security definer set search_path = public as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select id, lines from public.minibar_orders
     where status = 'in_asteptare' and expires_at < now()
       for update skip locked
  loop
    update public.minibar_orders
       set status = 'expirata', status_message = 'Plata nu a fost finalizată la timp.'
     where id = r.id;
    perform public.minibar_release_stock(r.lines);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Rezervă stocul și creează comanda „in_asteptare”.
-- p_items: [{"productId": "p1", "quantity": 2}, ...]. Prețurile și numele se iau din baza de date,
-- nu din ce trimite telefonul.
-- Erori (în mesaj, ca serverul să le traducă pentru client):
--   COS_GOL, CANTITATE_INVALIDA, PRODUS_INDISPONIBIL:<nume>, STOC_INSUFICIENT:<nume>:<disponibil>,
--   PREA_MULTE_PLATI_IN_CURS
-- Limitele (max. 10 bucăți dintr-un produs, max. 10 plăți neterminate în același timp) împiedică pe cineva
-- să blocheze tot stocul cu comenzi pe care nu le plătește. Pentru 6 camere ajung din plin.
create function public.minibar_create_pending_order(p_items jsonb, p_room text, p_email text)
returns public.minibar_orders
language plpgsql security definer set search_path = public as $$
declare
  r record;
  p public.minibar_products%rowtype;
  v_lines jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_order public.minibar_orders;
  v_vat_payer boolean;
begin
  perform public.minibar_expire_pending_orders();
  select vat_payer into v_vat_payer from public.minibar_settings where id = 1;

  if (select count(*) from public.minibar_orders where status = 'in_asteptare') >= 10 then
    raise exception 'PREA_MULTE_PLATI_IN_CURS';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'COS_GOL';
  end if;

  -- Ordonat după id, ca două comenzi simultane să blocheze produsele în aceeași ordine.
  for r in
    select i."productId" as product_id, sum(i.quantity)::integer as qty
      from jsonb_to_recordset(p_items) as i("productId" text, quantity integer)
     group by i."productId"
     order by i."productId"
  loop
    if r.product_id is null or r.qty is null or r.qty <= 0 or r.qty > 10 then
      raise exception 'CANTITATE_INVALIDA';
    end if;

    select * into p from public.minibar_products where id = r.product_id for update;
    if not found or not p.active then
      raise exception 'PRODUS_INDISPONIBIL:%', coalesce(p.name, r.product_id);
    end if;
    if p.stock < r.qty then
      raise exception 'STOC_INSUFICIENT:%:%', p.name, p.stock;
    end if;

    update public.minibar_products set stock = stock - r.qty where id = p.id;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'productId', p.id, 'name', p.name, 'unitPriceBani', p.price_bani, 'quantity', r.qty,
      -- cota din momentul comenzii; 0 cât timp firma nu e plătitoare de TVA
      'vatPercent', case when coalesce(v_vat_payer, false) then p.vat_percent else 0 end));
    v_total := v_total + p.price_bani * r.qty;
  end loop;

  insert into public.minibar_orders (lines, total_bani, room, email)
  values (v_lines, v_total, nullif(trim(p_room), ''), nullif(trim(p_email), ''))
  returning * into v_order;

  update public.minibar_orders
     set provider_order_id = v_order.number || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)
   where id = v_order.id
  returning * into v_order;

  return v_order;
end;
$$;

-- Plata confirmată. Se poate apela de mai multe ori (NETOPIA retrimite notificări): a doua oară nu schimbă nimic.
-- p_amount_bani = suma confirmată de NETOPIA; dacă nu e exact totalul comenzii, comanda nu se marchează plătită.
create function public.minibar_mark_order_paid(p_provider_order_id text, p_payment_id text, p_amount_bani integer)
returns public.minibar_orders
language plpgsql security definer set search_path = public as $$
declare
  o public.minibar_orders;
  v_message text := null;
begin
  select * into o from public.minibar_orders where provider_order_id = p_provider_order_id for update;
  if not found then
    raise exception 'COMANDA_NEGASITA';
  end if;
  if p_amount_bani is distinct from o.total_bani then
    raise exception 'SUMA_DIFERITA:%:%', p_amount_bani, o.total_bani;
  end if;

  -- Deja plătită, sau anulată de admin după plată: nu se schimbă înapoi.
  if o.status in ('platita', 'anulata') then
    return o;
  end if;

  -- Rezervarea expirase sau eșuase, deci stocul fusese eliberat. Banii au intrat, așa că îl luăm din nou;
  -- dacă între timp nu mai e destul, stocul ajunge la zero și adminul vede mesajul.
  if o.status in ('expirata', 'esuata') then
    update public.minibar_products p
       set stock = greatest(p.stock - (l ->> 'quantity')::integer, 0)
      from jsonb_array_elements(o.lines) as l
     where p.id = l ->> 'productId';
    v_message := 'Plătită după ce rezervarea expirase; verifică stocul din minibar.';
  end if;

  update public.minibar_orders
     set status = 'platita', paid_at = now(), payment_id = coalesce(p_payment_id, payment_id), status_message = v_message
   where id = o.id
  returning * into o;
  return o;
end;
$$;

-- Plata refuzată sau abandonată: comanda în așteptare devine „esuata” și stocul se eliberează.
-- O comandă deja plătită nu se atinge.
create function public.minibar_mark_order_failed(p_provider_order_id text, p_message text)
returns public.minibar_orders
language plpgsql security definer set search_path = public as $$
declare
  o public.minibar_orders;
begin
  select * into o from public.minibar_orders where provider_order_id = p_provider_order_id for update;
  if not found then
    raise exception 'COMANDA_NEGASITA';
  end if;
  if o.status <> 'in_asteptare' then
    return o;
  end if;

  update public.minibar_orders set status = 'esuata', status_message = p_message where id = o.id returning * into o;
  perform public.minibar_release_stock(o.lines);
  return o;
end;
$$;

-- Plată anulată sau rambursată la NETOPIA după ce fusese confirmată (refund, chargeback).
-- Comanda devine „anulata”; stocul NU se pune la loc, pentru că produsele au fost probabil luate.
create function public.minibar_mark_order_reversed(p_provider_order_id text, p_message text)
returns public.minibar_orders
language plpgsql security definer set search_path = public as $$
declare
  o public.minibar_orders;
begin
  select * into o from public.minibar_orders where provider_order_id = p_provider_order_id for update;
  if not found then
    raise exception 'COMANDA_NEGASITA';
  end if;
  if o.status = 'in_asteptare' then
    return public.minibar_mark_order_failed(p_provider_order_id, p_message);
  end if;
  if o.status <> 'platita' then
    return o;
  end if;

  update public.minibar_orders set status = 'anulata', status_message = p_message where id = o.id returning * into o;
  return o;
end;
$$;

-- Anulare din admin: comanda plătită devine „anulata” și produsele se întorc pe stoc.
-- Banii se returnează separat, din panoul NETOPIA.
create function public.minibar_cancel_order(p_order_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  o public.minibar_orders;
begin
  if not public.minibar_is_admin() then
    raise exception 'DOAR_ADMIN';
  end if;
  select * into o from public.minibar_orders where id = p_order_id for update;
  if not found or o.status <> 'platita' then
    return;
  end if;
  update public.minibar_orders
     set status = 'anulata', status_message = 'Anulată din admin; rambursarea se face din panoul NETOPIA.'
   where id = o.id;
  perform public.minibar_release_stock(o.lines);
end;
$$;

-- ---------------------------------------------------------------------------------------------------------
-- Drepturi
-- ---------------------------------------------------------------------------------------------------------

-- Funcțiile de plată: doar serverul. Supabase le-ar face altfel apelabile de oricine prin API.
revoke execute on function
  public.minibar_release_stock(jsonb),
  public.minibar_expire_pending_orders(),
  public.minibar_create_pending_order(jsonb, text, text),
  public.minibar_mark_order_paid(text, text, integer),
  public.minibar_mark_order_failed(text, text),
  public.minibar_mark_order_reversed(text, text),
  public.minibar_cancel_order(uuid),
  public.minibar_is_admin()
from public, anon, authenticated;

grant execute on function
  public.minibar_release_stock(jsonb),
  public.minibar_expire_pending_orders(),
  public.minibar_create_pending_order(jsonb, text, text),
  public.minibar_mark_order_paid(text, text, integer),
  public.minibar_mark_order_failed(text, text),
  public.minibar_mark_order_reversed(text, text)
to service_role;

-- minibar_is_admin() o folosesc regulile de pe produse și pentru vizitatori; pentru ei întoarce mereu false.
grant execute on function public.minibar_is_admin() to anon, authenticated;
grant execute on function public.minibar_cancel_order(uuid) to authenticated;

-- Reguli pe rânduri (RLS). Fără o regulă care să permită, accesul e refuzat.
alter table public.minibar_products enable row level security;
alter table public.minibar_orders enable row level security;
alter table public.minibar_settings enable row level security;
alter table public.minibar_payment_notifications enable row level security;
alter table public.minibar_admins enable row level security;

create policy "oricine vede produsele active" on public.minibar_products
  for select to anon, authenticated using (active or public.minibar_is_admin());
create policy "adminul modifică produsele" on public.minibar_products
  for all to authenticated using (public.minibar_is_admin()) with check (public.minibar_is_admin());

create policy "adminul vede comenzile" on public.minibar_orders
  for select to authenticated using (public.minibar_is_admin());

create policy "adminul vede setările" on public.minibar_settings
  for select to authenticated using (public.minibar_is_admin());
create policy "adminul modifică setările" on public.minibar_settings
  for update to authenticated using (public.minibar_is_admin()) with check (public.minibar_is_admin());

create policy "adminul vede notificările" on public.minibar_payment_notifications
  for select to authenticated using (public.minibar_is_admin());

create policy "adminul se vede pe sine" on public.minibar_admins
  for select to authenticated using (user_id = auth.uid());
