import { Box, Typography } from '@mui/material';
import { assertUnreachable } from '@shared/domain/types';
import type { DraftSaveStatus } from '../hooks/useDraftAutosave';
import { formatSavedTime } from '../utils/draftStorage';

interface DraftStatusBadgeProps {
  status: DraftSaveStatus;
}

export function DraftStatusBadge({ status }: DraftStatusBadgeProps) {
  let text = '';
  let color = 'text.secondary';

  switch (status.state) {
    case 'idle':
      text = 'Draft autosave ready';
      break;
    case 'saving':
      text = 'Saving draft...';
      break;
    case 'saved':
      text = `Saved ${formatSavedTime(status.savedAt)}`;
      color = 'var(--cs-status-healthy-fg)';
      break;
    case 'recovered-corrupt':
      text = 'Unreadable draft discarded';
      color = 'var(--cs-status-at-risk-fg)';
      break;
    case 'error':
      text = status.message;
      color = 'var(--cs-status-breached-fg)';
      break;
    default:
      return assertUnreachable(status);
  }

  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        px: 1,
        py: 0.25,
        border: '1px solid var(--cs-border)',
        borderRadius: 1,
        bgcolor: 'var(--cs-surface-subtle)',
      }}
    >
      <Typography
        component="span"
        sx={{
          fontFamily: 'var(--cs-font-mono)',
          fontSize: 'var(--cs-text-xs)',
          fontVariantNumeric: 'tabular-nums',
          color,
        }}
      >
        {text}
      </Typography>
    </Box>
  );
}
