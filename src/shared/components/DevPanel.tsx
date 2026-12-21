import { useState, type MouseEvent } from 'react';
import {
  Box,
  Button,
  Divider,
  FormControlLabel,
  Popover,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import {
  getStorageHealth,
  isForceNextErrorEnabled,
  resetSeedData,
  setForceNextError,
} from '@mocks/db';

interface DevPanelProps {
  onSeedReset?: () => void;
}

export function DevPanel({ onSeedReset }: DevPanelProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [forceError, setForceError] = useState<boolean>(() => isForceNextErrorEnabled());
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [storageHealth, setStorageHealth] = useState(() => getStorageHealth());

  const open = Boolean(anchorEl);
  const popoverId = open ? 'cs-dev-panel-popover' : undefined;

  const handleOpen = (event: MouseEvent<HTMLButtonElement>): void => {
    setForceError(isForceNextErrorEnabled());
    setStorageHealth(getStorageHealth());
    setAnchorEl(event.currentTarget);
  };

  const handleClose = (): void => {
    setAnchorEl(null);
  };

  const handleToggleForceError = (checked: boolean): void => {
    setForceNextError(checked);
    setForceError(checked);
    setStatusMessage(
      checked
        ? 'Next API request will return HTTP 500.'
        : 'Forced HTTP 500 cleared.',
    );
  };

  const handleResetSeed = (): void => {
    const fresh = resetSeedData();
    setForceError(false);
    setStorageHealth(getStorageHealth());
    setStatusMessage(`Seed data reset (${fresh.cases.length} cases restored).`);
    onSeedReset?.();
  };

  return (
    <Box className="cs-no-print" sx={{ display: 'inline-flex', alignItems: 'center' }}>
      <Button
        size="small"
        variant="outlined"
        aria-describedby={popoverId}
        aria-expanded={open}
        onClick={handleOpen}
        sx={{
          fontFamily: 'var(--cs-font-mono)',
          fontSize: 'var(--cs-text-xs)',
          minHeight: 26,
          px: 1,
          color: forceError ? 'error.main' : 'text.secondary',
          borderColor: forceError ? 'error.main' : 'divider',
        }}
      >
        {forceError ? 'Env: local (500 armed)' : 'Env: local'}
      </Button>

      <Popover
        id={popoverId}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            variant: 'outlined',
            sx: {
              mt: 0.75,
              width: 300,
              p: 2,
              bgcolor: 'background.paper',
              borderColor: 'var(--cs-border-strong)',
            },
          },
        }}
      >
        <Stack spacing={1.5}>
          <Box>
            <Typography variant="overline" color="text.secondary">
              Mock Backend Controls
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              MSW + localStorage ({storageHealth.mode})
            </Typography>
          </Box>

          <Divider />

          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={forceError}
                onChange={(_event, checked) => handleToggleForceError(checked)}
              />
            }
            label={
              <Typography variant="body2">Force next request to 500</Typography>
            }
            sx={{ m: 0, justifyContent: 'space-between', width: '100%' }}
            labelPlacement="start"
          />

          <Typography variant="caption" color="text.secondary">
            Fails the next API call with HTTP 500, then resets automatically so Retry works.
          </Typography>

          <Button
            variant="outlined"
            size="small"
            onClick={handleResetSeed}
            fullWidth
          >
            Reset seed data
          </Button>

          {storageHealth.lastNotice && (
            <Typography variant="caption" color="warning.main">
              {storageHealth.lastNotice}
            </Typography>
          )}

          <Box
            role="status"
            aria-live="polite"
            sx={{ minHeight: 16, fontSize: 'var(--cs-text-xs)', color: 'text.secondary' }}
          >
            {statusMessage}
          </Box>
        </Stack>
      </Popover>
    </Box>
  );
}
