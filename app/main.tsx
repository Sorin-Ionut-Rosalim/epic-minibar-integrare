// Aplicația de pe subdomeniu (ex. https://minibar.epicboutique.ro): pune câte o pagină a minibarului pe fiecare
// adresă. `npm run build` o compilează în dist/, care se urcă prin FTP în folderul subdomeniului.
// Fonturile sunt incluse în aplicație, ca pagina să nu facă cereri spre alte domenii.
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/500.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import './app.css';
import { lazy, StrictMode, Suspense, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import {
  CancellationPage,
  ContactPage,
  MinibarPage,
  PATHS,
  PaymentReturnPage,
  PickupPage,
  PrivacyPage,
  TermsPage,
} from '../src/minibar';

// Adminul și afișul QR se încarcă doar când sunt deschise: oaspetele de pe telefon nu le descarcă.
const AdminPage = lazy(() => import('../src/minibar/pages/admin/AdminPage'));
const QrPage = lazy(() => import('../src/minibar/pages/QrPage'));

const ROUTES: Record<string, ComponentType> = {
  [PATHS.home]: MinibarPage,
  [PATHS.plata]: PaymentReturnPage,
  [PATHS.termeni]: TermsPage,
  [PATHS.confidentialitate]: PrivacyPage,
  [PATHS.ridicare]: PickupPage,
  [PATHS.anulareRetur]: CancellationPage,
  [PATHS.contact]: ContactPage,
  [PATHS.admin]: AdminPage,
  [PATHS.qr]: QrPage,
};

// „/termeni/” și „/termeni” sunt aceeași pagină; o adresă necunoscută duce la minibar.
const path = window.location.pathname.replace(/\/+$/, '') || '/';
if (!(path in ROUTES)) window.location.replace(PATHS.home);
const Page = ROUTES[path] ?? MinibarPage;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense>
      <Page />
    </Suspense>
  </StrictMode>,
);
