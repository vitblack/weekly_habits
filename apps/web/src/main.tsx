import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { SessionProvider } from '@/auth/session';
import { ToastProvider } from '@/components/ui/toast';
import { registerServiceWorker } from '@/lib/push';
import { router } from '@/router';
import './index.css';
import { I18nProvider } from '@/i18n';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <SessionProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </SessionProvider>
      </I18nProvider>
    </QueryClientProvider>
  </StrictMode>,
);

registerServiceWorker({
  // "Făcut" was pressed on a notification: show it in any open screen.
  onCheckedIn: () => void queryClient.invalidateQueries({ queryKey: ['tracker'] }),
  onNavigate: (url) => void router.navigate(url),
});
