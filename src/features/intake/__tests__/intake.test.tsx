import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { setForceNextError } from '@mocks/db';
import { renderWithProviders } from '@test/renderWithProviders';
import { ConfirmationPage } from '../pages/ConfirmationPage';
import { IntakeFormPage } from '../pages/IntakeFormPage';
import { buildDraftStorageKey } from '../utils/draftStorage';

function renderIntakeRoute(initialRoute: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/submit/:templateKey" element={<IntakeFormPage />} />
      <Route path="/submit/confirmation/:caseId" element={<ConfirmationPage />} />
    </Routes>,
    { route: initialRoute, withToastHost: true },
  );
}

describe('Phase 4 Dynamic Intake Portal (RJSF)', () => {
  beforeEach(() => {
    window.localStorage.removeItem(
      buildDraftStorageKey('insurance-reimbursement', 'insurance-reimbursement@v1'),
    );
    window.localStorage.removeItem(
      buildDraftStorageKey('it-hardware-exception', 'it-hardware-exception@v1'),
    );
  });

  it('blocks Next and announces human-readable AJV8 errors in ARIA live summary', async () => {
    const user = userEvent.setup();
    renderIntakeRoute('/submit/insurance-reimbursement');

    expect(
      await screen.findByRole('heading', { name: 'Insurance Reimbursement Claim' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^next$/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/claimant full name is required/i);
    expect(alert).toHaveTextContent(/policy number is required/i);
    expect(alert).toHaveTextContent(/claim type is required/i);
  });

  it('reveals and requires Provider NPI and Diagnosis Code when claim type is Medical', async () => {
    const user = userEvent.setup();
    const draftKey = buildDraftStorageKey('insurance-reimbursement', 'insurance-reimbursement@v1');

    // Seed Step 1 values with claimType = Medical so we can inspect Step 2 conditional logic cleanly.
    window.localStorage.setItem(
      draftKey,
      JSON.stringify({
        templateKey: 'insurance-reimbursement',
        versionId: 'insurance-reimbursement@v1',
        activeStep: 1,
        savedAt: new Date().toISOString(),
        formData: {
          claimantName: 'Hannah Lindholm',
          claimantEmail: 'hannah.lindholm@northstar-ops.internal',
          policyNumber: 'POL-482910',
          claimType: 'Medical',
          serviceDate: '2026-12-01',
          claimAmountUsd: 340,
        },
      }),
    );

    renderIntakeRoute('/submit/insurance-reimbursement');

    expect(await screen.findByLabelText(/provider npi/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/icd-10 diagnosis code/i)).toBeInTheDocument();

    // Advancing without Medical conditional fields must fail validation.
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/provider npi is required/i);
    expect(alert).toHaveTextContent(/icd-10 diagnosis code is required/i);

    // Go back, switch to Dental, and confirm Step 2 hides & stops requiring those fields.
    await user.click(screen.getByRole('button', { name: /^back$/i }));
    await user.click(screen.getByRole('combobox', { name: /claim type/i }));
    await user.click(screen.getByRole('option', { name: 'Dental' }));
    await user.click(screen.getByRole('button', { name: /^next$/i }));

    expect(await screen.findByLabelText(/receipt reference id/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/provider npi/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/icd-10 diagnosis code/i)).not.toBeInTheDocument();
  });

  it('submits a valid claim, clears localStorage draft, and routes to confirmation with case ID', async () => {
    const user = userEvent.setup();
    const draftKey = buildDraftStorageKey('insurance-reimbursement', 'insurance-reimbursement@v1');

    window.localStorage.setItem(
      draftKey,
      JSON.stringify({
        templateKey: 'insurance-reimbursement',
        versionId: 'insurance-reimbursement@v1',
        activeStep: 2,
        savedAt: new Date().toISOString(),
        formData: {
          claimantName: 'Owen Gallagher',
          claimantEmail: 'owen.gallagher@northstar-ops.internal',
          policyNumber: 'POL-519022',
          claimType: 'Vision',
          serviceDate: '2026-11-28',
          claimAmountUsd: 265,
          receiptReference: 'RCP-2026-0914',
        },
      }),
    );

    renderIntakeRoute('/submit/insurance-reimbursement');

    expect(await screen.findByText('insurance-reimbursement@v1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(
      await screen.findByRole('heading', { name: /request logged for triage/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^CLM-2026-\d{6}$/)).toBeInTheDocument();
    expect(window.localStorage.getItem(draftKey)).toBeNull();
  });

  it('preserves draft and form data on forced HTTP 500 submit failure, then succeeds on Retry', async () => {
    const user = userEvent.setup();
    const draftKey = buildDraftStorageKey('insurance-reimbursement', 'insurance-reimbursement@v1');

    window.localStorage.setItem(
      draftKey,
      JSON.stringify({
        templateKey: 'insurance-reimbursement',
        versionId: 'insurance-reimbursement@v1',
        activeStep: 2,
        savedAt: new Date().toISOString(),
        formData: {
          claimantName: 'Priya Nair',
          claimantEmail: 'priya.nair@northstar-ops.internal',
          policyNumber: 'POL-778321',
          claimType: 'Travel',
          serviceDate: '2026-12-03',
          claimAmountUsd: 490,
        },
      }),
    );

    renderIntakeRoute('/submit/insurance-reimbursement');
    expect(await screen.findByText('Priya Nair')).toBeInTheDocument();

    setForceNextError(true);
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((el) => el.textContent?.includes('Simulated HTTP 500'))).toBe(true);
    expect(window.localStorage.getItem(draftKey)).not.toBeNull();
    expect(screen.getByText('Priya Nair')).toBeInTheDocument();

    const retryButtons = screen.getAllByRole('button', { name: /^retry$/i });
    await user.click(retryButtons[0]!);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /request logged for triage/i }),
      ).toBeInTheDocument();
    });
    expect(window.localStorage.getItem(draftKey)).toBeNull();
  });

  it('discards corrupt localStorage draft safely without crashing', async () => {
    const draftKey = buildDraftStorageKey('it-hardware-exception', 'it-hardware-exception@v1');
    window.localStorage.setItem(draftKey, '{corrupt-draft');

    renderIntakeRoute('/submit/it-hardware-exception');

    expect(
      await screen.findByRole('heading', { name: 'IT Hardware Exception' }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/unreadable draft discarded/i)).toBeInTheDocument();
    expect(window.localStorage.getItem(draftKey)).toBeNull();
  });
});
