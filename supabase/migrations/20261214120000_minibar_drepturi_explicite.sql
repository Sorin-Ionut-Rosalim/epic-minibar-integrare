-- Drepturile pe tabele, scrise explicit. Proiectele Supabase noi pot fi create fără „Grant API access to new
-- tables automatically”; atunci tabelele nu primesc niciun drept și pagina nu poate citi nici produsele.
-- Ce rând vede fiecare decid tot regulile RLS din prima migrare; aici e doar „ușa” spre tabel.

-- Oaspetele (anon) și adminul autentificat: produsele.
grant select on public.minibar_products to anon, authenticated;
grant insert, update, delete on public.minibar_products to authenticated;

-- Doar adminul autentificat (RLS: minibar_is_admin()).
grant select on public.minibar_orders to authenticated;
grant select, update on public.minibar_settings to authenticated;
grant select on public.minibar_payment_notifications to authenticated;
grant select on public.minibar_admins to authenticated;

-- Funcțiile de server (cheia service_role): comenzile și jurnalul notificărilor NETOPIA.
grant select, insert, update, delete on
  public.minibar_products,
  public.minibar_orders,
  public.minibar_settings,
  public.minibar_payment_notifications,
  public.minibar_admins
to service_role;
grant usage, select on all sequences in schema public to service_role;
