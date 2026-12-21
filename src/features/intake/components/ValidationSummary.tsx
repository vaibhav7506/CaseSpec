import { forwardRef } from 'react';
import { Alert, AlertTitle, List, ListItem, Typography } from '@mui/material';

interface ValidationSummaryProps {
  errors: readonly string[];
  title?: string;
}

export const ValidationSummary = forwardRef<HTMLDivElement, ValidationSummaryProps>(
  function ValidationSummary({ errors, title = 'Fix the following before continuing' }, ref) {
    if (errors.length === 0) return null;

    return (
      <Alert
        ref={ref}
        tabIndex={-1}
        severity="error"
        role="alert"
        aria-live="assertive"
        variant="outlined"
        sx={{
          borderColor: 'var(--cs-status-breached-border)',
          bgcolor: 'var(--cs-status-breached-bg)',
          color: 'var(--cs-status-breached-fg)',
          outline: 'none',
          '&:focus-visible': {
            outline: '2px solid var(--cs-focus-ring)',
            outlineOffset: '2px',
          },
          '& .MuiAlert-icon': {
            color: 'var(--cs-status-breached-fg)',
          },
        }}
      >
        <AlertTitle sx={{ fontSize: 'var(--cs-text-sm)', fontWeight: 600, mb: 0.5 }}>
          {title} ({errors.length} {errors.length === 1 ? 'issue' : 'issues'})
        </AlertTitle>
        <List disablePadding sx={{ pl: 2, listStyleType: 'disc' }}>
          {errors.map((message, idx) => (
            <ListItem key={`${idx}-${message}`} disablePadding sx={{ display: 'list-item', py: 0.125 }}>
              <Typography component="span" variant="body2">
                {message}
              </Typography>
            </ListItem>
          ))}
        </List>
      </Alert>
    );
  },
);
