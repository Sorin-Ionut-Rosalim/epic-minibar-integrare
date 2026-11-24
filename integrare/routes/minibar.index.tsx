import { createFileRoute } from '@tanstack/react-router';
import { MinibarPage } from '@/minibar';

export const Route = createFileRoute('/minibar/')({
  component: MinibarPage,
  head: () => ({ meta: [{ title: 'Minibar — Epic Boutique Sibiu' }] }),
});
