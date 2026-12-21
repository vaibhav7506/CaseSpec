import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router';
import { setForceNextError } from '@mocks/db';
import { renderWithProviders } from '@test/renderWithProviders';
import { SlaHealthBar } from '../components/SlaHealthBar';
import { QueuePage } from '../pages/QueuePage';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="current-url">{`${location.pathname}${location.search}`}</div>;
}

function renderQueue(initialRoute = '/queue') {
  return renderWithProviders(
    <>
      <LocationProbe />
      <Routes>
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/cases/:id" element={<h1>Case Dossier Target</h1>} />
      </Routes>
    </>,
    { route: initialRoute, withToastHost: true },
  );
}

describe('Phase 5 Case Queue', () => {
  it('renders SlaHealthBar text labels without leaking transient styled-components props to DOM', () => {
    const { container } = renderWithProviders(
      <SlaHealthBar status="at-risk" ratio={0.18} label="3h left" />,
    );

    expect(screen.getByText('At risk')).toBeInTheDocument();
    expect(screen.getByText('3h left')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /sla status: at risk, 3h left/i })).toBeInTheDocument();

    const leaked = Array.from(container.querySelectorAll('*')).filter((el) =>
      el.getAttributeNames().some((attr) => attr.startsWith('$')),
    );
    expect(leaked).toEqual([]);
  });

  it('syncs filter changes to URL search params and hydrates initial URL filters', async () => {
    const user = userEvent.setup();
    renderQueue('/queue?status=open');

    expect(await screen.findByText(/showing 1–/i)).toBeInTheDocument();

    const statusSelect = screen.getByRole('combobox', { name: /^status$/i });
    await user.click(statusSelect);
    await user.click(screen.getByRole('option', { name: 'Approved' }));

    await waitFor(() => {
      expect(screen.getByTestId('current-url')).toHaveTextContent('status=approved');
    });
  });

  it('renders designed empty state and clears filters on action click', async () => {
    const user = userEvent.setup();
    renderQueue('/queue?search=unmatched-sentinel-xyz');

    expect(
      await screen.findByRole('heading', { name: /no cases match the current filters/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(await screen.findByText(/showing 1–15 of 60 cases/i)).toBeInTheDocument();
  });

  it('performs real select-all and Bulk Assign / Bulk Approve mutations via MSW', async () => {
    const user = userEvent.setup();
    renderQueue('/queue?pageSize=10&status=open');

    expect(await screen.findByText(/showing 1–/i)).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /select all cases on this page/i }));
    const bulkRegion = screen.getByRole('region', { name: /bulk case actions/i });
    expect(within(bulkRegion).getByText(/cases selected/i)).toBeInTheDocument();

    await user.click(within(bulkRegion).getByRole('button', { name: /bulk assign/i }));

    await waitFor(() => {
      expect(screen.queryByRole('region', { name: /bulk case actions/i })).not.toBeInTheDocument();
    });
    expect(await screen.findByText(/bulk assign completed/i)).toBeInTheDocument();
  });

  it('retains selection on forced HTTP 500 during Bulk Approve so Retry succeeds immediately', async () => {
    const user = userEvent.setup();
    renderQueue('/queue?pageSize=10&status=open');

    expect(await screen.findByText(/showing 1–/i)).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /select all cases on this page/i }));
    setForceNextError(true);

    const bulkRegion = screen.getByRole('region', { name: /bulk case actions/i });
    await user.click(within(bulkRegion).getByRole('button', { name: /bulk approve/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/bulk approve failed/i);
    // Selection must remain intact in RTK after HTTP 500.
    expect(screen.getByRole('region', { name: /bulk case actions/i })).toBeInTheDocument();

    await user.click(within(alert).getByRole('button', { name: /^retry$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: /bulk case actions/i })).not.toBeInTheDocument();
    });
    expect(await screen.findByText(/bulk approve completed/i)).toBeInTheDocument();
  });

  it('supports keyboard navigation across rows with ArrowDown, Space, and Enter', async () => {
    const user = userEvent.setup();
    renderQueue('/queue?pageSize=10');

    expect(await screen.findByText(/showing 1–10 of 60 cases/i)).toBeInTheDocument();

    const rows = screen.getAllByRole('row').slice(1); // skip header row
    rows[0]!.focus();
    await user.keyboard('{ArrowDown}');
    expect(rows[1]).toHaveFocus();

    await user.keyboard(' ');
    expect(screen.getByRole('region', { name: /bulk case actions/i })).toHaveTextContent(
      /1 case selected/i,
    );

    await user.keyboard('{Enter}');
    expect(await screen.findByRole('heading', { name: 'Case Dossier Target' })).toBeInTheDocument();
  });
});
