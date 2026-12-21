import { QueryClientProvider } from '@tanstack/react-query';
import { Provider as ReduxProvider } from 'react-redux';
import { RouterProvider } from 'react-router';
import { ErrorBoundary } from '@shared/components/ErrorBoundary';
import { ToastHost } from '@shared/components/ToastHost';
import { ConnectedThemeProvider } from './providers/ThemeProvider';
import { queryClient } from './queryClient';
import { router } from './router';
import { store } from './store';

export function App() {
  return (
    <ErrorBoundary>
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          <ConnectedThemeProvider>
            <RouterProvider router={router} />
            <ToastHost />
          </ConnectedThemeProvider>
        </QueryClientProvider>
      </ReduxProvider>
    </ErrorBoundary>
  );
}
