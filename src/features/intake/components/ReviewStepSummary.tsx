import { Box, Paper, Stack, Typography } from '@mui/material';
import { getReadableFieldLabel } from '../schemas/stepDefinitions';

interface ReviewStepSummaryProps {
  templateName: string;
  versionId: string;
  slaHours: number;
  formData: Record<string, unknown>;
}

function formatSummaryValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return value.trim() || 'Not provided';
  if (value === null || value === undefined) return 'Not provided';
  return JSON.stringify(value);
}

export function ReviewStepSummary({
  templateName,
  versionId,
  slaHours,
  formData,
}: ReviewStepSummaryProps) {
  const entries = Object.entries(formData).filter(([, val]) => val !== undefined && val !== '');

  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'var(--cs-surface-subtle)' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              Template
            </Typography>
            <Typography variant="subtitle2">{templateName}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              Bound Schema Version
            </Typography>
            <Typography variant="subtitle2" sx={{ fontFamily: 'var(--cs-font-mono)' }}>
              {versionId}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">
              Target SLA
            </Typography>
            <Typography variant="subtitle2" className="cs-tabular">
              {slaHours}h from submission
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '220px 1fr' },
          borderTop: '1px solid var(--cs-border)',
        }}
      >
        {entries.map(([key, val]) => (
          <Box key={key} sx={{ display: 'contents' }}>
            <Box
              component="dt"
              sx={{
                py: 1,
                pr: 2,
                borderBottom: '1px solid var(--cs-border)',
                fontSize: 'var(--cs-text-xs)',
                fontWeight: 600,
                color: 'text.secondary',
              }}
            >
              {getReadableFieldLabel(key)}
            </Box>
            <Box
              component="dd"
              sx={{
                m: 0,
                py: 1,
                borderBottom: '1px solid var(--cs-border)',
                fontSize: 'var(--cs-text-sm)',
                wordBreak: 'break-word',
                fontVariantNumeric: typeof val === 'number' ? 'tabular-nums' : 'normal',
              }}
            >
              {formatSummaryValue(val)}
            </Box>
          </Box>
        ))}
      </Box>
    </Stack>
  );
}
