import { http, HttpResponse } from 'msw';
import {
  assertUnreachable,
  bulkCaseActionSchema,
  caseSortFieldSchema,
  caseStatusSchema,
  createCaseRequestSchema,
  slaHealthSchema,
  sortDirectionSchema,
  updateDispositionRequestSchema,
  type ApiErrorBody,
  type CaseRecord,
  type CaseSortField,
  type CaseStatus,
  type SlaHealth,
  type SortDirection,
} from '@shared/domain/types';
import { queryCases } from '@shared/utils/caseFilters';
import {
  applyMockLatency,
  consumeForceNextError,
  getDbSnapshot,
  saveDbSnapshot,
} from '../db';

function errorResponse(status: number, body: ApiErrorBody) {
  return HttpResponse.json(body, { status });
}

function forcedServerError() {
  return errorResponse(500, {
    code: 'FORCED_SERVER_ERROR',
    message: 'Simulated HTTP 500 triggered by the Dev Panel. Retry to complete the request.',
  });
}

function nextCaseId(code: string, cases: readonly CaseRecord[]): string {
  const maxNumeric = cases.reduce((max, record) => {
    const match = /-(\d+)$/.exec(record.id);
    const num = match?.[1] ? Number.parseInt(match[1], 10) : 0;
    return Number.isFinite(num) && num > max ? num : max;
  }, 4100);
  return `${code}-2026-${String(maxNumeric + 1).padStart(6, '0')}`;
}

function parsePositiveInt(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function fieldErrorsToRecord(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join('.') : '_root';
    if (!out[key]) out[key] = [];
    out[key].push(issue.message);
  }
  return out;
}

