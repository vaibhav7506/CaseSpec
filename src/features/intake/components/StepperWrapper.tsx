import type { ReactNode } from 'react';
import { Box, Button, Divider, Paper, Stack, Step, StepLabel, Stepper, Typography } from '@mui/material';

interface StepperWrapperProps {
  steps: readonly string[];
  activeStep: number;
  stepDescription: string;
  isFirstStep: boolean;
  isLastStep: boolean;
  isSubmitting?: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function StepperWrapper({
  steps,
  activeStep,
  stepDescription,
  isFirstStep,
  isLastStep,
  isSubmitting = false,
  onBack,
  onNext,
  onSubmit,
  headerRight,
  children,
}: StepperWrapperProps) {
  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.paper' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
        >
          <Stepper
            activeStep={activeStep}
            aria-label="Intake submission steps"
            sx={{ flex: 1, width: '100%' }}
          >
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel
                  slotProps={{
                    label: {
                      sx: { fontSize: 'var(--cs-text-xs)', fontWeight: 500 },
                    },
                  }}
                >
                  {label}
                </StepLabel>
              </Step>
            ))}
          </Stepper>
          {headerRight}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2.5, bgcolor: 'background.paper' }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="overline" color="text.secondary">
              Step {activeStep + 1} of {steps.length}
            </Typography>
            <Typography variant="h2" sx={{ mt: 0.25 }}>
              {steps[activeStep]}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {stepDescription}
            </Typography>
          </Box>

          <Divider />

          {children}

          <Divider />

          <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center">
            <Button
              variant="outlined"
              size="small"
              onClick={onBack}
              disabled={isFirstStep || isSubmitting}
            >
              Back
            </Button>

            {isLastStep ? (
              <Button
                variant="contained"
                size="small"
                onClick={onSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Submitting...' : 'Submit request'}
              </Button>
            ) : (
              <Button variant="contained" size="small" onClick={onNext}>
                Next
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
}
