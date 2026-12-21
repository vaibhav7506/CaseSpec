import { Box, Divider, Paper, Stack, Typography } from '@mui/material';
import { assertUnreachable, type AuditEvent } from '@shared/domain/types';

interface AuditTimelineProps {
  events: readonly AuditEvent[];
}

function getEventAccent(type: AuditEvent['type']): string {
  switch (type) {
    case 'approved':
    case 'bulk-approved':
      return 'var(--cs-status-approved-fg)';
    case 'rejected':
      return 'var(--cs-status-rejected-fg)';
    case 'info-requested':
      return 'var(--cs-status-info-requested-fg)';
    case 'assigned':
    case 'bulk-assigned':
      return 'var(--cs-accent)';
    case 'case-created':
      return 'var(--cs-text-secondary)';
    default:
      return assertUnreachable(type);
  }
}

function formatAuditTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function AuditTimeline({ events }: AuditTimelineProps) {
  return (
    <Paper variant="outlined" className="cs-print-section" sx={{ p: 2, bgcolor: 'background.paper' }}>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="overline" color="text.secondary">
            Audit Trail
          </Typography>
          <Typography variant="h3" component="h2" sx={{ mt: 0.25 }}>
            Immutable event history ({events.length})
          </Typography>
        </Box>

        <Divider />

        <Stack component="ol" spacing={1.5} sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {events.map((evt) => (
            <Box
              component="li"
              key={evt.id}
              className="cs-print-entry"
              sx={{
                pl: 1.5,
                borderLeft: `2px solid ${getEventAccent(evt.type)}`,
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={0.5}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'baseline' }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {evt.summary}
                </Typography>
                <Typography
                  component="time"
                  dateTime={evt.timestamp}
                  sx={{
                    fontFamily: 'var(--cs-font-mono)',
                    fontSize: '0.6875rem',
                    fontVariantNumeric: 'tabular-nums',
                    color: 'text.secondary',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatAuditTimestamp(evt.timestamp)}
                </Typography>
              </Stack>

              <Typography variant="caption" color="text.secondary" display="block">
                {evt.actor} · {evt.actorRole}
              </Typography>

              {evt.note && (
                <Typography
                  variant="body2"
                  sx={{
                    mt: 0.5,
                    p: 1,
                    bgcolor: 'var(--cs-surface-subtle)',
                    border: '1px solid var(--cs-border)',
                    borderRadius: 1,
                    color: 'text.primary',
                  }}
                >
                  {evt.note}
                </Typography>
              )}
            </Box>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}
