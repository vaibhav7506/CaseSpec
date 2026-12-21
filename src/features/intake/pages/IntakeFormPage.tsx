import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Form from '@rjsf/mui';
import type { IChangeEvent } from '@rjsf/core';
import type { RJSFSchema } from '@rjsf/utils';
import validator from '@rjsf/validator-ajv8';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';
import { useAppDispatch } from '@app/store';
import { ApiError } from '@shared/api/httpClient';
import { useCreateCase, useTemplateVersions } from '@shared/api/hooks';
import { NotFoundState } from '@shared/components/NotFoundState';
import type { PublishedTemplateVersion, Template } from '@shared/domain/types';
import {
  createToastId,
  enqueueToast,
  registerToastAction,
} from '@shared/state/toastSlice';
import { DraftStatusBadge } from '../components/DraftStatusBadge';
import { ReviewStepSummary } from '../components/ReviewStepSummary';
import { StepperWrapper } from '../components/StepperWrapper';
import { ValidationSummary } from '../components/ValidationSummary';
import { loadInitialDraft, useDraftAutosave } from '../hooks/useDraftAutosave';
import {
  buildCaseSubmissionRequest,
  buildIntakeSteps,
  formatIntakeValidationErrors,
  pruneInactiveConditionalFields,
} from '../schemas/stepDefinitions';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface IntakeFormRunnerProps {
  template: Template;
  publishedVersion: PublishedTemplateVersion;
}

function IntakeFormRunner({ template, publishedVersion }: IntakeFormRunnerProps) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const createCase = useCreateCase();
  const summaryRef = useRef<HTMLDivElement>(null);

  const steps = useMemo(
    () => buildIntakeSteps(template.key, publishedVersion.schema, publishedVersion.uiSchema),
    [template.key, publishedVersion.schema, publishedVersion.uiSchema],
  );

  const stepLabels = useMemo(() => [...steps.map((s) => s.label), 'Review & Submit'], [steps]);
  const reviewStepIndex = steps.length;

  const {
    status: draftStatus,
    scheduleSave,
    clearDraft,
    markCorruptRecovered,
  } = useDraftAutosave({
    templateKey: template.key,
    versionId: publishedVersion.versionId,
  });

  const initialDraftResult = useMemo(
    () => loadInitialDraft(template.key, publishedVersion.versionId),
    [template.key, publishedVersion.versionId],
  );

  const [activeStep, setActiveStep] = useState<number>(() => {
    const saved = initialDraftResult.draft?.activeStep ?? 0;
    return Math.min(Math.max(0, saved), reviewStepIndex);
  });
  const [formData, setFormData] = useState<Record<string, unknown>>(
    () => initialDraftResult.draft?.formData ?? {},
  );
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (initialDraftResult.hadCorruptData) {
      markCorruptRecovered();
    }
  }, [initialDraftResult.hadCorruptData, markCorruptRecovered]);

  const isReviewStep = activeStep === reviewStepIndex;
  const currentStep = !isReviewStep ? steps[activeStep] : undefined;

  const focusValidationSummary = () => {
    window.setTimeout(() => {
      summaryRef.current?.focus();
    }, 0);
  };

  const validateSingleStep = (stepIndex: number, data: Record<string, unknown>): string[] => {
    const step = steps[stepIndex];
    if (!step) return [];
    const pruned = pruneInactiveConditionalFields(template.key, data);
    const result = validator.validateFormData(pruned, step.schema);
    const formatted = formatIntakeValidationErrors(result.errors);
    return Array.from(
      new Set(
        formatted
          .map((err) => err.message ?? err.stack)
          .filter((msg): msg is string => Boolean(msg)),
      ),
    );
  };

  const handleChange = (event: IChangeEvent<Record<string, unknown>, RJSFSchema>) => {
    const incoming = isRecord(event.formData) ? event.formData : {};
    const merged = { ...formData, ...incoming };
    setFormData(merged);
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
    if (submitError) {
      setSubmitError(null);
    }
    scheduleSave(merged, activeStep);
  };

  const handleNext = () => {
    const errors = validateSingleStep(activeStep, formData);
    if (errors.length > 0) {
      setValidationErrors(errors);
      focusValidationSummary();
      return;
    }

    const cleaned = pruneInactiveConditionalFields(template.key, formData);
    setFormData(cleaned);
    setValidationErrors([]);
    const nextStep = Math.min(reviewStepIndex, activeStep + 1);
    setActiveStep(nextStep);
    scheduleSave(cleaned, nextStep);
  };

  const handleBack = () => {
    setValidationErrors([]);
    setSubmitError(null);
    const prevStep = Math.max(0, activeStep - 1);
    setActiveStep(prevStep);
    scheduleSave(formData, prevStep);
  };

  const handleSubmit = useCallback(() => {
    const cleaned = pruneInactiveConditionalFields(template.key, formData);
    const allErrors: string[] = [];
    for (let i = 0; i < steps.length; i += 1) {
      const step = steps[i];
      if (!step) continue;
      const result = validator.validateFormData(cleaned, step.schema);
      const formatted = formatIntakeValidationErrors(result.errors);
      for (const err of formatted) {
        const msg = err.message ?? err.stack;
        if (msg) allErrors.push(msg);
      }
    }

    const uniqueErrors = Array.from(new Set(allErrors));
    if (uniqueErrors.length > 0) {
      setValidationErrors(uniqueErrors);
      focusValidationSummary();
      return;
    }

    setValidationErrors([]);
    setSubmitError(null);

    const requestPayload = buildCaseSubmissionRequest(
      template.key,
      publishedVersion.versionId,
      cleaned,
      template.name,
    );

    createCase.mutate(requestPayload, {
      onSuccess: (created) => {
        // Clear the templateKey:versionId draft only after persistence succeeds.
        clearDraft();
        dispatch(
          enqueueToast({
            severity: 'success',
            title: 'Request submitted',
            message: `Case ${created.id} created.`,
          }),
        );
        void navigate(`/submit/confirmation/${created.id}`);
      },
      onError: (err) => {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to submit request. Your draft has been preserved.';
        setSubmitError(message);

        const toastId = createToastId();
        registerToastAction(toastId, handleSubmit);
        dispatch(
          enqueueToast({
            id: toastId,
            severity: 'error',
            title: 'Submission failed',
            message,
            actionLabel: 'Retry',
          }),
        );
      },
    });
  }, [clearDraft, createCase, dispatch, formData, navigate, publishedVersion.versionId, steps, template.key, template.name]);

  return (
    <Stack spacing={2} sx={{ maxWidth: 880 }}>
      <Box>
        <Typography variant="overline" color="text.secondary">
          Intake / {template.code}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.25 }}>
          <Typography variant="h1">{template.name}</Typography>
          <Chip
            label={`v${publishedVersion.versionNumber}`}
            sx={{ fontFamily: 'var(--cs-font-mono)' }}
          />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {template.description}
        </Typography>
      </Box>

      <Divider />

      <StepperWrapper
        steps={stepLabels}
        activeStep={activeStep}
        stepDescription={
          isReviewStep
            ? 'Review your entries before creating the case record. Submitted values remain bound to this schema version.'
            : (currentStep?.description ?? '')
        }
        isFirstStep={activeStep === 0}
        isLastStep={isReviewStep}
        isSubmitting={createCase.isPending}
        onBack={handleBack}
        onNext={handleNext}
        onSubmit={handleSubmit}
        headerRight={<DraftStatusBadge status={draftStatus} />}
      >
        <ValidationSummary ref={summaryRef} errors={validationErrors} />

        {submitError && (
          <Alert
            severity="error"
            variant="outlined"
            role="alert"
            action={
              <Button color="inherit" size="small" variant="outlined" onClick={handleSubmit}>
                Retry
              </Button>
            }
          >
            {submitError} — Your entries and local draft were preserved.
          </Alert>
        )}

        {isReviewStep ? (
          <ReviewStepSummary
            templateName={template.name}
            versionId={publishedVersion.versionId}
            slaHours={template.slaHours}
            formData={pruneInactiveConditionalFields(template.key, formData)}
          />
        ) : currentStep ? (
          <Box sx={{ '& .MuiGrid-container': { rowGap: 1.5 } }}>
            <Form
              schema={currentStep.schema}
              uiSchema={{
                ...currentStep.uiSchema,
                'ui:submitButtonOptions': { norender: true },
              }}
              formData={formData}
              validator={validator}
              transformErrors={formatIntakeValidationErrors}
              onChange={handleChange}
              noHtml5Validate
              showErrorList={false}
            />
          </Box>
        ) : null}
      </StepperWrapper>

      <Box>
        <Button component={RouterLink} to="/submit" variant="text" size="small">
          Back to template picker
        </Button>
      </Box>
    </Stack>
  );
}

