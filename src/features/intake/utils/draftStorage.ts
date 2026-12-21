import { z } from 'zod';

const storedDraftSchema = z.object({
  templateKey: z.string().min(1),
  versionId: z.string().min(1),
  activeStep: z.number().int().nonnegative(),
  savedAt: z.string().datetime(),
  formData: z.record(z.string(), z.unknown()),
});

export type StoredIntakeDraft = z.infer<typeof storedDraftSchema>;

export function buildDraftStorageKey(templateKey: string, versionId: string): string {
  return `casespec.intake-draft:${templateKey}:${versionId}`;
}

export function parseStoredDraft(
  raw: string | null,
  expectedTemplateKey: string,
  expectedVersionId: string,
): StoredIntakeDraft | null {
  if (!raw) return null;
  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = storedDraftSchema.safeParse(parsedJson);
    if (!validated.success) return null;
    if (
      validated.data.templateKey !== expectedTemplateKey ||
      validated.data.versionId !== expectedVersionId
    ) {
      return null;
    }
    return validated.data;
  } catch {
    return null;
  }
}

export function formatSavedTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}
