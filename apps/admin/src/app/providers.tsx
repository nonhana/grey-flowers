import { QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { lazy, Suspense } from 'react';

import { ToastProvider } from '@/ui/primitives/toast';
import { TooltipProvider } from '@/ui/primitives/tooltip';

import { PwaBridge } from './pwa';
import { queryClient } from './server-state/client';

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({
        default: m.ReactQueryDevtools,
      })),
    )
  : null;

export const AppProviders = ({ children }: PropsWithChildren) => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ToastProvider>
        <PwaBridge />
        {children}
        {ReactQueryDevtools ? (
          <Suspense fallback={null}>
            <ReactQueryDevtools initialIsOpen={false} />
          </Suspense>
        ) : null}
      </ToastProvider>
    </TooltipProvider>
  </QueryClientProvider>
);
