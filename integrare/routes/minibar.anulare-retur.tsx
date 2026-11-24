import { createFileRoute } from '@tanstack/react-router';
import { CancellationPage } from '@/minibar';

export const Route = createFileRoute('/minibar/anulare-retur')({
  component: CancellationPage,
  head: () => ({ meta: [{ title: 'Anulare și retur — Epic Boutique Sibiu' }] }),
});
