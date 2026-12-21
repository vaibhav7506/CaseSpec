import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';

interface NotFoundStateProps {
  code?: string;
  title: string;
  description: string;
  primaryLabel?: string;
  primaryTo?: string;
  secondaryLabel?: string;
  secondaryTo?: string;
}

export function NotFoundState({
  code = '404_NOT_FOUND',
  title,
  description,
  primaryLabel = 'Go to Case Queue',
  primaryTo = '/queue',
  secondaryLabel = 'Browse Templates',
  secondaryTo = '/submit',
}: NotFoundStateProps) {
  return (
    <Box sx={{ maxWidth: 600 }}>
      <Paper variant="outlined" sx={{ p: 3, bgcolor: 'background.paper' }}>
        <Stack spacing={2}>
          <Typography
            component="p"
            sx={{
              m: 0,
              fontFamily: 'var(--cs-font-mono)',
              fontSize: 'var(--cs-text-xs)',
              fontWeight: 600,
              color: 'text.secondary',
              letterSpacing: '0.06em',
            }}
          >
            {code}
          </Typography>
          <Typography variant="h1">{title}</Typography>
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ pt: 0.5 }}>
            <Button component={RouterLink} to={primaryTo} variant="contained" size="small">
              {primaryLabel}
            </Button>
            <Button component={RouterLink} to={secondaryTo} variant="outlined" size="small">
              {secondaryLabel}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
