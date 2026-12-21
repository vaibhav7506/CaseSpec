import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { AppShell } from '@shared/components/AppShell';
import { UI_PREFS_STORAGE_KEY } from '@shared/state/uiSlice';
import { renderWithProviders } from '@test/renderWithProviders';

describe('AppShell display toggles', () => {
  beforeEach(() => {
    window.localStorage.removeItem(UI_PREFS_STORAGE_KEY);
  });

  it('toggles theme, density, and high contrast and reflects them on documentElement', async () => {
    const user = userEvent.setup();

    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/queue" element={<h1>Queue stub</h1>} />
        </Route>
      </Routes>,
      { route: '/queue' },
    );

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.dataset.density).toBe('compact');
    expect(document.documentElement.dataset.highContrast).toBe('false');

    await user.click(screen.getByRole('button', { name: /switch to dark theme/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');

    await user.click(screen.getByRole('button', { name: /switch to comfortable density/i }));
    expect(document.documentElement.dataset.density).toBe('comfortable');

    await user.click(screen.getByRole('button', { name: /enable high contrast mode/i }));
    expect(document.documentElement.dataset.highContrast).toBe('true');

    const persisted = JSON.parse(window.localStorage.getItem(UI_PREFS_STORAGE_KEY) ?? '{}');
    expect(persisted).toEqual({
      themeMode: 'dark',
      density: 'comfortable',
      highContrast: true,
    });
  });
});
