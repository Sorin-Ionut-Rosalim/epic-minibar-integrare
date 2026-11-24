// Punctul de intrare al funcției Supabase. Logica e în handler.ts (testată în tests/), aici doar se leagă
// de configurare și de baza de date.
import { loadConfig } from '../_minibar/config.ts';
import { createDb } from '../_minibar/db.ts';
import { handleCreatePayment } from './handler.ts';

const config = loadConfig((name) => Deno.env.get(name));
const db = createDb(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve((req) => handleCreatePayment(req, { config, db }));
