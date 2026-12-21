import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { getDbSnapshot, saveDbSnapshot, setForceNextError } from '@mocks/db';
import { server } from '@mocks/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { CaseDossierPage } from '../pages/CaseDossierPage';

function getFirstOpenCaseId(): string {
  const db = getDbSnapshot();
  const found = db.cases.find((item) => item.status === 'open');
  if (!found) throw new Error('Expected at least one open seeded case');
  return found.id;
}

function renderDossier(caseId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/cases/:id" element={<CaseDossierPage />} />
      <Route path="/queue" element={<h1>Queue Return Target</h1>} />
    </Routes>,
    { route: `/cases/${caseId}`, withToastHost: true },
  );
}

describe('Phase 6 Case Dossier & Reviewer Disposition', () => {
  it('renders submitted values bound to the exact submitted schema version even after v2 is published', async () => {
    const db = getDbSnapshot();
    const target = db.cases.find((item) => item.templateKey === 'it-hardware-exception')!;

    // Publish v2 with a renamed title for requesterName; v1 cases must still show v1 labels.
    saveDbSnapshot({
      ...db,
      templates: db.templates.map((tpl) =>
        tpl.key === 'it-hardware-exception'
          ? { ...tpl, activeVersionId: 'it-hardware-exception@v2' }
          : tpl,
      ),
      versions: [
        ...db.versions,
        {
          versionId: 'it-hardware-exception@v2',
          versionNumber: 2,
          templateKey: 'it-hardware-exception',
          status: 'published',
          changeSummary: 'Renamed field label in v2',
          author: 'Marcus Chen',
          updatedAt: new Date().toISOString(),
          publishedAt: new Date().toISOString(),
          schema: {
            type: 'object',
            properties: {
              requesterName: { type: 'string', title: 'Employee Legal Name (v2)' },
            },
          },
          uiSchema: {},
        },
      ],
    });

    renderDossier(target.id);

    expect(await screen.findByText('Schema: it-hardware-exception@v1')).toBeInTheDocument();
    expect(await screen.findByText('Requester full name')).toBeInTheDocument();
    expect(screen.queryByText('Employee Legal Name (v2)')).not.toBeInTheDocument();
  });

  it('validates required reason length with RHF + Zod when rejecting a case', async () => {
    const user = userEvent.setup();
    const caseId = getFirstOpenCaseId();
    renderDossier(caseId);

    expect((await screen.findAllByText(caseId)).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('radio', { name: /^reject$/i }));
    await user.type(screen.getByLabelText(/reason \(required\)/i), 'Too short');
    await user.click(screen.getByRole('button', { name: /submit disposition/i }));

    expect(
      await screen.findByText(/provide at least 10 characters explaining the rejection/i),
    ).toBeInTheDocument();
  });

  it('applies optimistic update on disposition success and updates the audit trail', async () => {
    const user = userEvent.setup();
    const caseId = getFirstOpenCaseId();
    renderDossier(caseId);

    expect((await screen.findAllByText(caseId)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Open')).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/reviewer note/i),
      'Approved after checking budget allocation.',
    );
    await user.click(screen.getByRole('button', { name: /submit disposition/i }));

    expect(await screen.findByText('Approved')).toBeInTheDocument();
    expect(await screen.findByText(/approved by elena rostova\./i)).toBeInTheDocument();
  });

  it('rolls back optimistically on HTTP 500, retains the typed reason in RHF, and succeeds on Retry', async () => {
    const user = userEvent.setup();
    const caseId = getFirstOpenCaseId();
    const rejectionReason = 'Missing VP exception sign-off for hardware over $2,500.';

    let attempt = 0;
    server.use(
      http.patch('/api/cases/:id/disposition', async ({ request }) => {
        attempt += 1;
        await delay(80);
        if (attempt === 1) {
          return HttpResponse.json(
            {
              code: 'FORCED_SERVER_ERROR',
              message: 'Simulated HTTP 500 triggered by the Dev Panel.',
            },
            { status: 500 },
          );
        }
        const body = (await request.json()) as { reason: string; reviewer?: string };
        const db = getDbSnapshot();
        const existing = db.cases.find((item) => item.id === caseId)!;
        const nowIso = new Date().toISOString();
        const updated = {
          ...existing,
          status: 'rejected' as const,
          updatedAt: nowIso,
          disposition: {
            decision: 'reject' as const,
            reviewer: body.reviewer ?? 'Elena Rostova',
            decidedAt: nowIso,
            reason: body.reason,
          },
          auditTrail: [
            ...existing.auditTrail,
            {
              id: `${existing.id}-evt-retry`,
              type: 'rejected' as const,
              actor: body.reviewer ?? 'Elena Rostova',
              actorRole: 'Reviewer',
              timestamp: nowIso,
              summary: `Rejected by ${body.reviewer ?? 'Elena Rostova'}.`,
              note: body.reason,
            },
          ],
        };
        saveDbSnapshot({
          ...db,
          cases: db.cases.map((item) => (item.id === caseId ? updated : item)),
        });
        return HttpResponse.json(updated);
      }),
    );

    renderDossier(caseId);
    expect((await screen.findAllByText(caseId)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Open')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /^reject$/i }));
    const noteInput = screen.getByLabelText(/reason \(required\)/i);
    await user.type(noteInput, rejectionReason);
    await user.click(screen.getByRole('button', { name: /submit disposition/i }));

    // Optimistic transition must flip status to Rejected before the 80ms 500 returns.
    expect(await screen.findByText('Rejected')).toBeInTheDocument();

    // After 500 rollback, status returns to Open and typed reason stays intact.
    const inlineAlertText = await screen.findByText(/note was preserved/i);
    expect(inlineAlertText).toHaveTextContent('Simulated HTTP 500');
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(noteInput).toHaveValue(rejectionReason);

    // Retry succeeds directly without retyping the note.
    const inlineAlert = inlineAlertText.closest('[role="alert"]') as HTMLElement;
    await user.click(within(inlineAlert).getByRole('button', { name: /^retry$/i }));

    await waitFor(() => {
      expect(screen.getByText('Rejected')).toBeInTheDocument();
    });
    expect(await screen.findByText(/rejected by elena rostova\./i)).toBeInTheDocument();
    setForceNextError(false);
  });

  it('renders NotFoundState for unknown case IDs', async () => {
    renderDossier('CLM-2026-999999');

    expect(
      await screen.findByRole('heading', { name: /case record not found/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /return to case queue/i })).toBeInTheDocument();
  });
});
