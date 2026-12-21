import { screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { Route, Routes } from 'react-router';
import { CaseDossierPage } from '@features/dossier';
import { IntakeFormPage, TemplatePickerPage } from '@features/intake';
import { QueuePage } from '@features/queue';
import { TemplateStudioPage } from '@features/studio';
import { getDbSnapshot } from '@mocks/db';
import { AppShell } from '@shared/components/AppShell';
import { NotFoundState } from '@shared/components/NotFoundState';
import { renderWithProviders } from '@test/renderWithProviders';

// Real timers only — never run jest-axe while Jest fake timers are active.
jest.setTimeout(30000);

describe('Phase 9 Accessibility audit (jest-axe)', () => {
  it('TemplatePickerPage inside AppShell has no axe violations', async () => {
    const { container } = renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/submit" element={<TemplatePickerPage />} />
        </Route>
      </Routes>,
      { route: '/submit' },
    );

    expect(
      await screen.findByRole('heading', { name: /select a request template/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Insurance Reimbursement Claim')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('IntakeFormPage inside AppShell has no axe violations', async () => {
    const { container } = renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/submit/:templateKey" element={<IntakeFormPage />} />
        </Route>
      </Routes>,
      { route: '/submit/insurance-reimbursement' },
    );

    expect(
      await screen.findByRole('heading', { name: 'Insurance Reimbursement Claim' }),
    ).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('QueuePage inside AppShell has no axe violations', async () => {
    const { container } = renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/queue" element={<QueuePage />} />
        </Route>
      </Routes>,
      { route: '/queue?pageSize=10' },
    );

    expect(await screen.findByText(/showing 1–10 of 60 cases/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('CaseDossierPage inside AppShell has no axe violations', async () => {
    const db = getDbSnapshot();
    const targetCase = db.cases.find((item) => item.status === 'open')!;

    const { container } = renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/cases/:id" element={<CaseDossierPage />} />
        </Route>
      </Routes>,
      { route: `/cases/${targetCase.id}` },
    );

    expect(await screen.findByText(`Schema: ${targetCase.versionId}`)).toBeInTheDocument();
    expect(await screen.findByText('Applicant')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('TemplateStudioPage inside AppShell has no axe violations', async () => {
    const { container } = renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/studio" element={<TemplateStudioPage />} />
        </Route>
      </Routes>,
      { route: '/studio' },
    );

    expect(
      await screen.findByRole('heading', { name: 'Rendered applicant form' }),
    ).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('NotFoundState inside AppShell has no axe violations', async () => {
    const { container } = renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route
            path="*"
            element={
              <NotFoundState
                code="ROUTE_NOT_FOUND"
                title="Page not found"
                description="The requested route does not exist."
              />
            }
          />
        </Route>
      </Routes>,
      { route: '/missing-route' },
    );

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
