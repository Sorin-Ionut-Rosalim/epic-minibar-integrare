import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Doar pentru testul local (npm run dev): harness-ul din dev/app, legat de simulatorul din dev/simulator.ts.
// În site, modulul src/minibar folosește configurarea Vite a site-ului.
export default defineConfig({
  root: 'dev/app',
  envDir: fileURLToPath(new URL('.', import.meta.url)), // .env.development din rădăcina repo-ului
  plugins: [react()],
  // allowedHosts: aplicația de test se poate deschide și de pe telefon, prin Tailscale Serve (*.ts.net, doar în
  // rețeaua Tailscale). Vite refuză altfel orice adresă în afară de localhost.
  server: { port: 5186, strictPort: true, allowedHosts: ['.ts.net'] },
});
