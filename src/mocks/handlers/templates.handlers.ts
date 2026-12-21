import { http, HttpResponse } from 'msw';
import {
  publishVersionRequestSchema,
  saveDraftRequestSchema,
  type ApiErrorBody,
  type DraftTemplateVersion,
  type PublishedTemplateVersion,
  type TemplateSummary,
  type TemplateVersion,
} from '@shared/domain/types';
import {
  applyMockLatency,
  consumeForceNextError,
  getDbSnapshot,
  saveDbSnapshot,
} from '../db';

function errorResponse(status: number, body: ApiErrorBody) {
  return HttpResponse.json(body, { status });
}

function forcedServerError() {
  return errorResponse(500, {
    code: 'FORCED_SERVER_ERROR',
    message: 'Simulated HTTP 500 triggered by the Dev Panel. Retry to complete the request.',
  });
}

function fieldErrorsToRecord(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join('.') : '_root';
    if (!out[key]) out[key] = [];
    out[key].push(issue.message);
  }
  return out;
}

function isPublished(version: TemplateVersion): version is PublishedTemplateVersion {
  return version.status === 'published';
}

function isDraft(version: TemplateVersion): version is DraftTemplateVersion {
  return version.status === 'draft';
}

export const templatesHandlers = [
  http.get('/api/templates', async () => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    const db = getDbSnapshot();
    const summaries: TemplateSummary[] = db.templates
      .map((template) => {
        const versions = db.versions
          .filter((ver) => ver.templateKey === template.key)
          .sort((a, b) => b.versionNumber - a.versionNumber);

        const latestPublished =
          versions.find(isPublished) ??
          versions.find((ver) => ver.versionId === template.activeVersionId);

        if (!latestPublished || !isPublished(latestPublished)) {
          return null;
        }

        return {
          ...template,
          latestPublishedVersion: latestPublished,
          hasDraft: versions.some(isDraft),
          versionCount: versions.filter(isPublished).length,
        };
      })
      .filter((item): item is TemplateSummary => item !== null);

    return HttpResponse.json(summaries);
  }),

  http.get('/api/templates/:templateKey/versions', async ({ params }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    const templateKey = String(params.templateKey ?? '');
    const db = getDbSnapshot();
    const template = db.templates.find((tpl) => tpl.key === templateKey);
    if (!template) {
      return errorResponse(404, {
        code: 'TEMPLATE_NOT_FOUND',
        message: `Template "${templateKey}" was not found.`,
      });
    }

    const versions = db.versions
      .filter((ver) => ver.templateKey === templateKey)
      .sort((a, b) => b.versionNumber - a.versionNumber);

    return HttpResponse.json({ template, versions });
  }),

  http.put('/api/templates/:templateKey/draft', async ({ params, request }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    const templateKey = String(params.templateKey ?? '');
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Request body must be valid JSON.',
      });
    }

    const parsed = saveDraftRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Invalid template draft payload.',
        details: fieldErrorsToRecord(parsed.error.issues),
      });
    }

    const db = getDbSnapshot();
    const template = db.templates.find((tpl) => tpl.key === templateKey);
    if (!template) {
      return errorResponse(404, {
        code: 'TEMPLATE_NOT_FOUND',
        message: `Template "${templateKey}" was not found.`,
      });
    }

    const nowIso = new Date().toISOString();
    const templateVersions = db.versions.filter((ver) => ver.templateKey === templateKey);
    const existingDraft = templateVersions.find(isDraft);

    const maxPublishedNumber = templateVersions
      .filter(isPublished)
      .reduce((max, ver) => Math.max(max, ver.versionNumber), 0);

    // Draft writes never overwrite a published version; they always target a separate draft row.
    const nextDraft: DraftTemplateVersion = existingDraft
      ? {
          ...existingDraft,
          schema: parsed.data.schema,
          uiSchema: parsed.data.uiSchema,
          changeSummary: parsed.data.changeSummary ?? existingDraft.changeSummary,
          author: parsed.data.author ?? existingDraft.author,
          updatedAt: nowIso,
        }
      : {
          versionId: `${templateKey}@draft-v${maxPublishedNumber + 1}`,
          versionNumber: maxPublishedNumber + 1,
          templateKey,
          status: 'draft',
          schema: parsed.data.schema,
          uiSchema: parsed.data.uiSchema,
          changeSummary: parsed.data.changeSummary ?? `Draft changes for v${maxPublishedNumber + 1}.`,
          author: parsed.data.author ?? 'Elena Rostova',
          updatedAt: nowIso,
        };

    const nextVersions = existingDraft
      ? db.versions.map((ver) => (ver.versionId === existingDraft.versionId ? nextDraft : ver))
      : [...db.versions, nextDraft];

    const nextTemplates = db.templates.map((tpl) =>
      tpl.key === templateKey
        ? {
            ...tpl,
            name: parsed.data.name ?? tpl.name,
            description: parsed.data.description ?? tpl.description,
            ownerTeam: parsed.data.ownerTeam ?? tpl.ownerTeam,
            updatedAt: nowIso,
          }
        : tpl,
    );

    saveDbSnapshot({
      ...db,
      templates: nextTemplates,
      versions: nextVersions,
    });

    return HttpResponse.json(nextDraft);
  }),

  http.post('/api/templates/:templateKey/publish', async ({ params, request }) => {
    await applyMockLatency();
    if (consumeForceNextError()) return forcedServerError();

    const templateKey = String(params.templateKey ?? '');
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Request body must be valid JSON.',
      });
    }

    const parsed = publishVersionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(400, {
        code: 'INVALID_PAYLOAD',
        message: 'Invalid publish request payload.',
        details: fieldErrorsToRecord(parsed.error.issues),
      });
    }

    const db = getDbSnapshot();
    const template = db.templates.find((tpl) => tpl.key === templateKey);
    if (!template) {
      return errorResponse(404, {
        code: 'TEMPLATE_NOT_FOUND',
        message: `Template "${templateKey}" was not found.`,
      });
    }

    const templateVersions = db.versions.filter((ver) => ver.templateKey === templateKey);
    const existingDraft = templateVersions.find(isDraft);
    if (!existingDraft) {
      return errorResponse(409, {
        code: 'NO_DRAFT_TO_PUBLISH',
        message: `Template "${templateKey}" has no saved draft to publish.`,
      });
    }

    const maxPublishedNumber = templateVersions
      .filter(isPublished)
      .reduce((max, ver) => Math.max(max, ver.versionNumber), 0);
    const nextVersionNumber = maxPublishedNumber + 1;
    const nowIso = new Date().toISOString();

    const publishedVersion: PublishedTemplateVersion = {
      versionId: `${templateKey}@v${nextVersionNumber}`,
      versionNumber: nextVersionNumber,
      templateKey,
      status: 'published',
      schema: structuredClone(existingDraft.schema),
      uiSchema: structuredClone(existingDraft.uiSchema),
      changeSummary: parsed.data.changeSummary,
      author: parsed.data.author ?? existingDraft.author,
      updatedAt: nowIso,
      publishedAt: nowIso,
    };

    // Replace the draft entry with the newly minted immutable published version; prior published versions stay untouched.
    const nextVersions: TemplateVersion[] = [
      ...db.versions.filter((ver) => ver.versionId !== existingDraft.versionId),
      publishedVersion,
    ];

    const nextTemplates = db.templates.map((tpl) =>
      tpl.key === templateKey
        ? {
            ...tpl,
            activeVersionId: publishedVersion.versionId,
            updatedAt: nowIso,
          }
        : tpl,
    );

    saveDbSnapshot({
      ...db,
      templates: nextTemplates,
      versions: nextVersions,
    });

    return HttpResponse.json(publishedVersion, { status: 201 });
  }),
];
