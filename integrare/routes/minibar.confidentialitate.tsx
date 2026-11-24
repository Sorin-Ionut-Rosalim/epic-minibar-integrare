import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPage } from '@/minibar';

export const Route = createFileRoute('/minibar/confidentialitate')({
  component: PrivacyPage,
  head: () => ({ meta: [{ title: 'Confidențialitate minibar — Epic Boutique Sibiu' }] }),
});
