import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { getDbSnapshot } from '@mocks/db';
import { renderWithProviders } from '@test/renderWithProviders';
import { CaseDossierPage } from '../pages/CaseDossierPage';

describe('Phase 7 Print Dossier', () => {
  it('renders print-only summary metadata with Case ID, versionId, decision, and audit trail, and triggers window.print()', async () => {
    const user = userEvent.setup();
    const db = getDbSnapshot();
    const approvedCase = db.cases.find((item) => item.status === 'approved' && item.disposition);
    expect(approvedCase).toBeDefined();

    const printSpy = jest.spyOn(window, 'print').mockImplementation(() => undefined);

    try {
      renderWithProviders(
        <Routes>
          <Route path="/cases/:id" element={<CaseDossierPage />} />
        </Routes>,
        { route: `/cases/${approvedCase!.id}` },
      );

      const printHeader = await screen.findByLabelText(/printable case summary header/i);
      expect(printHeader).toHaveClass('cs-print-only');
      expect(within(printHeader).getByText(approvedCase!.id)).toBeInTheDocument();
      expect(within(printHeader).getByText(approvedCase!.versionId)).toBeInTheDocument();
      expect(
        within(printHeader).getByText(new RegExp(`approved by ${approvedCase!.disposition!.reviewer}`, 'i')),
      ).toBeInTheDocument();

      // Audit timeline entries carry .cs-print-entry so page-break rules keep them intact.
      expect(document.querySelectorAll('.cs-print-entry').length).toBeGreaterThanOrEqual(1);
      expect(document.querySelectorAll('.cs-print-section').length).toBeGreaterThanOrEqual(2);

      await user.click(screen.getByRole('button', { name: /print \/ export summary/i }));
      expect(printSpy).toHaveBeenCalledTimes(1);
    } finally {
      printSpy.mockRestore();
    }
  });
});