export function IntakeFormPage() {
  const { templateKey } = useParams<{ templateKey: string }>();
  const { data, isPending, isError, error, refetch } = useTemplateVersions(templateKey);

  if (isPending) {
    return (
      <Stack spacing={2} sx={{ maxWidth: 880 }} role="status" aria-label="Loading intake form">
        <Skeleton variant="text" width="40%" height={32} />
        <Skeleton variant="text" width="70%" height={18} />
        <Paper variant="outlined" sx={{ p: 2.5, bgcolor: 'background.paper' }}>
          <Stack spacing={2}>
            <Skeleton variant="rectangular" height={36} />
            <Skeleton variant="rectangular" height={36} />
            <Skeleton variant="rectangular" height={36} />
          </Stack>
        </Paper>
      </Stack>
    );
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <NotFoundState
          code="TEMPLATE_NOT_FOUND"
          title="Unknown intake template"
          description={`No published template matches "${templateKey ?? ''}". Select one of the available templates to submit a request.`}
          primaryLabel="Browse Templates"
          primaryTo="/submit"
          secondaryLabel="Go to Case Queue"
          secondaryTo="/queue"
        />
      );
    }

    return (
      <Alert
        severity="error"
        variant="outlined"
        role="alert"
        sx={{ maxWidth: 680 }}
        action={
          <Button color="inherit" size="small" variant="outlined" onClick={() => void refetch()}>
            Retry
          </Button>
        }
      >
        Failed to load template schema: {error.message}
      </Alert>
    );
  }

  const publishedVersion = data.versions.find(
    (ver): ver is PublishedTemplateVersion =>
      ver.status === 'published' && ver.versionId === data.template.activeVersionId,
  ) ?? data.versions.find((ver): ver is PublishedTemplateVersion => ver.status === 'published');

  if (!publishedVersion) {
    return (
      <NotFoundState
        code="VERSION_NOT_FOUND"
        title="No published version available"
        description={`Template "${data.template.name}" does not have a published version yet.`}
        primaryLabel="Browse Templates"
        primaryTo="/submit"
        secondaryLabel="Go to Case Queue"
        secondaryTo="/queue"
      />
    );
  }

  return (
    <IntakeFormRunner
      key={`${data.template.key}:${publishedVersion.versionId}`}
      template={data.template}
      publishedVersion={publishedVersion}
    />
  );
}
