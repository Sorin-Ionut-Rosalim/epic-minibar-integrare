import { createFileRoute } from '@tanstack/react-router';
import { PaymentReturnPage } from '@/minibar';

export const Route = createFileRoute('/minibar/plata')({
  component: PaymentReturnPage,
  head: () => ({ meta: [{ title: 'Plata minibar — Epic Boutique Sibiu' }, { name: 'robots', content: 'noindex, nofollow' }] }),
});
