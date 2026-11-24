// Intrarea modulului minibar: paginile, gata de legat la rute. Vezi README, „Integrare”.
import './minibar.css';

export { MINIBAR_BASE, PATHS } from './config';
export { default as MinibarPage } from './pages/MinibarPage';
export { default as PaymentReturnPage } from './pages/PaymentReturnPage';
export { default as AdminPage } from './pages/admin/AdminPage';
export { default as QrPage } from './pages/QrPage';
export {
  CancellationPage,
  ContactPage,
  PickupPage,
  PrivacyPage,
  TermsPage,
} from './pages/legal/LegalPages';
