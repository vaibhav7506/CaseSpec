import { Box, Button, Divider, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router';
import { useCase } from '@shared/api/hooks';
import { NotFoundState } from '@shared/components/NotFoundState';

export function ConfirmationPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const { data: record, isPending, isError } = useCase(caseId);

  if (isPending) {
    return (
      <Stack spacing={2} sx={{ maxWidth: 640 }} role="status" aria-label="Loading confirmation">
        <Skeleton variant="text" width="45%" height={32} />
        <Skeleton variant="rectangular" height={120} />
      </Stack>
    );
  }

  if (isError || !record) {
    return (
      <NotFoundState
        code="CASE_NOT_FOUND"
        title="Confirmation unavailable"
        description={`Case "${caseId ?? ''}" could not be located in the current workspace.`}
        primaryLabel="Go to Case Queue"
        primaryTo="/queue"
        secondaryLabel="Submit New Request"
        secondaryTo="/submit"
      />
    );
  }

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 680 }}>
      <Box>
        <Typography
          variant="overline"
          sx={{ color: 'var(--cs-status-healthy-fg)', fontWeight: 600 }}
        >
          Submission Confirmed
        </Typography>
        <Typography variant="h1" sx={{ mt: 0.25 }}>
          Request logged for triage
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Your submission has been saved and linked to its immutable schema version. Reviewers can
          now triage it from the case queue.
        </Typography>
      </Box>

      <Divider />

      <Paper variant="outlined" sx={{ p: 2.5, bgcolor: 'background.paper' }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              Case Reference ID
            </Typography>
            <Typography
              component="p"
              sx={{
                m: 0,
                mt: 0.25,
                fontFamily: 'var(--cs-font-mono)',
                fontSize: '1.25rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {record.id}
            </Typography>
          </Box>

          <Box
            component="dl"
            sx={{
              m: 0,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '180px 1fr' },
              borderTop: '1px solid var(--cs-border)',
            }}
          >
            <Box
              component="dt"
              sx={{ py: 1, fontSize: 'var(--cs-text-xs)', fontWeight: 600, color: 'text.secondary', borderBottom: '1px solid var(--cs-border)' }}
            >
              Title
            </Box>
            <Box
              component="dd"
              sx={{ m: 0, py: 1, fontSize: 'var(--cs-text-sm)', borderBottom: '1px solid var(--cs-border)' }}
            >
              {record.title}
            </Box>

            <Box
              component="dt"
              sx={{ py: 1, fontSize: 'var(--cs-text-xs)', fontWeight: 600, color: 'text.secondary', borderBottom: '1px solid var(--cs-border)' }}
            >
              Schema Version
            </Box>
            <Box
              component="dd"
              sx={{
                m: 0,
                py: 1,
                fontSize: 'var(--cs-text-sm)',
                fontFamily: 'var(--cs-font-mono)',
                borderBottom: '1px solid var(--cs-border)',
              }}
            >
              {record.versionId}
            </Box>

            <Box
              component="dt"
              sx={{ py: 1, fontSize: 'var(--cs-text-xs)', fontWeight: 600, color: 'text.secondary', borderBottom: '1px solid var(--cs-border)' }}
            >
              Target SLA
            </Box>
            <Box
              component="dd"
              sx={{ m: 0, py: 1, fontSize: 'var(--cs-text-sm)', fontVariantNumeric: 'tabular-nums', borderBottom: '1px solid var(--cs-border)' }}
            >
              {record.slaHours}h
            </Box>
          </Box>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ pt: 0.5 }}>
            <Button component={RouterLink} to={`/cases/${record.id}`} variant="contained" size="small">
              View case dossier
            </Button>
            <Button component={RouterLink} to="/queue" variant="outlined" size="small">
              Return to queue
            </Button>
            <Button component={RouterLink} to="/submit" variant="outlined" size="small">
              Submit another request
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
}
