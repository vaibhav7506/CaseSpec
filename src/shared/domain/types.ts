import { z } from 'zod';

export const TEMPLATE_KEYS = [
  'it-hardware-exception',
  'insurance-reimbursement',
  'vendor-security-review',
] as const;

export type TemplateKey = string;

export type CaseStatus = 'open' | 'in-review' | 'info-requested' | 'approved' | 'rejected';

export type SlaHealth = 'healthy' | 'at-risk' | 'breached';

export type CaseSortField = 'createdAt' | 'slaDueAt' | 'caseId' | 'status' | 'applicantName';
export type SortDirection = 'asc' | 'desc';

export type AuditEventType =
  | 'case-created'
  | 'assigned'
  | 'approved'
  | 'rejected'
  | 'info-requested'
  | 'bulk-approved'
  | 'bulk-assigned';

export const caseStatusSchema = z.enum([
  'open',
  'in-review',
  'info-requested',
  'approved',
  'rejected',
]);

export const slaHealthSchema = z.enum(['healthy', 'at-risk', 'breached']);

export const caseSortFieldSchema = z.enum([
  'createdAt',
  'slaDueAt',
  'caseId',
  'status',
  'applicantName',
]);

export const sortDirectionSchema = z.enum(['asc', 'desc']);

export const auditEventTypeSchema = z.enum([
  'case-created',
  'assigned',
  'approved',
  'rejected',
  'info-requested',
  'bulk-approved',
  'bulk-assigned',
]);

export const jsonObjectSchema = z.record(z.string(), z.unknown());

export const auditEventSchema = z.object({
  id: z.string().min(1),
  type: auditEventTypeSchema,
  actor: z.string().min(1),
  actorRole: z.string().min(1),
  timestamp: z.string().datetime(),
  summary: z.string().min(1),
  note: z.string().optional(),
});

export type AuditEvent = z.infer<typeof auditEventSchema>;

export const dispositionApproveSchema = z.object({
  decision: z.literal('approve'),
  note: z.string().max(1000).optional(),
});

export const dispositionRejectSchema = z.object({
  decision: z.literal('reject'),
  reason: z.string().trim().min(10, 'Provide at least 10 characters explaining the rejection.').max(1000),
});

export const dispositionRequestInfoSchema = z.object({
  decision: z.literal('request-info'),
  reason: z.string().trim().min(10, 'Specify what information is needed (min 10 characters).').max(1000),
});

export const dispositionInputSchema = z.discriminatedUnion('decision', [
  dispositionApproveSchema,
  dispositionRejectSchema,
  dispositionRequestInfoSchema,
]);

export type DispositionInput = z.infer<typeof dispositionInputSchema>;

export const dispositionRecordSchema = z.object({
  decision: z.enum(['approve', 'reject', 'request-info']),
  reviewer: z.string().min(1),
  decidedAt: z.string().datetime(),
  note: z.string().optional(),
  reason: z.string().optional(),
});

export type DispositionRecord = z.infer<typeof dispositionRecordSchema>;

export const templateVersionBaseSchema = z.object({
  versionId: z.string().min(1),
  versionNumber: z.number().int().positive(),
  templateKey: z.string().min(1),
  schema: jsonObjectSchema,
  uiSchema: jsonObjectSchema,
  changeSummary: z.string().min(1),
  author: z.string().min(1),
  updatedAt: z.string().datetime(),
});

export const draftTemplateVersionSchema = templateVersionBaseSchema.extend({
  status: z.literal('draft'),
});

export const publishedTemplateVersionSchema = templateVersionBaseSchema.extend({
  status: z.literal('published'),
  publishedAt: z.string().datetime(),
});

export const templateVersionSchema = z.discriminatedUnion('status', [
  draftTemplateVersionSchema,
  publishedTemplateVersionSchema,
]);

export type DraftTemplateVersion = z.infer<typeof draftTemplateVersionSchema>;
export type PublishedTemplateVersion = z.infer<typeof publishedTemplateVersionSchema>;
export type TemplateVersion = z.infer<typeof templateVersionSchema>;

