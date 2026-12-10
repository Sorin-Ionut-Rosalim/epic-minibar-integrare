// Intrarea modulului minibar: paginile, legate la adrese în app/main.tsx.
import './minibar.css';

export { MINIBAR_BASE, PATHS } from './config';
export { default as MinibarPage } from './pages/MinibarPage';
export { default as PaymentReturnPage } from './pages/PaymentReturnPage';
export {
  CancellationPage,
  ContactPage,
  PickupPage,
  PrivacyPage,
  TermsPage,
} from './pages/legal/LegalPages';
