// Clientul Supabase al minibarului (proiectul Supabase separat, doar al minibarului).
// Adresa și cheia publică vin din .env.production.local la build (local: .env.development, simulatorul).
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
);
