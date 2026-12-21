import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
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
import { Link as RouterLink } from 'react-router';
import { useTemplates } from '@shared/api/hooks';

export function TemplatePickerPage() {
  const { data: templates, isPending, isError, error, refetch } = useTemplates();

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 960 }}>
      <Box>
        <Typography variant="overline" color="text.secondary">
          Intake Portal
        </Typography>
        <Typography variant="h1" sx={{ mt: 0.25 }}>
          Select a request template
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 640 }}>
          Choose a published schema below to start a structured submission. Each case is permanently
          bound to the schema version active at submission time.
        </Typography>
      </Box>

      <Divider />

      {isPending && (
        <Stack spacing={1.5} role="status" aria-label="Loading templates">
          {[0, 1, 2].map((idx) => (
            <Paper key={idx} variant="outlined" sx={{ p: 2, bgcolor: 'background.paper' }}>
              <Stack spacing={1}>
                <Skeleton variant="text" width="38%" height={24} />
                <Skeleton variant="text" width="76%" height={18} />
                <Skeleton variant="text" width="44%" height={16} />
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      {isError && (
        <Alert
          severity="error"
          variant="outlined"
          role="alert"
          action={
            <Button color="inherit" size="small" variant="outlined" onClick={() => void refetch()}>
              Retry
            </Button>
          }
        >
          Unable to load intake templates: {error.message}
        </Alert>
      )}

      {templates && templates.length === 0 && (
        <Paper variant="outlined" sx={{ p: 3, bgcolor: 'background.paper' }}>
          <Typography variant="h3" component="h2">
            No published templates available
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Publish a schema version in Template Studio before accepting new submissions.
          </Typography>
        </Paper>
      )}

      {templates && templates.length > 0 && (
        <Stack spacing={1.5} role="list" aria-label="Available intake templates">
          {templates.map((tpl) => (
            <Paper
              key={tpl.key}
              role="listitem"
              variant="outlined"
              sx={{
                p: 2,
                bgcolor: 'background.paper',
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
                gap: 2,
                transition: 'border-color var(--cs-duration-fast) ease',
                '&:hover': {
                  borderColor: 'var(--cs-border-strong)',
                },
              }}
            >
              <Stack spacing={0.75} sx={{ minWidth: 0, flex: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: 'var(--cs-font-mono)',
                      fontSize: 'var(--cs-text-xs)',
                      fontWeight: 600,
                      color: 'primary.main',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {tpl.code}
                  </Typography>
                  <Typography variant="h3" component="h2">
                    {tpl.name}
                  </Typography>
                  <Chip
                    label={`v${tpl.latestPublishedVersion.versionNumber}`}
                    sx={{ fontFamily: 'var(--cs-font-mono)' }}
                  />
                </Stack>

                <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 620 }}>
                  {tpl.description}
                </Typography>

                <Stack
                  direction="row"
                  spacing={2}
                  flexWrap="wrap"
                  useFlexGap
                  sx={{ pt: 0.25, fontSize: 'var(--cs-text-xs)', color: 'text.secondary' }}
                >
                  <span>Owner: {tpl.ownerTeam}</span>
                  <span>Category: {tpl.category}</span>
                  <span className="cs-tabular">Target SLA: {tpl.slaHours}h</span>
                </Stack>
              </Stack>

              <Button
                component={RouterLink}
                to={`/submit/${tpl.key}`}
                variant="outlined"
                size="small"
                endIcon={<ArrowForwardIcon fontSize="small" />}
                sx={{ flexShrink: 0 }}
              >
                Start request
              </Button>
            </Paper>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
