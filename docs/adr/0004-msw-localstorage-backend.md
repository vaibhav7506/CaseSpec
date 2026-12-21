# ADR 0004 — Dual-Mode MSW + `localStorage` Mock Backend

- **Status:** Accepted (Phase 2)
- **Context:** CaseSpec is a frontend-only portal with no deployed server. It must support realistic triage workflows (filtering, sorting, pagination, optimistic updates with rollback on HTTP 500, and immutable schema versioning) identically in the browser (including production static hosting on Vercel) and in Jest tests.

## Decision

1. **Single handler surface (`src/mocks/handlers/`):** All REST endpoints (`/api/cases`, `/api/templates`, etc.) are implemented once using MSW v2 (`http` / `HttpResponse`) and shared between:
   - Browser mode via `setupWorker(...handlers)` (`src/mocks/browser.ts`) with `onUnhandledRequest: 'bypass'`.
   - Jest mode via `setupServer(...handlers)` (`src/mocks/server.ts`) inside `jest-fixed-jsdom`.
2. **Runtime-validated `localStorage` database (`src/mocks/db.ts`):**
   - Persists templates, versions, cases, and seed metadata under a versioned key (`casespec.mockdb.v1`).
   - Validates loaded snapshots with Zod at runtime. If missing, schema-version-mismatched, or corrupt, the DB resets cleanly to deterministic seed data instead of crashing or silently rendering invalid objects.
   - Falls back to an in-memory store when `localStorage` is unavailable or quota-exceeded, exposing a storage warning status.
3. **Relative SLA timestamps (`src/mocks/seed.ts`):**
   - Seeded cases (~60 across 3 templates) compute `createdAt`, `updatedAt`, and `slaDueAt` relative to `Date.now()` at seed time so the queue always contains a realistic mix of `healthy`, `at-risk`, and `breached` cases regardless of when the app is opened.
4. **Simulated latency & one-shot forced 500:**
   - Browser mode injects 200–700ms latency per request. Jest mode defaults to 0ms (configurable per test when testing loading/slow paths).
   - A one-shot `forceNextError` flag lets reviewers trigger a structured HTTP 500 (`FORCED_SERVER_ERROR`) on the next `/api/*` request, then automatically clears so Retry succeeds immediately.
5. **Immutable published versions:**
   - `TemplateVersion` uses a discriminated union (`status: 'draft'` vs `status: 'published'`). Once published, a version cannot be overwritten; editing saves to a draft and publishing always allocates the next version ID (`v2`, `v3`, ...).

## Trade-offs & Consequences

- **Pros:** Zero backend infrastructure cost; identical request/response semantics across dev, Vercel production, and Jest tests; realistic failure-path demos (forced 500 rollback).
- **Cons:** Data is scoped per browser profile; concurrent tabs do not auto-sync (acceptable for single-user portfolio evaluation). Must keep `public/mockServiceWorker.js` served cleanly with proper headers (configured in Phase 10 `vercel.json`).
