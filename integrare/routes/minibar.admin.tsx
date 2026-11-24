import { createFileRoute } from '@tanstack/react-router';
import { AdminPage } from '@/minibar';

export const Route = createFileRoute('/minibar/admin')({
  component: AdminPage,
  head: () => ({ meta: [{ title: 'Administrare minibar — Epic Boutique Sibiu' }, { name: 'robots', content: 'noindex, nofollow' }] }),
});
