import { z } from 'zod';
import type { ApiErrorBody } from '@shared/domain/types';

export type ClientErrorCode = ApiErrorBody['code'] | 'NETWORK_ERROR' | 'INVALID_RESPONSE' | 'HTTP_ERROR';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ClientErrorCode;
  public readonly details?: Record<string, string[]>;

  constructor(params: {
    status: number;
    code: ClientErrorCode;
    message: string;
    details?: Record<string, string[]>;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
  }
}

const apiErrorBodySchema = z.object({
  code: z.enum([
    'INVALID_PAYLOAD',
    'CASE_NOT_FOUND',
    'TEMPLATE_NOT_FOUND',
    'VERSION_NOT_FOUND',
    'VERSION_IMMUTABLE',
    'FORCED_SERVER_ERROR',
    'NO_DRAFT_TO_PUBLISH',
  ]),
  message: z.string(),
  details: z.record(z.string(), z.array(z.string())).optional(),
});

function resolveUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  if (typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null') {
    return `${window.location.origin}${path}`;
  }
  return path;
}

export interface ApiRequestOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  schema?: z.ZodType<T>;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions<T> = {}): Promise<T> {
  const { method = 'GET', body, signal, schema } = options;

  let response: Response;
  try {
    response = await fetch(resolveUrl(path), {
      method,
      signal,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Network request failed. Check your connection and retry.',
    });
  }

  let parsedJson: unknown = null;
  const text = await response.text();
  if (text.length > 0) {
    try {
      parsedJson = JSON.parse(text);
    } catch {
      if (!response.ok) {
        throw new ApiError({
          status: response.status,
          code: 'HTTP_ERROR',
          message: `Request failed with status ${response.status}.`,
        });
      }
      throw new ApiError({
        status: response.status,
        code: 'INVALID_RESPONSE',
        message: 'Server returned invalid JSON.',
      });
    }
  }

  if (!response.ok) {
    const errorParsed = apiErrorBodySchema.safeParse(parsedJson);
    if (errorParsed.success) {
      throw new ApiError({
        status: response.status,
        code: errorParsed.data.code,
        message: errorParsed.data.message,
        details: errorParsed.data.details,
      });
    }
    throw new ApiError({
      status: response.status,
      code: 'HTTP_ERROR',
      message: `Request failed with status ${response.status}.`,
    });
  }

  if (!schema) {
    return parsedJson as T;
  }

  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ApiError({
      status: response.status,
      code: 'INVALID_RESPONSE',
      message: 'Server response did not match the expected contract.',
    });
  }

  return validated.data;
}
