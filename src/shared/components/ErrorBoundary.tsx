import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Error boundary logs only unexpected uncaught render failures.
    console.error('CaseSpec ErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <Box
        role="alert"
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'flex-start',
          p: 4,
          bgcolor: 'background.default',
        }}
      >
        <Paper
          variant="outlined"
          sx={{
            maxWidth: 560,
            width: '100%',
            p: 3,
            bgcolor: 'background.paper',
          }}
        >
          <Stack spacing={2}>
            <Typography
              variant="overline"
              sx={{ fontFamily: 'var(--cs-font-mono)', color: 'error.main', letterSpacing: 0.8 }}
            >
              APPLICATION_ERROR
            </Typography>
            <Typography variant="h2">Unable to render this view</Typography>
            <Typography variant="body2" color="text.secondary">
              {this.state.message}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" size="small" onClick={this.handleReset}>
                Retry render
              </Button>
              <Button
                variant="outlined"
                size="small"
                onClick={() => window.location.assign('/queue')}
              >
                Return to queue
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Box>
    );
  }
}
