// Ce are deja un proiect Supabase și le lipsește unui Postgres gol: rolurile, schema auth și drepturile
// implicite (Supabase dă din oficiu drept de execuție pe funcții tuturor rolurilor; de aceea migrarea le retrage).
// Folosit de tests/sql.test.ts și de simulatorul local (dev/simulator.ts).
import type { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';

export const SUPABASE_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

// Pune într-un PGlite gol rolurile Supabase și toate migrările, în ordine; opțional și produsele exemplu.
export async function applyMigrations(db: PGlite, { exampleProducts = true } = {}): Promise<void> {
  await db.exec(SUPABASE_STUBS);
  for (const file of readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
  }
  if (exampleProducts) await db.exec(readFileSync('supabase/minibar-produse-exemplu.sql', 'utf8'));
}
