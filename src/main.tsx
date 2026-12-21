import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@app/App';
import '@styles/main.scss';

async function enableMockApi(): Promise<void> {
  const { worker } = await import('@mocks/browser');
  try {
    await worker.start({
      onUnhandledRequest: 'bypass',
      serviceWorker: {
        url: '/mockServiceWorker.js',
      },
    });
  } catch (error) {
    // Surface registration failures in console without trapping users on a blank screen.
    console.error('CaseSpec mock API service worker failed to register:', error);
  }
}

async function bootstrap(): Promise<void> {
  await enableMockApi();

  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element #root not found in index.html');
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
