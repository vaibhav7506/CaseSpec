import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  caseRecordSchema,
  draftTemplateVersionSchema,
  publishedTemplateVersionSchema,
  templateSchema,
  templateVersionSchema,
  type BulkCaseActionRequest,
  type CaseListQuery,
  type CaseRecord,
  type CreateCaseRequest,
  type PaginatedResponse,
  type PublishVersionRequest,
  type SaveDraftRequest,
  type Template,
  type TemplateSummary,
  type TemplateVersion,
  type UpdateDispositionRequest,
} from '@shared/domain/types';
import { apiRequest } from './httpClient';
import { queryKeys } from './queryKeys';

const paginatedCasesSchema = z.object({
  items: z.array(caseRecordSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
});

const templateSummarySchema = templateSchema.extend({
  latestPublishedVersion: publishedTemplateVersionSchema,
  hasDraft: z.boolean(),
  versionCount: z.number().int().nonnegative(),
});

const templateVersionsResponseSchema = z.object({
  template: templateSchema,
  versions: z.array(templateVersionSchema),
});

const bulkCaseActionResponseSchema = z.object({
  updated: z.array(caseRecordSchema),
  missingIds: z.array(z.string()),
});

export function buildCaseListSearchParams(query: CaseListQuery): string {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.status && query.status !== 'all') params.set('status', query.status);
  if (query.templateKey && query.templateKey !== 'all') params.set('templateKey', query.templateKey);
  if (query.assignee && query.assignee !== 'all') params.set('assignee', query.assignee);
  if (query.sla && query.sla !== 'all') params.set('sla', query.sla);
  if (query.sortBy) params.set('sortBy', query.sortBy);
  if (query.sortDir) params.set('sortDir', query.sortDir);
  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

export function fetchCases(
  query: CaseListQuery,
  signal?: AbortSignal,
): Promise<PaginatedResponse<CaseRecord>> {
  return apiRequest(`/api/cases${buildCaseListSearchParams(query)}`, {
    signal,
    schema: paginatedCasesSchema,
  });
}

export function fetchCaseById(id: string, signal?: AbortSignal): Promise<CaseRecord> {
  return apiRequest(`/api/cases/${encodeURIComponent(id)}`, {
    signal,
    schema: caseRecordSchema,
  });
}

export function fetchTemplates(signal?: AbortSignal): Promise<TemplateSummary[]> {
  return apiRequest('/api/templates', {
    signal,
    schema: z.array(templateSummarySchema),
  });
}

export function fetchTemplateVersions(
  templateKey: string,
  signal?: AbortSignal,
): Promise<{ template: Template; versions: TemplateVersion[] }> {
  return apiRequest(`/api/templates/${encodeURIComponent(templateKey)}/versions`, {
    signal,
    schema: templateVersionsResponseSchema,
  });
}

export function useCases(query: CaseListQuery) {
  return useQuery({
    queryKey: queryKeys.cases.list(query),
    queryFn: ({ signal }) => fetchCases(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCase(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.cases.detail(id ?? ''),
    queryFn: ({ signal }) => fetchCaseById(id ?? '', signal),
    enabled: Boolean(id),
  });
}

export function useTemplates() {
  return useQuery({
    queryKey: queryKeys.templates.lists(),
    queryFn: ({ signal }) => fetchTemplates(signal),
    staleTime: 60_000,
  });
}

export function useTemplateVersions(templateKey: string | undefined) {
  return useQuery({
    queryKey: queryKeys.templates.versions(templateKey ?? ''),
    queryFn: ({ signal }) => fetchTemplateVersions(templateKey ?? '', signal),
    enabled: Boolean(templateKey),
  });
}

export function useCreateCase() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCaseRequest) =>
      apiRequest('/api/cases', {
        method: 'POST',
        body: payload,
        schema: caseRecordSchema,
      }),
    onSuccess: (created) => {
      client.setQueryData(queryKeys.cases.detail(created.id), created);
      void client.invalidateQueries({ queryKey: queryKeys.cases.lists() });
    },
  });
}

export function useUpdateDisposition(caseId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateDispositionRequest) =>
      apiRequest(`/api/cases/${encodeURIComponent(caseId)}/disposition`, {
        method: 'PATCH',
        body: payload,
        schema: caseRecordSchema,
      }),
    onSuccess: (updated) => {
      client.setQueryData(queryKeys.cases.detail(caseId), updated);
      void client.invalidateQueries({ queryKey: queryKeys.cases.lists() });
    },
  });
}

export function useBulkCaseAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: BulkCaseActionRequest) =>
      apiRequest('/api/cases/bulk', {
        method: 'POST',
        body: payload,
        schema: bulkCaseActionResponseSchema,
      }),
    onSuccess: (result) => {
      for (const updated of result.updated) {
        client.setQueryData(queryKeys.cases.detail(updated.id), updated);
      }
      void client.invalidateQueries({ queryKey: queryKeys.cases.lists() });
    },
  });
}

export function useSaveTemplateDraft(templateKey: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveDraftRequest) =>
      apiRequest(`/api/templates/${encodeURIComponent(templateKey)}/draft`, {
        method: 'PUT',
        body: payload,
        schema: draftTemplateVersionSchema,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.templates.all });
    },
  });
}

export function usePublishTemplateVersion(templateKey: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: PublishVersionRequest) =>
      apiRequest(`/api/templates/${encodeURIComponent(templateKey)}/publish`, {
        method: 'POST',
        body: payload,
        schema: publishedTemplateVersionSchema,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.templates.all });
    },
  });
}
