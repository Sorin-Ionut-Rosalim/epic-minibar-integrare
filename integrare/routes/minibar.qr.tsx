import { createFileRoute } from '@tanstack/react-router';
import { QrPage } from '@/minibar';

export const Route = createFileRoute('/minibar/qr')({
  component: QrPage,
  head: () => ({ meta: [{ title: 'Afiș QR minibar — Epic Boutique Sibiu' }, { name: 'robots', content: 'noindex, nofollow' }] }),
});
