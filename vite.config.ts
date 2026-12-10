import { defineConfig, loadEnv, type UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Aplicația de pe subdomeniu stă în app/ (paginile sunt în src/minibar).
// - npm run dev   → test local cu simulatorul (variabilele din .env.development)
// - npm run build → dist/, de urcat prin FTP (variabilele din .env.production.local, vezi .env.production.example)
const root = fileURLToPath(new URL('.', import.meta.url));

const config: UserConfig = {
  root: 'app',
  envDir: root, // fișierele .env stau în rădăcina repo-ului, nu în app/
  plugins: [react()],
  build: { outDir: `${root}dist`, emptyOutDir: true },
  // allowedHosts: aplicația de test se poate deschide și de pe telefon, prin Tailscale Serve (*.ts.net, doar în
  // rețeaua Tailscale). Vite refuză altfel orice adresă în afară de localhost.
  server: { port: 5186, strictPort: true, allowedHosts: ['.ts.net'] },
};

export default defineConfig(({ command, mode }) => {
  // Un build fără adresa Supabase ar da o pagină care nu merge; mai bine se oprește aici.
  if (command === 'build') {
    const env = loadEnv(mode, root, 'VITE_');
    if (!env.VITE_SUPABASE_URL?.startsWith('https://') || !env.VITE_SUPABASE_PUBLISHABLE_KEY) {
      throw new Error(
        'Lipsește .env.production.local (VITE_SUPABASE_URL cu https://, VITE_SUPABASE_PUBLISHABLE_KEY). Vezi .env.production.example.',
      );
    }
  }
  return config;
});
