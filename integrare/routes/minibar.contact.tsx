import { createFileRoute } from '@tanstack/react-router';
import { ContactPage } from '@/minibar';

export const Route = createFileRoute('/minibar/contact')({
  component: ContactPage,
  head: () => ({ meta: [{ title: 'Contact minibar — Epic Boutique Sibiu' }] }),
});
