import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
// eslint-disable-next-line no-restricted-imports -- Phase 1 smoke test verifies styled-components transform in Jest.
import styled from 'styled-components';
import { server } from '@mocks/server';
import { renderWithProviders } from './renderWithProviders';

const SmokeBadge = styled.span<{ $tone: 'ok' }>`
  display: inline-block;
  color: ${(props) => (props.$tone === 'ok' ? 'inherit' : 'inherit')};
`;

describe('Phase 1 toolchain smoke test', () => {
  it('renders @rjsf/mui, react-router, and styled-components and intercepts via msw/node', async () => {
    server.use(http.get('/api/health', () => HttpResponse.json({ status: 'ok' })));

    const response = await fetch('/api/health');
    const body = (await response.json()) as { status: string };
    expect(body.status).toBe('ok');

    renderWithProviders(
      <Routes>
        <Route
          path="/smoke"
          element={
            <div>
              <SmokeBadge $tone="ok">Smoke OK</SmokeBadge>
              <Form
                schema={{
                  type: 'object',
                  properties: {
                    reason: { type: 'string', title: 'Business justification' },
                  },
                }}
                validator={validator}
              />
            </div>
          }
        />
      </Routes>,
      { route: '/smoke' },
    );

    expect(screen.getByText('Smoke OK')).toBeInTheDocument();
    expect(screen.getByLabelText(/business justification/i)).toBeInTheDocument();
  });
});
