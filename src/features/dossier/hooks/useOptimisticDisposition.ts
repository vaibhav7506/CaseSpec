import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@shared/api/httpClient';
import { queryKeys } from '@shared/api/queryKeys';
import {
  assertUnreachable,
  caseRecordSchema,
  type CaseRecord,
  type CaseStatus,
  type UpdateDispositionRequest,
} from '@shared/domain/types';

function mapDecisionToOptimisticFields(input: UpdateDispositionRequest): {
  status: CaseStatus;
  eventType: CaseRecord['auditTrail'][number]['type'];
  summary: string;
  noteOrReason?: string;
} {
  const reviewer = input.reviewer ?? 'Elena Rostova';
  switch (input.decision) {
    case 'approve':
      return {
        status: 'approved',
        eventType: 'approved',
        summary: `Approved by ${reviewer} (pending confirmation).`,
        noteOrReason: input.note,
      };
    case 'reject':
      return {
        status: 'rejected',
        eventType: 'rejected',
        summary: `Rejected by ${reviewer} (pending confirmation).`,
        noteOrReason: input.reason,
      };
    case 'request-info':
      return {
        status: 'info-requested',
        eventType: 'info-requested',
        summary: `Information requested by ${reviewer} (pending confirmation).`,
        noteOrReason: input.reason,
      };
    default:
      return assertUnreachable(input);
  }
}

interface OptimisticContext {
  previousCase: CaseRecord | undefined;
}

export function useOptimisticDisposition(caseId: string) {
  const queryClient = useQueryClient();
  const detailKey = queryKeys.cases.detail(caseId);

  return useMutation<CaseRecord, Error, UpdateDispositionRequest, OptimisticContext>({
    mutationFn: (payload) =>
      apiRequest(`/api/cases/${encodeURIComponent(caseId)}/disposition`, {
        method: 'PATCH',
        body: payload,
        schema: caseRecordSchema,
      }),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: detailKey });
      const previousCase = queryClient.getQueryData<CaseRecord>(detailKey);

      if (previousCase) {
        const mapped = mapDecisionToOptimisticFields(payload);
        const nowIso = new Date().toISOString();
        const reviewer = payload.reviewer ?? 'Elena Rostova';

        const optimisticCase: CaseRecord = {
          ...previousCase,
          status: mapped.status,
          assignee: previousCase.assignee ?? reviewer,
          updatedAt: nowIso,
          disposition:
            payload.decision === 'approve'
              ? { decision: 'approve', reviewer, decidedAt: nowIso, note: payload.note }
              : { decision: payload.decision, reviewer, decidedAt: nowIso, reason: payload.reason },
          auditTrail: [
            ...previousCase.auditTrail,
            {
              id: `${previousCase.id}-optimistic-${Date.now()}`,
              type: mapped.eventType,
              actor: reviewer,
              actorRole: 'Reviewer',
              timestamp: nowIso,
              summary: mapped.summary,
              note: mapped.noteOrReason,
            },
          ],
        };

        queryClient.setQueryData(detailKey, optimisticCase);
      }

      return { previousCase };
    },
    onError: (_error, _variables, context) => {
      // Restore the exact pre-mutation cache snapshot on failure.
      if (context?.previousCase) {
        queryClient.setQueryData(detailKey, context.previousCase);
      }
    },
    onSuccess: (updatedCase) => {
      queryClient.setQueryData(detailKey, updatedCase);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: detailKey });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.lists() });
    },
  });
}
