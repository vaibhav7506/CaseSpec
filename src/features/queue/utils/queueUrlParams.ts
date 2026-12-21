import {
  caseSortFieldSchema,
  caseStatusSchema,
  slaHealthSchema,
  sortDirectionSchema,
  type CaseListQuery,
  type CaseSortField,
  type CaseStatus,
  type SlaHealth,
  type SortDirection,
} from '@shared/domain/types';

export interface NormalizedQueueQuery {
  page: number;
  pageSize: number;
  search: string;
  status: CaseStatus | 'all';
  templateKey: string | 'all';
  assignee: string | 'all' | 'unassigned';
  sla: SlaHealth | 'all';
  sortBy: CaseSortField;
  sortDir: SortDirection;
}

export const DEFAULT_QUEUE_QUERY: NormalizedQueueQuery = {
  page: 1,
  pageSize: 15,
  search: '',
  status: 'all',
  templateKey: 'all',
  assignee: 'all',
  sla: 'all',
  sortBy: 'createdAt',
  sortDir: 'desc',
};

const ALLOWED_PAGE_SIZES = new Set([10, 15, 25, 50]);

export function parseQueueSearchParams(params: URLSearchParams): NormalizedQueueQuery {
  const rawPage = Number.parseInt(params.get('page') ?? '', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : DEFAULT_QUEUE_QUERY.page;

  const rawPageSize = Number.parseInt(params.get('pageSize') ?? '', 10);
  const pageSize = ALLOWED_PAGE_SIZES.has(rawPageSize) ? rawPageSize : DEFAULT_QUEUE_QUERY.pageSize;

  const rawStatus = params.get('status');
  const statusParsed = rawStatus && rawStatus !== 'all' ? caseStatusSchema.safeParse(rawStatus) : null;
  const status: CaseStatus | 'all' = statusParsed?.success ? statusParsed.data : 'all';

  const rawSla = params.get('sla');
  const slaParsed = rawSla && rawSla !== 'all' ? slaHealthSchema.safeParse(rawSla) : null;
  const sla: SlaHealth | 'all' = slaParsed?.success ? slaParsed.data : 'all';

  const sortByParsed = caseSortFieldSchema.safeParse(params.get('sortBy'));
  const sortDirParsed = sortDirectionSchema.safeParse(params.get('sortDir'));

  return {
    page,
    pageSize,
    search: params.get('search') ?? '',
    status,
    templateKey: params.get('templateKey') || 'all',
    assignee: params.get('assignee') || 'all',
    sla,
    sortBy: sortByParsed.success ? sortByParsed.data : DEFAULT_QUEUE_QUERY.sortBy,
    sortDir: sortDirParsed.success ? sortDirParsed.data : DEFAULT_QUEUE_QUERY.sortDir,
  };
}

export function serializeQueueSearchParams(query: NormalizedQueueQuery): URLSearchParams {
  const next = new URLSearchParams();

  if (query.page !== DEFAULT_QUEUE_QUERY.page) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_QUEUE_QUERY.pageSize) next.set('pageSize', String(query.pageSize));
  if (query.search.trim()) next.set('search', query.search.trim());
  if (query.status !== 'all') next.set('status', query.status);
  if (query.templateKey !== 'all') next.set('templateKey', query.templateKey);
  if (query.assignee !== 'all') next.set('assignee', query.assignee);
  if (query.sla !== 'all') next.set('sla', query.sla);
  if (query.sortBy !== DEFAULT_QUEUE_QUERY.sortBy) next.set('sortBy', query.sortBy);
  if (query.sortDir !== DEFAULT_QUEUE_QUERY.sortDir) next.set('sortDir', query.sortDir);

  return next;
}

export function hasActiveQueueFilters(query: NormalizedQueueQuery): boolean {
  return (
    query.search.trim().length > 0 ||
    query.status !== 'all' ||
    query.templateKey !== 'all' ||
    query.assignee !== 'all' ||
    query.sla !== 'all'
  );
}

export function toCaseListQuery(query: NormalizedQueueQuery): CaseListQuery {
  return {
    page: query.page,
    pageSize: query.pageSize,
    search: query.search.trim() || undefined,
    status: query.status,
    templateKey: query.templateKey,
    assignee: query.assignee,
    sla: query.sla,
    sortBy: query.sortBy,
    sortDir: query.sortDir,
  };
}
