import { Alert, Box, Chip, Divider, Paper, Skeleton, Stack, Typography } from '@mui/material';
import type { CaseRecord, TemplateVersion } from '@shared/domain/types';

interface ReadOnlySubmissionProps {
  record: CaseRecord;
  boundVersion: TemplateVersion | undefined;
  isVersionLoading: boolean;
  isVersionError: boolean;
}

interface SchemaPropertyMeta {
  title?: string;
}

function getSchemaProperties(version: TemplateVersion | undefined): Record<string, SchemaPropertyMeta> {
  if (!version) return {};
  const properties: Record<string, SchemaPropertyMeta> = {};

  const topProps = version.schema.properties;
  if (typeof topProps === 'object' && topProps !== null) {
    for (const [key, val] of Object.entries(topProps as Record<string, unknown>)) {
      if (typeof val === 'object' && val !== null) {
        const title = (val as Record<string, unknown>).title;
        properties[key] = { title: typeof title === 'string' ? title : undefined };
      }
    }
  }

  // Also read conditional branch titles inside allOf[].then.properties for exact label fidelity.
  const allOf = version.schema.allOf;
  if (Array.isArray(allOf)) {
    for (const branch of allOf) {
      if (typeof branch !== 'object' || branch === null) continue;
      const thenBlock = (branch as Record<string, unknown>).then;
      if (typeof thenBlock !== 'object' || thenBlock === null) continue;
      const branchProps = (thenBlock as Record<string, unknown>).properties;
      if (typeof branchProps !== 'object' || branchProps === null) continue;
      for (const [key, val] of Object.entries(branchProps as Record<string, unknown>)) {
        if (typeof val === 'object' && val !== null) {
          const title = (val as Record<string, unknown>).title;
          if (!properties[key]) {
            properties[key] = { title: typeof title === 'string' ? title : undefined };
          }
        }
      }
    }
  }

  return properties;
}

function fallbackLabelFromKey(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

function formatReadOnlyValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return value.trim() || '—';
  if (value === null || value === undefined) return '—';
  return JSON.stringify(value);
}

export function ReadOnlySubmission({
  record,
  boundVersion,
  isVersionLoading,
  isVersionError,
}: ReadOnlySubmissionProps) {
  const schemaProps = getSchemaProperties(boundVersion);

  // Order keys by the exact submitted schema version first, then any extra keys preserved on the record.
  const orderedKeys = Array.from(
    new Set([...Object.keys(schemaProps), ...Object.keys(record.data)]),
  ).filter((key) => record.data[key] !== undefined);

  return (
    <Paper variant="outlined" className="cs-print-section" sx={{ p: 2.5, bgcolor: 'background.paper' }}>
      <Stack spacing={2}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
        >
          <Box>
            <Typography variant="overline" color="text.secondary">
              Submitted Payload
            </Typography>
            <Typography variant="h2" sx={{ mt: 0.25 }}>
              Read-only record
            </Typography>
          </Box>

          <Chip
            label={`Schema: ${record.versionId}`}
            sx={{ fontFamily: 'var(--cs-font-mono)', fontVariantNumeric: 'tabular-nums' }}
          />
        </Stack>

        <Typography variant="body2" color="text.secondary">
          Values are rendered against the exact immutable schema version active when this case was
          submitted. Subsequent template releases do not alter this record.
        </Typography>

        {isVersionError && (
          <Alert severity="warning" variant="outlined">
            Could not load schema definition for {record.versionId}. Displaying stored field keys
            and values as fallback.
          </Alert>
        )}

        <Divider />

        {isVersionLoading ? (
          <Stack spacing={1.25} role="status" aria-label="Loading schema labels">
            {[0, 1, 2, 3, 4].map((idx) => (
              <Skeleton key={idx} variant="text" height={24} />
            ))}
          </Stack>
        ) : (
          <Box
            component="dl"
            sx={{
              m: 0,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '220px 1fr' },
              borderTop: '1px solid var(--cs-border)',
            }}
          >
            <Box
              component="dt"
              sx={{
                py: 1,
                pr: 2,
                fontSize: 'var(--cs-text-xs)',
                fontWeight: 600,
                color: 'text.secondary',
                borderBottom: '1px solid var(--cs-border)',
              }}
            >
              Applicant
            </Box>
            <Box
              component="dd"
              sx={{
                m: 0,
                py: 1,
                fontSize: 'var(--cs-text-sm)',
                borderBottom: '1px solid var(--cs-border)',
              }}
            >
              {record.applicantName} ({record.applicantEmail})
            </Box>

            <Box
              component="dt"
              sx={{
                py: 1,
                pr: 2,
                fontSize: 'var(--cs-text-xs)',
                fontWeight: 600,
                color: 'text.secondary',
                borderBottom: '1px solid var(--cs-border)',
              }}
            >
              Department
            </Box>
            <Box
              component="dd"
              sx={{
                m: 0,
                py: 1,
                fontSize: 'var(--cs-text-sm)',
                borderBottom: '1px solid var(--cs-border)',
              }}
            >
              {record.department}
            </Box>

            {orderedKeys.map((key) => {
              const label = schemaProps[key]?.title ?? fallbackLabelFromKey(key);
              const val = record.data[key];
              return (
                <Box key={key} sx={{ display: 'contents' }}>
                  <Box
                    component="dt"
                    sx={{
                      py: 1,
                      pr: 2,
                      fontSize: 'var(--cs-text-xs)',
                      fontWeight: 600,
                      color: 'text.secondary',
                      borderBottom: '1px solid var(--cs-border)',
                    }}
                  >
                    {label}
                  </Box>
                  <Box
                    component="dd"
                    sx={{
                      m: 0,
                      py: 1,
                      fontSize: 'var(--cs-text-sm)',
                      wordBreak: 'break-word',
                      fontVariantNumeric: typeof val === 'number' ? 'tabular-nums' : 'normal',
                      borderBottom: '1px solid var(--cs-border)',
                    }}
                  >
                    {formatReadOnlyValue(val)}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
      </Stack>
    </Paper>
  );
}
