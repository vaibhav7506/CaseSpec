import { useEffect } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import { Box, Button, IconButton, Paper, Stack, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '@app/store';
import { assertUnreachable } from '@shared/domain/types';
import {
  dismissToast,
  runToastAction,
  type ToastItem,
  type ToastSeverity,
} from '@shared/state/toastSlice';

function getSeverityAccent(severity: ToastSeverity): string {
  switch (severity) {
    case 'error':
      return 'var(--cs-status-breached-fg)';
    case 'warning':
      return 'var(--cs-status-at-risk-fg)';
    case 'success':
      return 'var(--cs-status-healthy-fg)';
    case 'info':
      return 'var(--cs-accent)';
    default:
      return assertUnreachable(severity);
  }
}

function ToastCard({ toast }: { toast: ToastItem }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (toast.autoHideMs === null) return undefined;
    const timerId = window.setTimeout(() => {
      dispatch(dismissToast(toast.id));
    }, toast.autoHideMs);
    return () => window.clearTimeout(timerId);
  }, [dispatch, toast.autoHideMs, toast.id]);

  const isAssertive = toast.severity === 'error';

  return (
    <Paper
      variant="outlined"
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      sx={{
        p: 1.5,
        width: { xs: 'calc(100vw - 32px)', sm: 340 },
        bgcolor: 'background.paper',
        borderColor: 'var(--cs-border-strong)',
        borderLeft: `3px solid ${getSeverityAccent(toast.severity)}`,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between">
        <Stack spacing={0.5} sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle2" component="p" sx={{ m: 0 }}>
            {toast.title}
          </Typography>
          {toast.message && (
            <Typography variant="body2" color="text.secondary" sx={{ m: 0 }}>
              {toast.message}
            </Typography>
          )}
          {toast.actionLabel && (
            <Box sx={{ pt: 0.5 }}>
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  // Run registered action before dismissing so dismissToast does not delete it first.
                  runToastAction(toast.id);
                  dispatch(dismissToast(toast.id));
                }}
              >
                {toast.actionLabel}
              </Button>
            </Box>
          )}
        </Stack>

        <IconButton
          size="small"
          aria-label="Dismiss notification"
          onClick={() => dispatch(dismissToast(toast.id))}
          sx={{ mt: -0.25, mr: -0.5 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Paper>
  );
}

export function ToastHost() {
  const items = useAppSelector((state) => state.toast.items);

  if (items.length === 0) return null;

  return (
    <Box
      className="cs-no-print"
      aria-label="Notifications"
      sx={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        zIndex: 1500,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        pointerEvents: 'none',
        '& > *': { pointerEvents: 'auto' },
      }}
    >
      {items.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </Box>
  );
}
