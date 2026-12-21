import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { assertUnreachable, type CaseStatus, type UpdateDispositionRequest } from '@shared/domain/types';
import { useAppDispatch } from '@shared/state/hooks';
import {
  createToastId,
  enqueueToast,
  registerToastAction,
} from '@shared/state/toastSlice';
import { useOptimisticDisposition } from '../hooks/useOptimisticDisposition';

const MAX_NOTE_LENGTH = 1000;

const dispositionFormSchema = z
  .object({
    decision: z.enum(['approve', 'reject', 'request-info']),
    note: z.string().max(MAX_NOTE_LENGTH, `Maximum ${MAX_NOTE_LENGTH} characters allowed.`),
  })
  .superRefine((val, ctx) => {
    const trimmed = val.note.trim();
    if (val.decision === 'reject' && trimmed.length < 10) {
      ctx.addIssue({
        code: 'custom',
        path: ['note'],
        message: 'Provide at least 10 characters explaining the rejection.',
      });
    } else if (val.decision === 'request-info' && trimmed.length < 10) {
      ctx.addIssue({
        code: 'custom',
        path: ['note'],
        message: 'Specify what information is needed (min 10 characters).',
      });
    }
  });

type DispositionFormValues = z.infer<typeof dispositionFormSchema>;

interface DispositionFormProps {
  caseId: string;
  currentStatus: CaseStatus;
}

function mapValuesToRequest(values: DispositionFormValues): UpdateDispositionRequest {
  const trimmed = values.note.trim();
  switch (values.decision) {
    case 'approve':
      return {
        decision: 'approve',
        note: trimmed.length > 0 ? trimmed : undefined,
        reviewer: 'Elena Rostova',
      };
    case 'reject':
      return {
        decision: 'reject',
        reason: trimmed,
        reviewer: 'Elena Rostova',
      };
    case 'request-info':
      return {
        decision: 'request-info',
        reason: trimmed,
        reviewer: 'Elena Rostova',
      };
    default:
      return assertUnreachable(values.decision);
  }
}

function getInitialDecision(status: CaseStatus): DispositionFormValues['decision'] {
  switch (status) {
    case 'rejected':
      return 'reject';
    case 'info-requested':
      return 'request-info';
    case 'open':
    case 'in-review':
    case 'approved':
      return 'approve';
    default:
      return assertUnreachable(status);
  }
}

export function DispositionForm({ caseId, currentStatus }: DispositionFormProps) {
  const dispatch = useAppDispatch();
  const mutation = useOptimisticDisposition(caseId);
  const [serverError, setServerError] = useState<string | null>(null);

  // Avoid fixed useForm<T> generics with Zod v4 + @hookform/resolvers@5.
  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(dispositionFormSchema),
    defaultValues: {
      decision: getInitialDecision(currentStatus),
      note: '',
    },
  });

  const decision = watch('decision');
  const noteValue = watch('note') ?? '';
  const reasonRequired = decision === 'reject' || decision === 'request-info';

  const submitDisposition = (values: DispositionFormValues) => {
    setServerError(null);
    const payload = mapValuesToRequest(values);

    mutation.mutate(payload, {
      onSuccess: () => {
        setServerError(null);
        reset({ decision: values.decision, note: '' });
        dispatch(
          enqueueToast({
            severity: 'success',
            title: 'Disposition saved',
            message: `Case ${caseId} updated.`,
          }),
        );
      },
      onError: (err) => {
        // Keep the reviewer's typed note/reason in RHF so Retry works without retyping.
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to record disposition. Changes were rolled back.';
        setServerError(message);

        const toastId = createToastId();
        registerToastAction(toastId, () => {
          void handleSubmit(submitDisposition)();
        });
        dispatch(
          enqueueToast({
            id: toastId,
            severity: 'error',
            title: 'Disposition rolled back',
            message,
            actionLabel: 'Retry',
          }),
        );
      },
    });
  };

  const onFormSubmit = handleSubmit(submitDisposition);

  return (
    <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.paper' }} className="cs-no-print">
      <Stack component="form" onSubmit={(e) => void onFormSubmit(e)} noValidate spacing={2}>
        <Box>
          <Typography variant="overline" color="text.secondary">
            Reviewer Disposition
          </Typography>
          <Typography variant="h3" component="h2" sx={{ mt: 0.25 }}>
            Record decision
          </Typography>
        </Box>

        <Divider />

        {serverError && (
          <Alert
            severity="error"
            variant="outlined"
            role="alert"
            action={
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                onClick={() => void onFormSubmit()}
                disabled={mutation.isPending}
              >
                Retry
              </Button>
            }
          >
            {serverError} — Status was rolled back and your note was preserved.
          </Alert>
        )}

        <FormControl component="fieldset">
          <FormLabel component="legend" sx={{ fontSize: 'var(--cs-text-xs)', fontWeight: 600, mb: 0.5 }}>
            Decision
          </FormLabel>
          <Controller
            name="decision"
            control={control}
            render={({ field }) => (
              <RadioGroup
                row
                aria-label="Disposition decision"
                value={field.value}
                onChange={(event) => {
                  setServerError(null);
                  field.onChange(event.target.value);
                }}
                sx={{ gap: 1 }}
              >
                <FormControlLabel
                  value="approve"
                  control={<Radio size="small" />}
                  label={<Typography variant="body2">Approve</Typography>}
                />
                <FormControlLabel
                  value="reject"
                  control={<Radio size="small" />}
                  label={<Typography variant="body2">Reject</Typography>}
                />
                <FormControlLabel
                  value="request-info"
                  control={<Radio size="small" />}
                  label={<Typography variant="body2">Request Info</Typography>}
                />
              </RadioGroup>
            )}
          />
        </FormControl>

        <Box>
          <Controller
            name="note"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label={reasonRequired ? 'Reason (required)' : 'Reviewer note (optional)'}
                placeholder={
                  decision === 'reject'
                    ? 'Explain why this request cannot be approved...'
                    : decision === 'request-info'
                      ? 'List the exact missing documentation or details needed...'
                      : 'Optional note recorded in the immutable audit trail...'
                }
                multiline
                minRows={3}
                fullWidth
                required={reasonRequired}
                error={Boolean(errors.note)}
                helperText={
                  errors.note?.message ??
                  (reasonRequired
                    ? 'Minimum 10 characters. Preserved automatically if saving fails.'
                    : 'Recorded alongside the approval event.')
                }
                slotProps={{
                  htmlInput: {
                    maxLength: MAX_NOTE_LENGTH,
                  },
                }}
              />
            )}
          />
          <Typography
            component="p"
            sx={{
              m: 0,
              mt: 0.5,
              textAlign: 'right',
              fontFamily: 'var(--cs-font-mono)',
              fontSize: '0.6875rem',
              fontVariantNumeric: 'tabular-nums',
              color: 'text.secondary',
            }}
          >
            {noteValue.length} / {MAX_NOTE_LENGTH}
          </Typography>
        </Box>

        <Button
          type="submit"
          variant="contained"
          size="small"
          disabled={mutation.isPending}
          fullWidth
        >
          {mutation.isPending ? 'Saving disposition...' : 'Submit disposition'}
        </Button>
      </Stack>
    </Paper>
  );
}