export const casesHandlers = [
  http.get('/api/cases', async ({ request }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    const url = new URL(request.url);
    const statusParam = url.searchParams.get('status');
    const slaParam = url.searchParams.get('sla');
    const sortByParam = url.searchParams.get('sortBy');
    const sortDirParam = url.searchParams.get('sortDir');

    const statusParsed = statusParam && statusParam !== 'all' ? caseStatusSchema.safeParse(statusParam) : null;
    const slaParsed = slaParam && slaParam !== 'all' ? slaHealthSchema.safeParse(slaParam) : null;
    const sortByParsed = sortByParam ? caseSortFieldSchema.safeParse(sortByParam) : null;
    const sortDirParsed = sortDirParam ? sortDirectionSchema.safeParse(sortDirParam) : null;

    const status: CaseStatus | 'all' = statusParsed?.success ? statusParsed.data : 'all';
    const sla: SlaHealth | 'all' = slaParsed?.success ? slaParsed.data : 'all';
    const sortBy: CaseSortField = sortByParsed?.success ? sortByParsed.data : 'createdAt';
    const sortDir: SortDirection = sortDirParsed?.success ? sortDirParsed.data : 'desc';

    const db = getDbSnapshot();
    const result = queryCases(db.cases, {
      page: parsePositiveInt(url.searchParams.get('page')),
      pageSize: parsePositiveInt(url.searchParams.get('pageSize')),
      search: url.searchParams.get('search') ?? undefined,
      status,
      templateKey: url.searchParams.get('templateKey') ?? 'all',
      assignee: url.searchParams.get('assignee') ?? 'all',
      sla,
      sortBy,
      sortDir,
    });

    return HttpResponse.json(result);
  }),

  http.get('/api/cases/:id', async ({ params }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    const id = String(params.id ?? '');
    const db = getDbSnapshot();
    const record = db.cases.find((item) => item.id === id);

    if (!record) {
      return errorResponse(404, {
        code: 'CASE_NOT_FOUND',
        message: `Case "${id}" was not found.`,
      });
    }

    return HttpResponse.json(record);
  }),

  http.post('/api/cases', async ({ request }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Request body must be valid JSON.',
      });
    }

    const parsed = createCaseRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Invalid case submission payload.',
        details: fieldErrorsToRecord(parsed.error.issues),
      });
    }

    const db = getDbSnapshot();
    const template = db.templates.find((tpl) => tpl.key === parsed.data.templateKey);
    if (!template) {
      return errorResponse(404, {
        code: 'TEMPLATE_NOT_FOUND',
        message: `Template "${parsed.data.templateKey}" does not exist.`,
      });
    }

    const version = db.versions.find(
      (ver) => ver.versionId === parsed.data.versionId && ver.templateKey === template.key,
    );
    if (!version) {
      return errorResponse(404, {
        code: 'VERSION_NOT_FOUND',
        message: `Schema version "${parsed.data.versionId}" does not exist for "${template.key}".`,
      });
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const slaDueAt = new Date(nowMs + template.slaHours * 3_600_000).toISOString();
    const caseId = nextCaseId(template.code, db.cases);

    const newCase: CaseRecord = {
      id: caseId,
      templateKey: template.key,
      versionId: version.versionId,
      title: parsed.data.title,
      applicantName: parsed.data.applicantName,
      applicantEmail: parsed.data.applicantEmail,
      department: parsed.data.department,
      assignee: null,
      status: 'open',
      amountUsd: parsed.data.amountUsd ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
      slaDueAt,
      slaHours: template.slaHours,
      data: parsed.data.data,
      disposition: null,
      auditTrail: [
        {
          id: `${caseId}-evt-1`,
          type: 'case-created',
          actor: parsed.data.applicantName,
          actorRole: 'Applicant',
          timestamp: nowIso,
          summary: `Submitted ${template.name} (v${version.versionNumber}).`,
        },
      ],
    };

    saveDbSnapshot({
      ...db,
      cases: [newCase, ...db.cases],
    });

    return HttpResponse.json(newCase, { status: 201 });
  }),

  http.patch('/api/cases/:id/disposition', async ({ params, request }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    const id = String(params.id ?? '');
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Request body must be valid JSON.',
      });
    }

    const parsed = updateDispositionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Invalid disposition payload.',
        details: fieldErrorsToRecord(parsed.error.issues),
      });
    }

    const db = getDbSnapshot();
    const existing = db.cases.find((item) => item.id === id);
    if (!existing) {
      return errorResponse(404, {
        code: 'CASE_NOT_FOUND',
        message: `Case "${id}" was not found.`,
      });
    }

    const nowIso = new Date().toISOString();
    const reviewer = parsed.data.reviewer ?? 'Elena Rostova';
    const decision = parsed.data;

    let nextStatus: CaseStatus;
    let eventType: CaseRecord['auditTrail'][number]['type'];
    let summary: string;
    let noteOrReason: string | undefined;

    switch (decision.decision) {
      case 'approve':
        nextStatus = 'approved';
        eventType = 'approved';
        summary = `Approved by ${reviewer}.`;
        noteOrReason = decision.note;
        break;
      case 'reject':
        nextStatus = 'rejected';
        eventType = 'rejected';
        summary = `Rejected by ${reviewer}.`;
        noteOrReason = decision.reason;
        break;
      case 'request-info':
        nextStatus = 'info-requested';
        eventType = 'info-requested';
        summary = `Information requested by ${reviewer}.`;
        noteOrReason = decision.reason;
        break;
      default:
        return assertUnreachable(decision);
    }

    const updatedCase: CaseRecord = {
      ...existing,
      status: nextStatus,
      assignee: existing.assignee ?? reviewer,
      updatedAt: nowIso,
      disposition:
        decision.decision === 'approve'
          ? { decision: 'approve', reviewer, decidedAt: nowIso, note: decision.note }
          : { decision: decision.decision, reviewer, decidedAt: nowIso, reason: decision.reason },
      auditTrail: [
        ...existing.auditTrail,
        {
          id: `${existing.id}-evt-${existing.auditTrail.length + 1}`,
          type: eventType,
          actor: reviewer,
          actorRole: 'Reviewer',
          timestamp: nowIso,
          summary,
          note: noteOrReason,
        },
      ],
    };

    saveDbSnapshot({
      ...db,
      cases: db.cases.map((item) => (item.id === id ? updatedCase : item)),
    });

    return HttpResponse.json(updatedCase);
  }),

  http.post('/api/cases/bulk', async ({ request }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Request body must be valid JSON.',
      });
    }

    const parsed = bulkCaseActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Invalid bulk action payload.',
        details: fieldErrorsToRecord(parsed.error.issues),
      });
    }

    const db = getDbSnapshot();
    const targetIds = new Set(parsed.data.caseIds);
    const nowIso = new Date().toISOString();
    const actor = parsed.data.actor ?? 'Elena Rostova';
    const updated: CaseRecord[] = [];
    const foundIds = new Set<string>();

    const nextCases = db.cases.map((item) => {
      if (!targetIds.has(item.id)) return item;
      foundIds.add(item.id);

      const action = parsed.data;
      let nextItem: CaseRecord;
      switch (action.action) {
        case 'approve':
          nextItem = {
            ...item,
            status: 'approved',
            assignee: item.assignee ?? actor,
            updatedAt: nowIso,
            disposition: {
              decision: 'approve',
              reviewer: actor,
              decidedAt: nowIso,
              note: action.note ?? 'Approved via bulk queue action.',
            },
            auditTrail: [
              ...item.auditTrail,
              {
                id: `${item.id}-evt-${item.auditTrail.length + 1}`,
                type: 'bulk-approved',
                actor,
                actorRole: 'Reviewer',
                timestamp: nowIso,
                summary: `Bulk approved by ${actor}.`,
                note: action.note,
              },
            ],
          };
          break;
        case 'assign':
          nextItem = {
            ...item,
            assignee: action.assignee,
            status: item.status === 'open' ? 'in-review' : item.status,
            updatedAt: nowIso,
            auditTrail: [
              ...item.auditTrail,
              {
                id: `${item.id}-evt-${item.auditTrail.length + 1}`,
                type: 'bulk-assigned',
                actor,
                actorRole: 'Reviewer',
                timestamp: nowIso,
                summary: `Assigned to ${action.assignee} via bulk action.`,
              },
            ],
          };
          break;
        default:
          return assertUnreachable(action);
      }

      updated.push(nextItem);
      return nextItem;
    });

    saveDbSnapshot({ ...db, cases: nextCases });
    const missingIds = parsed.data.caseIds.filter((id) => !foundIds.has(id));
    return HttpResponse.json({ updated, missingIds });
  }),
];
