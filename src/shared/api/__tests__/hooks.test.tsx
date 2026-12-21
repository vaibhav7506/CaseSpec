import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setForceNextError } from '@mocks/db';
import { ApiError } from '@shared/api/httpClient';
import { useCases } from '@shared/api/hooks';
import { renderWithProviders } from '@test/renderWithProviders';

function CasesProbe() {
  const { data, isPending, isError, error, refetch } = useCases({ page: 1, pageSize: 5 });

  if (isPending) {
    return <p>Loading cases...</p>;
  }

  if (isError) {
    const code = error instanceof ApiError ? error.code : 'UNKNOWN';
    return (
      <div role="alert">
        <p>Error ({code}): {error.message}</p>
        <button type="button" onClick={() => void refetch()}>
          Retry cases
        </button>
      </div>
    );
  }

  return (
    <div>
      <p>Total cases: {data.total}</p>
      <ul>
        {data.items.map((item) => (
          <li key={item.id}>{item.id}</li>
        ))}
      </ul>
    </div>
  );
}

describe('Phase 3 React Query hooks', () => {
  it('loads paginated cases through useCases from MSW', async () => {
    renderWithProviders(<CasesProbe />);

    expect(screen.getByText('Loading cases...')).toBeInTheDocument();
    expect(await screen.findByText('Total cases: 60')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('surfaces typed ApiError on forced HTTP 500 and succeeds immediately on Retry', async () => {
    const user = userEvent.setup();
    setForceNextError(true);

    renderWithProviders(<CasesProbe />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('FORCED_SERVER_ERROR');

    await user.click(screen.getByRole('button', { name: /retry cases/i }));
    expect(await screen.findByText('Total cases: 60')).toBeInTheDocument();
  });
});
