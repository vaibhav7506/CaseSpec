import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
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
import { Link as RouterLink, useParams } from 'react-router';
import { SlaHealthBar } from '@features/queue';
import { ApiError } from '@shared/api/httpClient';
import { useCase, useTemplateVersions } from '@shared/api/hooks';
import { NotFoundState } from '@shared/components/NotFoundState';
import { assertUnreachable, type CaseStatus } from '@shared/domain/types';
import { getCaseStatusLabel } from '@shared/utils/caseFilters';
import { evaluateCaseSla, isTerminalCaseStatus } from '@shared/utils/sla';
import { AuditTimeline } from '../components/AuditTimeline';
import { DispositionForm } from '../components/DispositionForm';
import { PrintDossierHeader } from '../components/PrintDossierHeader';
import { ReadOnlySubmission } from '../components/ReadOnlySubmission';
import '../styles/_print-dossier.scss';

function getStatusChipSx(status: CaseStatus) {
  switch (status) {
    case 'approved':
      return {
        color: 'var(--cs-status-approved-fg)',
        bgcolor: 'var(--cs-status-approved-bg)',
        borderColor: 'var(--cs-status-approved-border)',
      };
    case 'rejected':
      return {
        color: 'var(--cs-status-rejected-fg)',
        bgcolor: 'var(--cs-status-rejected-bg)',
        borderColor: 'var(--cs-status-rejected-border)',
      };
    case 'info-requested':
      return {
        color: 'var(--cs-status-info-requested-fg)',
        bgcolor: 'var(--cs-status-info-requested-bg)',
        borderColor: 'var(--cs-status-info-requested-border)',
      };
    case 'in-review':
      return {
        color: 'var(--cs-accent)',
        bgcolor: 'var(--cs-accent-subtle)',
        borderColor: 'var(--cs-accent-border)',
      };
    case 'open':
      return {
        color: 'var(--cs-text-secondary)',
        bgcolor: 'var(--cs-surface-subtle)',
        borderColor: 'var(--cs-border)',
      };
    default:
      return assertUnreachable(status);
  }
}

export function CaseDossierPage() {
  const { id } = useParams<{ id: string }>();
  const caseQuery = useCase(id);
  const versionsQuery = useTemplateVersions(caseQuery.data?.templateKey);

  if (caseQuery.isPending) {
    return (
      <Stack spacing={2} role="status" aria-label="Loading case dossier">
        <Skeleton variant="text" width="35%" height={34} />
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.3fr) minmax(320px, 1fr)' },
            gap: 2,
          }}
        >
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Stack spacing={1.5}>
              {[0, 1, 2, 3, 4].map((idx) => (
                <Skeleton key={idx} variant="text" height={24} />
              ))}
            </Stack>
          </Paper>
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Stack spacing={1.5}>
              <Skeleton variant="rectangular" height={120} />
              <Skeleton variant="rectangular" height={160} />
            </Stack>
          </Paper>
        </Box>
      </Stack>
    );
  }

  if (caseQuery.isError) {
    if (caseQuery.error instanceof ApiError && caseQuery.error.status === 404) {
      return (
        <NotFoundState
          code="CASE_NOT_FOUND"
          title="Case record not found"
          description={`No case matching identifier "${id ?? ''}" exists in the current workspace.`}
          primaryLabel="Return to Case Queue"
          primaryTo="/queue"
          secondaryLabel="Submit New Case"
          secondaryTo="/submit"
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
          <Button
            color="inherit"
            size="small"
            variant="outlined"
            onClick={() => void caseQuery.refetch()}
          >
            Retry
          </Button>
        }
      >
        Failed to load case dossier: {caseQuery.error.message}
      </Alert>
    );
  }

  const record = caseQuery.data;
  const boundVersion = versionsQuery.data?.versions.find(
    (ver) => ver.versionId === record.versionId,
  );
  const slaEval = evaluateCaseSla({
    slaDueAt: record.slaDueAt,
    slaHours: record.slaHours,
    status: record.status,
  });
  const isClosed = isTerminalCaseStatus(record.status);

  return (
    <Stack spacing={2} className="cs-dossier-root">
      <PrintDossierHeader record={record} />

      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        className="cs-no-print"
        flexWrap="wrap"
        useFlexGap
        spacing={1}
      >
        <Button
          component={RouterLink}
          to="/queue"
          size="small"
          variant="text"
          startIcon={<ArrowBackIcon fontSize="small" />}
          sx={{ ml: -0.75 }}
        >
          Back to Case Queue
        </Button>

        <Button
          variant="outlined"
          size="small"
          startIcon={<PrintOutlinedIcon fontSize="small" />}
          onClick={() => window.print()}
        >
          Print / Export Summary
        </Button>
      </Stack>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'flex-end' }}
        className="cs-dossier-header-screen"
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography
              component="span"
              sx={{
                fontFamily: 'var(--cs-font-mono)',
                fontSize: 'var(--cs-text-sm)',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
                color: 'primary.main',
              }}
            >
              {record.id}
            </Typography>
            <Chip label={getCaseStatusLabel(record.status)} sx={getStatusChipSx(record.status)} />
            <Chip
              label={record.assignee ? `Assignee: ${record.assignee}` : 'Unassigned'}
            />
          </Stack>

          <Typography variant="h1" sx={{ mt: 0.5 }}>
            {record.title}
          </Typography>
        </Box>

        <Box sx={{ minWidth: 160 }}>
          <SlaHealthBar
            status={slaEval.health}
            ratio={slaEval.remainingRatio}
            label={slaEval.label}
            closed={isClosed}
          />
        </Box>
      </Stack>

      <Divider className="cs-no-print" />

      <Box
        className="cs-dossier-grid"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.3fr) minmax(320px, 1fr)' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <ReadOnlySubmission
          record={record}
          boundVersion={boundVersion}
          isVersionLoading={versionsQuery.isPending}
          isVersionError={versionsQuery.isError}
        />

        <Stack spacing={2}>
          <DispositionForm caseId={record.id} currentStatus={record.status} />
          <AuditTimeline events={record.auditTrail} />
        </Stack>
      </Box>
    </Stack>
  );
}
