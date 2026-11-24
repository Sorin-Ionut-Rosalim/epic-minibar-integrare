// Doar pentru verificarea de tipuri pe PC (tsconfig.server.json): funcțiile rulează pe Deno, la Supabase.
declare namespace Deno {
  const env: { get(name: string): string | undefined };
  function serve(handler: (req: Request) => Response | Promise<Response>): unknown;
}

declare module 'npm:@supabase/supabase-js@2' {
  export * from '@supabase/supabase-js';
}
