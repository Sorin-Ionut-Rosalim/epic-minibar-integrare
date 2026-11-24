-- La fiecare 5 minute, comenzile neplătite la timp își eliberează stocul (expire_pending_orders), chiar dacă
-- nu mai vine niciun client. Folosește extensia pg_cron, disponibilă în orice proiect Supabase.
-- Unde pg_cron nu există (testele locale, PGlite), migrarea nu face nimic; acolo expirarea se face oricum
-- la fiecare plată nouă și la fiecare verificare de stare.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('minibar-expira-comenzi', '*/5 * * * *', 'select public.minibar_expire_pending_orders()');
  end if;
end;
$$;
