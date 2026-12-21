export type QuickFieldType = 'text' | 'number' | 'select' | 'checkbox';

export type JsonParseResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; error: string };

export function safeFormatJson(value: Record<string, unknown>): string {
  return JSON.stringify(value, null, 2);
}

/**
 * Parses untrusted editor text and verifies the root value is a plain JSON object
 * (never an array, null, or primitive) before handing it to RJSF or the API.
 */
export function parseJsonObject(raw: string): JsonParseResult {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {
        ok: false,
        error: 'Root value must be a JSON object (e.g. { "type": "object", "properties": {} }).',
      };
    }
    return { ok: true, value: parsed as Record<string, unknown> };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax.';
    return { ok: false, error: message };
  }
}

function makeUniqueFieldKey(existingProps: Record<string, unknown>, base: string): string {
  let index = 1;
  while (Object.prototype.hasOwnProperty.call(existingProps, `${base}${index}`)) {
    index += 1;
  }
  return `${base}${index}`;
}

export function appendQuickField(
  currentSchema: Record<string, unknown>,
  fieldType: QuickFieldType,
): { schema: Record<string, unknown>; fieldKey: string } {
  const existingProps =
    typeof currentSchema.properties === 'object' &&
    currentSchema.properties !== null &&
    !Array.isArray(currentSchema.properties)
      ? { ...(currentSchema.properties as Record<string, unknown>) }
      : {};

  let baseKey: string;
  let definition: Record<string, unknown>;

  switch (fieldType) {
    case 'text':
      baseKey = 'customText';
      definition = { type: 'string', title: 'Custom text field' };
      break;
    case 'number':
      baseKey = 'customAmount';
      definition = { type: 'number', title: 'Custom number field', minimum: 0 };
      break;
    case 'select':
      baseKey = 'customChoice';
      definition = {
        type: 'string',
        title: 'Custom dropdown field',
        enum: ['Option A', 'Option B', 'Option C'],
      };
      break;
    case 'checkbox':
      baseKey = 'customConfirmation';
      definition = { type: 'boolean', title: 'Custom confirmation checkbox' };
      break;
  }

  const fieldKey = makeUniqueFieldKey(existingProps, baseKey);
  existingProps[fieldKey] = definition;

  return {
    fieldKey,
    schema: {
      ...currentSchema,
      type: currentSchema.type ?? 'object',
      properties: existingProps,
    },
  };
}
