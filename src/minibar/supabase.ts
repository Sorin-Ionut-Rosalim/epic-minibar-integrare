// Clientul Supabase folosit de minibar.
//
// INTEGRARE: în site (Lovable), înlocuiește tot fișierul cu rândul de mai jos, ca minibarul să folosească
// clientul și sesiunea site-ului (altfel apar două clienți Supabase în aceeași pagină):
//
//   export { supabase } from '@/integrations/supabase/client';
//
// Până atunci (și în testul local) clientul se creează din aceleași variabile pe care le folosește Lovable.
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
);
