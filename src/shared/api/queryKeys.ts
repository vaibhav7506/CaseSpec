import type { CaseListQuery } from '@shared/domain/types';

function normalizeCaseListQuery(query: CaseListQuery): Required<CaseListQuery> {
  return {
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 15,
    search: (query.search ?? '').trim(),
    status: query.status ?? 'all',
    templateKey: query.templateKey ?? 'all',
    assignee: query.assignee ?? 'all',
    sla: query.sla ?? 'all',
    sortBy: query.sortBy ?? 'createdAt',
    sortDir: query.sortDir ?? 'desc',
  };
}

export const queryKeys = {
  cases: {
    all: ['cases'] as const,
    lists: () => [...queryKeys.cases.all, 'list'] as const,
    list: (query: CaseListQuery) => [...queryKeys.cases.lists(), normalizeCaseListQuery(query)] as const,
    details: () => [...queryKeys.cases.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.cases.details(), id] as const,
  },
  templates: {
    all: ['templates'] as const,
    lists: () => [...queryKeys.templates.all, 'list'] as const,
    versions: (templateKey: string) => [...queryKeys.templates.all, 'versions', templateKey] as const,
  },
} as const;