export const templateSchema = z.object({
  key: z.string().min(1),
  code: z.string().min(2).max(4),
  name: z.string().min(1),
  category: z.string().min(1),
  ownerTeam: z.string().min(1),
  description: z.string().min(1),
  slaHours: z.number().int().positive(),
  activeVersionId: z.string().min(1),
  updatedAt: z.string().datetime(),
});

export type Template = z.infer<typeof templateSchema>;

export const caseRecordSchema = z.object({
  id: z.string().min(1),
  templateKey: z.string().min(1),
  versionId: z.string().min(1),
  title: z.string().min(1),
  applicantName: z.string().min(1),
  applicantEmail: z.string().email(),
  department: z.string().min(1),
  assignee: z.string().nullable(),
  status: caseStatusSchema,
  amountUsd: z.number().nonnegative().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  slaDueAt: z.string().datetime(),
  slaHours: z.number().int().positive(),
  data: jsonObjectSchema,
  disposition: dispositionRecordSchema.nullable(),
  auditTrail: z.array(auditEventSchema).min(1),
});

export type CaseRecord = z.infer<typeof caseRecordSchema>;

export const createCaseRequestSchema = z.object({
  templateKey: z.string().min(1),
  versionId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  applicantName: z.string().trim().min(2).max(120),
  applicantEmail: z.string().trim().email(),
  department: z.string().trim().min(2).max(80),
  amountUsd: z.number().nonnegative().nullable().optional(),
  data: jsonObjectSchema,
});

export type CreateCaseRequest = z.infer<typeof createCaseRequestSchema>;

export const updateDispositionRequestSchema = dispositionInputSchema.and(
  z.object({
    reviewer: z.string().trim().min(2).max(120).optional(),
  }),
);

export type UpdateDispositionRequest = z.infer<typeof updateDispositionRequestSchema>;

export const bulkCaseActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('approve'),
    caseIds: z.array(z.string().min(1)).min(1),
    actor: z.string().trim().min(2).optional(),
    note: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal('assign'),
    caseIds: z.array(z.string().min(1)).min(1),
    assignee: z.string().trim().min(2),
    actor: z.string().trim().min(2).optional(),
  }),
]);

export type BulkCaseActionRequest = z.infer<typeof bulkCaseActionSchema>;

export const saveDraftRequestSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(5).max(500).optional(),
  ownerTeam: z.string().trim().min(2).max(100).optional(),
  schema: jsonObjectSchema,
  uiSchema: jsonObjectSchema,
  changeSummary: z.string().trim().min(1).max(240).optional(),
  author: z.string().trim().min(2).max(120).optional(),
});

export type SaveDraftRequest = z.infer<typeof saveDraftRequestSchema>;

export const publishVersionRequestSchema = z.object({
  changeSummary: z.string().trim().min(3).max(240),
  author: z.string().trim().min(2).max(120).optional(),
});

export type PublishVersionRequest = z.infer<typeof publishVersionRequestSchema>;

export interface ApiErrorBody {
  code:
    | 'INVALID_PAYLOAD'
    | 'CASE_NOT_FOUND'
    | 'TEMPLATE_NOT_FOUND'
    | 'VERSION_NOT_FOUND'
    | 'VERSION_IMMUTABLE'
    | 'FORCED_SERVER_ERROR'
    | 'NO_DRAFT_TO_PUBLISH';
  message: string;
  details?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CaseListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: CaseStatus | 'all';
  templateKey?: string | 'all';
  assignee?: string | 'all' | 'unassigned';
  sla?: SlaHealth | 'all';
  sortBy?: CaseSortField;
  sortDir?: SortDirection;
}

export interface TemplateSummary extends Template {
  latestPublishedVersion: PublishedTemplateVersion;
  hasDraft: boolean;
  versionCount: number;
}

export interface MockDbSnapshot {
  schemaVersion: 1;
  seededAt: string;
  templates: Template[];
  versions: TemplateVersion[];
  cases: CaseRecord[];
}

export const mockDbSnapshotSchema = z.object({
  schemaVersion: z.literal(1),
  seededAt: z.string().datetime(),
  templates: z.array(templateSchema),
  versions: z.array(templateVersionSchema),
  cases: z.array(caseRecordSchema),
});

export function assertUnreachable(value: never): never {
  throw new Error(`Unhandled discriminated union value: ${JSON.stringify(value)}`);
}
