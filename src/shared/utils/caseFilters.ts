import {
  assertUnreachable,
  type CaseListQuery,
  type CaseRecord,
  type CaseSortField,
  type PaginatedResponse,
  type SortDirection,
} from '@shared/domain/types';
import { evaluateCaseSla } from './sla';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 15;
const MAX_PAGE_SIZE = 100;

function compareValues(a: CaseRecord, b: CaseRecord, sortBy: CaseSortField): number {
  switch (sortBy) {
    case 'createdAt':
      return Date.parse(a.createdAt) - Date.parse(b.createdAt);
    case 'slaDueAt':
      return Date.parse(a.slaDueAt) - Date.parse(b.slaDueAt);
    case 'caseId':
      return a.id.localeCompare(b.id);
    case 'status':
      return a.status.localeCompare(b.status);
    case 'applicantName':
      return a.applicantName.localeCompare(b.applicantName);
    default:
      return assertUnreachable(sortBy);
  }
}

function matchesSearch(record: CaseRecord, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  return (
    record.id.toLowerCase().includes(normalizedQuery) ||
    record.title.toLowerCase().includes(normalizedQuery) ||
    record.applicantName.toLowerCase().includes(normalizedQuery) ||
    record.applicantEmail.toLowerCase().includes(normalizedQuery) ||
    record.department.toLowerCase().includes(normalizedQuery) ||
    (record.assignee ?? '').toLowerCase().includes(normalizedQuery)
  );
}

export function queryCases(
  cases: readonly CaseRecord[],
  query: CaseListQuery,
  nowMs: number = Date.now(),
): PaginatedResponse<CaseRecord> {
  const page = Math.max(1, Math.floor(query.page ?? DEFAULT_PAGE));
  const pageSize = Math.max(1, Math.min(MAX_PAGE_SIZE, Math.floor(query.pageSize ?? DEFAULT_PAGE_SIZE)));
  const sortBy: CaseSortField = query.sortBy ?? 'createdAt';
  const sortDir: SortDirection = query.sortDir ?? 'desc';
  const normalizedSearch = (query.search ?? '').trim().toLowerCase();

  const filtered = cases.filter((record) => {
    if (query.status && query.status !== 'all' && record.status !== query.status) {
      return false;
    }
    if (
      query.templateKey &&
      query.templateKey !== 'all' &&
      record.templateKey !== query.templateKey
    ) {
      return false;
    }
    if (query.assignee && query.assignee !== 'all') {
      if (query.assignee === 'unassigned' && record.assignee !== null) return false;
      if (query.assignee !== 'unassigned' && record.assignee !== query.assignee) return false;
    }
    if (query.sla && query.sla !== 'all') {
      const evaluation = evaluateCaseSla({
        slaDueAt: record.slaDueAt,
        slaHours: record.slaHours,
        status: record.status,
        nowMs,
      });
      if (evaluation.health !== query.sla) return false;
    }
    return matchesSearch(record, normalizedSearch);
  });

  const multiplier = sortDir === 'asc' ? 1 : -1;
  const sorted = [...filtered].sort((a, b) => {
    const primary = compareValues(a, b, sortBy) * multiplier;
    if (primary !== 0) return primary;
    return a.id.localeCompare(b.id);
  });

  const total = sorted.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const items = sorted.slice(start, start + pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function getCaseStatusLabel(status: CaseRecord['status']): string {
  switch (status) {
    case 'open':
      return 'Open';
    case 'in-review':
      return 'In review';
    case 'info-requested':
      return 'Info requested';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    default:
      return assertUnreachable(status);
  }
}
