import { createFileRoute } from '@tanstack/react-router';
import { PickupPage } from '@/minibar';

export const Route = createFileRoute('/minibar/ridicare')({
  component: PickupPage,
  head: () => ({ meta: [{ title: 'Ridicarea produselor — Epic Boutique Sibiu' }] }),
});
