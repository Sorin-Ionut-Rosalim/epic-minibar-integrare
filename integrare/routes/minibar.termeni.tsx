import { createFileRoute } from '@tanstack/react-router';
import { TermsPage } from '@/minibar';

export const Route = createFileRoute('/minibar/termeni')({
  component: TermsPage,
  head: () => ({ meta: [{ title: 'Termeni minibar — Epic Boutique Sibiu' }] }),
});
