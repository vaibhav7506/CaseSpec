import { useState } from 'react';
import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '@shared/state/hooks';
import { useBulkCaseAction } from '@shared/api/hooks';
import {
  createToastId,
  enqueueToast,
  registerToastAction,
} from '@shared/state/toastSlice';
import { clearSelection } from '../state/selectionSlice';
import { QUEUE_REVIEWERS } from '../utils/reviewers';

export function BulkActionBar() {
  const dispatch = useAppDispatch();
  const selectedIds = useAppSelector((state) => state.queueSelection.selectedIds);
  const bulkAction = useBulkCaseAction();
  const [assignee, setAssignee] = useState<string>(QUEUE_REVIEWERS[0]);

  if (selectedIds.length === 0) return null;

  const handleBulkApprove = () => {
    const ids = [...selectedIds];
    bulkAction.mutate(
      { action: 'approve', caseIds: ids, actor: 'Elena Rostova' },
      {
        onSuccess: (result) => {
          dispatch(clearSelection());
          dispatch(
            enqueueToast({
              severity: 'success',
              title: 'Bulk approve completed',
              message: `Approved ${result.updated.length} ${result.updated.length === 1 ? 'case' : 'cases'}.`,
            }),
          );
        },
        onError: (err) => {
          // Preserve selection in RTK so Retry works without re-selecting rows.
          const message = err instanceof Error ? err.message : 'Unable to approve selected cases.';
          const toastId = createToastId();
          registerToastAction(toastId, handleBulkApprove);
          dispatch(
            enqueueToast({
              id: toastId,
              severity: 'error',
              title: 'Bulk approve failed',
              message,
              actionLabel: 'Retry',
            }),
          );
        },
      },
    );
  };

  const handleBulkAssign = () => {
    const ids = [...selectedIds];
    bulkAction.mutate(
      { action: 'assign', caseIds: ids, assignee, actor: 'Elena Rostova' },
      {
        onSuccess: (result) => {
          dispatch(clearSelection());
          dispatch(
            enqueueToast({
              severity: 'success',
              title: 'Bulk assign completed',
              message: `Assigned ${result.updated.length} ${result.updated.length === 1 ? 'case' : 'cases'} to ${assignee}.`,
            }),
          );
        },
        onError: (err) => {
          const message = err instanceof Error ? err.message : 'Unable to assign selected cases.';
          const toastId = createToastId();
          registerToastAction(toastId, handleBulkAssign);
          dispatch(
            enqueueToast({
              id: toastId,
              severity: 'error',
              title: 'Bulk assign failed',
              message,
              actionLabel: 'Retry',
            }),
          );
        },
      },
    );
  };

  return (
    <Paper
      variant="outlined"
      role="region"
      aria-label="Bulk case actions"
      sx={{
        px: 1.5,
        py: 1,
        bgcolor: 'var(--cs-accent-subtle)',
        borderColor: 'var(--cs-accent-border)',
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.25}
        alignItems={{ xs: 'stretch', md: 'center' }}
        justifyContent="space-between"
      >
        <Typography
          variant="subtitle2"
          sx={{ fontVariantNumeric: 'tabular-nums', color: 'text.primary' }}
        >
          {selectedIds.length} {selectedIds.length === 1 ? 'case' : 'cases'} selected
        </Typography>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          alignItems={{ xs: 'stretch', sm: 'center' }}
        >
          <Button
            variant="contained"
            size="small"
            onClick={handleBulkApprove}
            disabled={bulkAction.isPending}
          >
            {bulkAction.isPending ? 'Working...' : 'Bulk Approve'}
          </Button>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel id="bulk-assign-reviewer-label">Reviewer</InputLabel>
            <Select
              labelId="bulk-assign-reviewer-label"
              label="Reviewer"
              value={assignee}
              disabled={bulkAction.isPending}
              onChange={(event) => setAssignee(event.target.value)}
            >
              {QUEUE_REVIEWERS.map((name) => (
                <MenuItem key={name} value={name}>
                  {name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Button
            variant="outlined"
            size="small"
            onClick={handleBulkAssign}
            disabled={bulkAction.isPending}
          >
            Bulk Assign
          </Button>

          <Button
            variant="text"
            size="small"
            onClick={() => dispatch(clearSelection())}
            disabled={bulkAction.isPending}
          >
            Clear Selection
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
