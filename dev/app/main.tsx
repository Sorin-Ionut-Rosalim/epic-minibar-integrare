// Harness pentru testul local: face ce va face routerul site-ului (TanStack), adică pune o pagină
// a modulului pe fiecare adresă. Nu se copiază în site.
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/500.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AdminPage,
  CancellationPage,
  ContactPage,
  MinibarPage,
  PATHS,
  PaymentReturnPage,
  PickupPage,
  PrivacyPage,
  QrPage,
  TermsPage,
} from '../../src/minibar';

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

const path = window.location.pathname.replace(/\/$/, '');
if (!(path in ROUTES)) window.location.replace(PATHS.home);
const Page = ROUTES[path] ?? MinibarPage;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
