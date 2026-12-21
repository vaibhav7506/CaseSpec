import type { ReactElement, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import { Provider as ReduxProvider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { ConnectedThemeProvider } from '@app/providers/ThemeProvider';
import { createAppStore, type AppStore, type RootState } from '@app/store';
import { ToastHost } from '@shared/components/ToastHost';

interface ExtendedRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  route?: string;
  preloadedState?: Partial<RootState>;
  store?: AppStore;
  queryClient?: QueryClient;
  withToastHost?: boolean;
}

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function renderWithProviders(
  ui: ReactElement,
  {
    route = '/',
    preloadedState,
    store = createAppStore(preloadedState),
    queryClient = createTestQueryClient(),
    withToastHost = false,
    ...renderOptions
  }: ExtendedRenderOptions = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          <ConnectedThemeProvider>
            <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
            {withToastHost ? <ToastHost /> : null}
          </ConnectedThemeProvider>
        </QueryClientProvider>
      </ReduxProvider>
    );
  }

  return {
    store,
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}
