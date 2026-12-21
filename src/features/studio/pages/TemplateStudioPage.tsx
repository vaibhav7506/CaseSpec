import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  usePublishTemplateVersion,
  useSaveTemplateDraft,
  useTemplateVersions,
  useTemplates,
} from '@shared/api/hooks';
import type { DraftTemplateVersion, PublishedTemplateVersion } from '@shared/domain/types';
import { useAppDispatch, useAppSelector } from '@shared/state/hooks';
import {
  createToastId,
  enqueueToast,
  registerToastAction,
} from '@shared/state/toastSlice';
import { LivePreview } from '../components/LivePreview';
import { MetadataForm, type StudioMetadataValues } from '../components/MetadataForm';
import { SchemaEditor } from '../components/SchemaEditor';
import { SplitPaneResizer } from '../components/SplitPaneResizer';
import {
  initializeEditor,
  markEditorClean,
  pushEditorSnapshot,
  redoEditor,
  undoEditor,
} from '../state/studioHistorySlice';
import { parseJsonObject, safeFormatJson } from '../utils/schemaHelpers';

export function TemplateStudioPage() {
  const dispatch = useAppDispatch();
  const splitContainerRef = useRef<HTMLDivElement>(null);

  const templatesQuery = useTemplates();
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [leftWidthPct, setLeftWidthPct] = useState<number>(52);
  const [changeSummary, setChangeSummary] = useState<string>('Updated schema fields and validation rules.');
  const [actionError, setActionError] = useState<string | null>(null);
  const [metadataState, setMetadataState] = useState<{
    values: StudioMetadataValues;
    isValid: boolean;
  } | null>(null);

  // Track which template version was last seeded into RTK history to avoid clobbering unsaved edits.
  const seededSourceRef = useRef<string>('');

  useEffect(() => {
    if (!selectedKey && templatesQuery.data && templatesQuery.data.length > 0) {
      setSelectedKey(templatesQuery.data[0]!.key);
    }
  }, [selectedKey, templatesQuery.data]);

  const versionsQuery = useTemplateVersions(selectedKey || undefined);
  const saveDraftMutation = useSaveTemplateDraft(selectedKey);
  const publishMutation = usePublishTemplateVersion(selectedKey);

  const history = useAppSelector((state) => state.studioHistory);

  const activeDraft = versionsQuery.data?.versions.find(
    (ver): ver is DraftTemplateVersion => ver.status === 'draft',
  );
  const publishedVersions = useMemo(
    () =>
      (versionsQuery.data?.versions ?? []).filter(
        (ver): ver is PublishedTemplateVersion => ver.status === 'published',
      ),
    [versionsQuery.data?.versions],
  );
  const latestPublished = publishedVersions[0];
  const nextVersionNumber = (latestPublished?.versionNumber ?? 0) + 1;

  useEffect(() => {
    const template = versionsQuery.data?.template;
    const source = activeDraft ?? latestPublished;
    if (!template || !source) return;
    const sourceToken = `${template.key}:${source.versionId}`;
    if (seededSourceRef.current === sourceToken) return;
    seededSourceRef.current = sourceToken;
    dispatch(
      initializeEditor({
        schemaText: safeFormatJson(source.schema),
        uiSchemaText: safeFormatJson(source.uiSchema),
      }),
    );
  }, [activeDraft, dispatch, latestPublished, versionsQuery.data?.template]);

  const schemaText = history.present?.schemaText ?? '';
  const uiSchemaText = history.present?.uiSchemaText ?? '';

  const schemaParse = useMemo(() => parseJsonObject(schemaText), [schemaText]);
  const uiSchemaParse = useMemo(() => parseJsonObject(uiSchemaText), [uiSchemaText]);

  const handleMetadataChange = useCallback(
    (values: StudioMetadataValues, isValid: boolean) => {
      setMetadataState({ values, isValid });
    },
    [],
  );

  const handleSaveDraft = () => {
    if (!selectedKey || !schemaParse.ok || !uiSchemaParse.ok) return;
    setActionError(null);

    saveDraftMutation.mutate(
      {
        name: metadataState?.isValid ? metadataState.values.name : undefined,
        ownerTeam: metadataState?.isValid ? metadataState.values.ownerTeam : undefined,
        description: metadataState?.isValid ? metadataState.values.description : undefined,
        schema: schemaParse.value,
        uiSchema: uiSchemaParse.value,
        changeSummary: changeSummary.trim() || `Draft updates for v${nextVersionNumber}.`,
        author: 'Elena Rostova',
      },
      {
        onSuccess: (saved) => {
          dispatch(markEditorClean());
          seededSourceRef.current = `${selectedKey}:${saved.versionId}`;
          dispatch(
            enqueueToast({
              severity: 'success',
              title: 'Draft saved',
              message: `Saved draft ${saved.versionId}. Existing published versions remain unchanged.`,
            }),
          );
        },
        onError: (err) => {
          const message = err instanceof Error ? err.message : 'Unable to save draft.';
          setActionError(message);
          const toastId = createToastId();
          registerToastAction(toastId, handleSaveDraft);
          dispatch(
            enqueueToast({
              id: toastId,
              severity: 'error',
              title: 'Save draft failed',
              message,
              actionLabel: 'Retry',
            }),
          );
        },
      },
    );
  };

  const handlePublish = () => {
    if (!selectedKey || !activeDraft) return;
    setActionError(null);

    publishMutation.mutate(
      {
        changeSummary: changeSummary.trim() || `Published v${nextVersionNumber}.`,
        author: 'Elena Rostova',
      },
      {
        onSuccess: (published) => {
          dispatch(markEditorClean());
          seededSourceRef.current = `${selectedKey}:${published.versionId}`;
          dispatch(
            enqueueToast({
              severity: 'success',
              title: `Published v${published.versionNumber}`,
              message: `Existing cases remain bound to their original schema versions.`,
            }),
          );
        },
        onError: (err) => {
          const message = err instanceof Error ? err.message : 'Unable to publish version.';
          setActionError(message);
          const toastId = createToastId();
          registerToastAction(toastId, handlePublish);
          dispatch(
            enqueueToast({
              id: toastId,
              severity: 'error',
              title: 'Publish failed',
              message,
              actionLabel: 'Retry',
            }),
          );
        },
      },
    );
  };

  const canSaveDraft =
    Boolean(selectedKey) &&
    schemaParse.ok &&
    uiSchemaParse.ok &&
    (metadataState?.isValid ?? true) &&
    !saveDraftMutation.isPending;

  const canPublish =
    Boolean(activeDraft) &&
    !history.isDirty &&
    changeSummary.trim().length >= 3 &&
    !publishMutation.isPending;

  if (templatesQuery.isPending) {
    return (
      <Stack spacing={2} role="status" aria-label="Loading Template Studio">
        <Skeleton variant="text" width="32%" height={34} />
        <Skeleton variant="rectangular" height={120} />
        <Skeleton variant="rectangular" height={340} />
      </Stack>
    );
  }

  if (templatesQuery.isError) {
    return (
      <Alert
        severity="error"
        variant="outlined"
        role="alert"
        action={
          <Button
            color="inherit"
            size="small"
            variant="outlined"
            onClick={() => void templatesQuery.refetch()}
          >
            Retry
          </Button>
        }
      >
        Failed to load templates: {templatesQuery.error.message}
      </Alert>
    );
  }

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'flex-end' }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary">
            Administration
          </Typography>
          <Typography variant="h1" sx={{ mt: 0.25 }}>
            Template Studio
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Edit drafts safely with live RJSF preview and publish immutable new schema versions.
          </Typography>
        </Box>

        <FormControl size="small" sx={{ minWidth: 260 }}>
          <InputLabel id="studio-template-select-label">Template</InputLabel>
          <Select
            labelId="studio-template-select-label"
            label="Template"
            value={selectedKey}
            onChange={(event) => {
              seededSourceRef.current = '';
              setActionError(null);
              setSelectedKey(event.target.value);
            }}
          >
            {(templatesQuery.data ?? []).map((tpl) => (
              <MenuItem key={tpl.key} value={tpl.key}>
                {tpl.name} ({tpl.code})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      <Divider />

      <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'background.paper' }}>
        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', lg: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
              Versions:
            </Typography>
            {activeDraft && (
              <Chip
                label={`draft v${activeDraft.versionNumber}`}
                sx={{
                  fontFamily: 'var(--cs-font-mono)',
                  color: 'var(--cs-status-at-risk-fg)',
                  bgcolor: 'var(--cs-status-at-risk-bg)',
                  borderColor: 'var(--cs-status-at-risk-border)',
                }}
              />
            )}
            {publishedVersions.map((ver) => (
              <Chip
                key={ver.versionId}
                label={`v${ver.versionNumber} published`}
                sx={{ fontFamily: 'var(--cs-font-mono)' }}
              />
            ))}
            {history.isDirty && (
              <Chip
                label="Unsaved changes"
                sx={{
                  color: 'var(--cs-accent)',
                  bgcolor: 'var(--cs-accent-subtle)',
                  borderColor: 'var(--cs-accent-border)',
                }}
              />
            )}
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            alignItems={{ xs: 'stretch', sm: 'center' }}
          >
            <TextField
              label="Change summary"
              value={changeSummary}
              onChange={(event) => setChangeSummary(event.target.value)}
              sx={{ minWidth: { sm: 260 } }}
            />
            <Button
              variant="outlined"
              size="small"
              disabled={!canSaveDraft}
              onClick={handleSaveDraft}
            >
              {saveDraftMutation.isPending ? 'Saving...' : 'Save draft'}
            </Button>
            <Button
              variant="contained"
              size="small"
              disabled={!canPublish}
              onClick={handlePublish}
            >
              {publishMutation.isPending ? 'Publishing...' : `Publish v${nextVersionNumber}`}
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {actionError && (
        <Alert severity="error" variant="outlined" role="alert">
          {actionError} — Your editor buffer and undo/redo history were preserved.
        </Alert>
      )}

      {versionsQuery.isPending ? (
        <Skeleton variant="rectangular" height={360} />
      ) : versionsQuery.isError ? (
        <Alert
          severity="error"
          variant="outlined"
          role="alert"
          action={
            <Button
              color="inherit"
              size="small"
              variant="outlined"
              onClick={() => void versionsQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          Unable to load template versions: {versionsQuery.error.message}
        </Alert>
      ) : (
        <Box
          ref={splitContainerRef}
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              lg: `${leftWidthPct}% 10px minmax(0, 1fr)`,
            },
            gap: { xs: 2, lg: 0 },
            alignItems: 'start',
          }}
        >
          <Stack spacing={2} sx={{ minWidth: 0, pr: { lg: 1 } }}>
            <MetadataForm
              template={versionsQuery.data.template}
              onValuesChange={handleMetadataChange}
            />

            <SchemaEditor
              schemaText={schemaText}
              uiSchemaText={uiSchemaText}
              schemaError={schemaParse.ok ? null : schemaParse.error}
              uiSchemaError={uiSchemaParse.ok ? null : uiSchemaParse.error}
              canUndo={history.past.length > 0}
              canRedo={history.future.length > 0}
              onChangeSnapshot={(next) => dispatch(pushEditorSnapshot(next))}
              onUndo={() => dispatch(undoEditor())}
              onRedo={() => dispatch(redoEditor())}
            />
          </Stack>

          <SplitPaneResizer
            value={leftWidthPct}
            onChange={setLeftWidthPct}
            containerRef={splitContainerRef}
          />

          <Box sx={{ minWidth: 0, pl: { lg: 1 } }}>
            <LivePreview
              schema={schemaParse.ok ? schemaParse.value : null}
              uiSchema={uiSchemaParse.ok ? uiSchemaParse.value : null}
              schemaError={schemaParse.ok ? null : schemaParse.error}
              uiSchemaError={uiSchemaParse.ok ? null : uiSchemaParse.error}
              schemaKey={`${selectedKey}-${schemaText.length}-${history.past.length}`}
            />
          </Box>
        </Box>
      )}
    </Stack>
  );
}
