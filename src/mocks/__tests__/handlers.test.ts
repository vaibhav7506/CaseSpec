import {
  MOCK_DB_STORAGE_KEY,
  getStorageHealth,
  reloadDbFromStorage,
  setForceNextError,
} from '@mocks/db';
import type {
  ApiErrorBody,
  CaseRecord,
  DraftTemplateVersion,
  PaginatedResponse,
  PublishedTemplateVersion,
  Template,
  TemplateSummary,
  TemplateVersion,
} from '@shared/domain/types';
import { evaluateCaseSla } from '@shared/utils/sla';

// Use full origin because jest-fixed-jsdom validates fetch URLs strictly against Node's undici.
const BASE_URL = 'http://localhost';

describe('Phase 2 MSW mock backend handlers', () => {
  it('seeds ~60 realistic cases with relative healthy, at-risk, and breached SLA states', async () => {
    const res = await fetch(`${BASE_URL}/api/cases?page=1&pageSize=100`);
    expect(res.status).toBe(200);

    const payload = (await res.json()) as PaginatedResponse<CaseRecord>;
    expect(payload.total).toBe(60);
    expect(payload.items).toHaveLength(60);

    const activeHealthStates = new Set(
      payload.items
        .filter((item) => item.status !== 'approved' && item.status !== 'rejected')
        .map(
          (item) =>
            evaluateCaseSla({
              slaDueAt: item.slaDueAt,
              slaHours: item.slaHours,
              status: item.status,
            }).health,
        ),
    );

    expect(activeHealthStates.has('healthy')).toBe(true);
    expect(activeHealthStates.has('at-risk')).toBe(true);
    expect(activeHealthStates.has('breached')).toBe(true);
  });

  it('filters, searches, sorts, paginates cases and returns clean empty state when unmatched', async () => {
    const filteredRes = await fetch(
      `${BASE_URL}/api/cases?templateKey=insurance-reimbursement&status=open&page=1&pageSize=5&sortBy=caseId&sortDir=asc`,
    );
    expect(filteredRes.status).toBe(200);
    const filtered = (await filteredRes.json()) as PaginatedResponse<CaseRecord>;
    expect(filtered.items.length).toBeGreaterThan(0);
    expect(filtered.items.length).toBeLessThanOrEqual(5);
    expect(filtered.items.every((item) => item.templateKey === 'insurance-reimbursement')).toBe(
      true,
    );
    expect(filtered.items.every((item) => item.status === 'open')).toBe(true);

    const emptyRes = await fetch(`${BASE_URL}/api/cases?search=nonexistent-sentinel-9999`);
    expect(emptyRes.status).toBe(200);
    const empty = (await emptyRes.json()) as PaginatedResponse<CaseRecord>;
    expect(empty.total).toBe(0);
    expect(empty.totalPages).toBe(0);
    expect(empty.items).toEqual([]);
  });

  it('creates a case bound to the submitted templateKey and immutable versionId', async () => {
    const res = await fetch(`${BASE_URL}/api/cases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        templateKey: 'it-hardware-exception',
        versionId: 'it-hardware-exception@v1',
        title: 'Linux ThinkPad P1 for kernel profiling',
        applicantName: 'Nadia Benali',
        applicantEmail: 'nadia.benali@northstar-ops.internal',
        department: 'Engineering',
        amountUsd: 3200,
        data: {
          requesterName: 'Nadia Benali',
          department: 'Engineering',
          deviceCategory: 'Workstation Laptop',
          estimatedCostUsd: 3200,
          justification: 'Baseline laptop lacks ECC memory required for local kernel repro runs.',
          costCenterCode: 'CC-4120',
          vpApproverEmail: 'vp.ops@northstar-ops.internal',
        },
      }),
    });

    expect(res.status).toBe(201);
    const created = (await res.json()) as CaseRecord;
    expect(created.id).toMatch(/^ITH-2026-\d{6}$/);
    expect(created.versionId).toBe('it-hardware-exception@v1');
    expect(created.status).toBe('open');
    expect(created.auditTrail).toHaveLength(1);

    const fetchBack = await fetch(`${BASE_URL}/api/cases/${created.id}`);
    expect(fetchBack.status).toBe(200);
    const fetched = (await fetchBack.json()) as CaseRecord;
    expect(fetched.title).toBe('Linux ThinkPad P1 for kernel profiling');
  });

  it('returns 400 when rejecting without a reason and updates status + audit trail on valid disposition', async () => {
    const listRes = await fetch(`${BASE_URL}/api/cases?status=open&page=1&pageSize=1`);
    const list = (await listRes.json()) as PaginatedResponse<CaseRecord>;
    const targetCase = list.items[0];
    expect(targetCase).toBeDefined();

    const invalidRes = await fetch(`${BASE_URL}/api/cases/${targetCase!.id}/disposition`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'reject', reason: 'Too short' }),
    });
    expect(invalidRes.status).toBe(400);
    const invalidBody = (await invalidRes.json()) as ApiErrorBody;
    expect(invalidBody.code).toBe('INVALID_PAYLOAD');

    const validRes = await fetch(`${BASE_URL}/api/cases/${targetCase!.id}/disposition`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'reject',
        reason: 'Missing itemized vendor quote exceeding approval threshold.',
        reviewer: 'Marcus Chen',
      }),
    });
    expect(validRes.status).toBe(200);
    const updated = (await validRes.json()) as CaseRecord;
    expect(updated.status).toBe('rejected');
    expect(updated.disposition?.decision).toBe('reject');
    expect(updated.auditTrail.at(-1)?.type).toBe('rejected');
    expect(updated.auditTrail.at(-1)?.actor).toBe('Marcus Chen');
  });

  it('fails exactly one request with HTTP 500 when force-error is armed, then allows retry', async () => {
    setForceNextError(true);

    const failedRes = await fetch(`${BASE_URL}/api/templates`);
    expect(failedRes.status).toBe(500);
    const errBody = (await failedRes.json()) as ApiErrorBody;
    expect(errBody.code).toBe('FORCED_SERVER_ERROR');

    const retryRes = await fetch(`${BASE_URL}/api/templates`);
    expect(retryRes.status).toBe(200);
    const templates = (await retryRes.json()) as TemplateSummary[];
    expect(templates).toHaveLength(3);
  });

  it('keeps published template versions immutable when saving a draft and publishing v2', async () => {
    const beforeCasesRes = await fetch(
      `${BASE_URL}/api/cases?templateKey=vendor-security-review&page=1&pageSize=1`,
    );
    const beforeCases = (await beforeCasesRes.json()) as PaginatedResponse<CaseRecord>;
    const existingCaseId = beforeCases.items[0]!.id;
    expect(beforeCases.items[0]!.versionId).toBe('vendor-security-review@v1');

    const draftRes = await fetch(`${BASE_URL}/api/templates/vendor-security-review/draft`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schema: {
          type: 'object',
          title: 'Vendor Security Questionnaire v2',
          properties: {
            vendorName: { type: 'string', title: 'Vendor legal name' },
            iso27001Certified: { type: 'boolean', title: 'ISO 27001 certified' },
          },
        },
        uiSchema: {},
        changeSummary: 'Added ISO 27001 attestation field.',
      }),
    });
    expect(draftRes.status).toBe(200);
    const draft = (await draftRes.json()) as DraftTemplateVersion;
    expect(draft.status).toBe('draft');
    expect(draft.versionNumber).toBe(2);

    const publishRes = await fetch(`${BASE_URL}/api/templates/vendor-security-review/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        changeSummary: 'Published ISO 27001 attestation update.',
        author: 'Marcus Chen',
      }),
    });
    expect(publishRes.status).toBe(201);
    const published = (await publishRes.json()) as PublishedTemplateVersion;
    expect(published.versionId).toBe('vendor-security-review@v2');
    expect(published.status).toBe('published');

    const versionsRes = await fetch(`${BASE_URL}/api/templates/vendor-security-review/versions`);
    const versionsPayload = (await versionsRes.json()) as {
      template: Template;
      versions: TemplateVersion[];
    };
    expect(versionsPayload.template.activeVersionId).toBe('vendor-security-review@v2');
    expect(versionsPayload.versions.map((ver) => ver.versionId)).toEqual([
      'vendor-security-review@v2',
      'vendor-security-review@v1',
    ]);

    const afterCaseRes = await fetch(`${BASE_URL}/api/cases/${existingCaseId}`);
    const afterCase = (await afterCaseRes.json()) as CaseRecord;
    expect(afterCase.versionId).toBe('vendor-security-review@v1');
  });

  it('recovers cleanly to seed data when localStorage holds corrupt JSON', () => {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, '{not-valid-json');
    const recovered = reloadDbFromStorage();

    expect(recovered.cases).toHaveLength(60);
    expect(recovered.templates).toHaveLength(3);
    expect(getStorageHealth().lastNotice).toMatch(/unreadable mock data/i);
  });

  it('returns 404 for unknown case IDs and unknown template keys', async () => {
    const missingCase = await fetch(`${BASE_URL}/api/cases/CLM-2026-999999`);
    expect(missingCase.status).toBe(404);
    expect(((await missingCase.json()) as ApiErrorBody).code).toBe('CASE_NOT_FOUND');

    const missingTemplate = await fetch(`${BASE_URL}/api/templates/does-not-exist/versions`);
    expect(missingTemplate.status).toBe(404);
    expect(((await missingTemplate.json()) as ApiErrorBody).code).toBe('TEMPLATE_NOT_FOUND');
  });
});
