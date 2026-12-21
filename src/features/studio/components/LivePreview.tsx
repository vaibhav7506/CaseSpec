import { Component, type ErrorInfo, type ReactNode } from 'react';
import Form from '@rjsf/mui';
import type { RJSFSchema, TitleFieldProps, UiSchema } from '@rjsf/utils';
import validator from '@rjsf/validator-ajv8';
import { Alert, AlertTitle, Box, Divider, Paper, Stack, Typography } from '@mui/material';

function PreviewTitleField({ title }: TitleFieldProps) {
  return (
    <Typography variant="h3" component="h3" sx={{ mb: 1 }}>
      {title}
    </Typography>
  );
}

interface PreviewBoundaryState {
  hasError: boolean;
  message: string;
}

class PreviewErrorBoundary extends Component<{ children: ReactNode }, PreviewBoundaryState> {
  public override state: PreviewBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): PreviewBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Schema could not be rendered by RJSF.',
    };
  }

  public override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Handled visually via fallback alert inside the preview pane.
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Alert severity="error" variant="outlined" role="alert">
          <AlertTitle sx={{ fontSize: 'var(--cs-text-sm)', fontWeight: 600 }}>
            Preview render error
          </AlertTitle>
          {this.state.message}
        </Alert>
      );
    }
    return this.props.children;
  }
}

interface LivePreviewProps {
  schema: Record<string, unknown> | null;
  uiSchema: Record<string, unknown> | null;
  schemaError: string | null;
  uiSchemaError: string | null;
  schemaKey: string;
}

export function LivePreview({
  schema,
  uiSchema,
  schemaError,
  uiSchemaError,
  schemaKey,
}: LivePreviewProps) {
  const hasParseError = Boolean(schemaError || uiSchemaError || !schema || !uiSchema);

  return (
    <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.paper', minWidth: 0 }}>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="overline" color="text.secondary">
            Live Preview (RJSF)
          </Typography>
          <Typography variant="h3" component="h2" sx={{ mt: 0.25 }}>
            Rendered applicant form
          </Typography>
        </Box>

        <Divider />

        {hasParseError ? (
          <Alert severity="warning" variant="outlined" role="alert">
            <AlertTitle sx={{ fontSize: 'var(--cs-text-sm)', fontWeight: 600 }}>
              Preview paused — invalid JSON
            </AlertTitle>
            {schemaError ? `Schema error: ${schemaError}. ` : null}
            {uiSchemaError ? `uiSchema error: ${uiSchemaError}. ` : null}
            Fix the JSON syntax or click Undo to resume live rendering.
          </Alert>
        ) : (
          <PreviewErrorBoundary key={schemaKey}>
            <Box sx={{ '& .MuiGrid-container': { rowGap: 1.5 } }}>
              <Form
                schema={schema as RJSFSchema}
                uiSchema={{
                  ...(uiSchema as UiSchema),
                  'ui:submitButtonOptions': { norender: true },
                }}
                validator={validator}
                templates={{ TitleFieldTemplate: PreviewTitleField }}
                noHtml5Validate
                showErrorList={false}
              />
            </Box>
          </PreviewErrorBoundary>
        )}
      </Stack>
    </Paper>
  );
}
