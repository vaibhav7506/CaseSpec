# CaseSpec Architecture

CaseSpec is organized around bounded-context feature modules (`intake`, `queue`, `dossier`, `studio`), a shared cross-cutting layer, a thin composition root (`src/app/`), and a dual-mode MSW + `localStorage` mock backend.

## 1. High-Level Data Flow

```mermaid
flowchart LR
  UI["React Feature Views"] --> RQ["TanStack React Query (Server Cache)"]
  UI --> RTK["Redux Toolkit (UI State Only)"]
  UI --> RHF["React Hook Form + Zod (Static Forms)"]
  UI --> RJSF["RJSF + AJV8 (Dynamic Schemas)"]
  RQ --> HTTP["httpClient.ts (AbortSignal + Zod)"]
  HTTP --> MSW["MSW v2 Handlers (Browser SW / Jest Node)"]
  MSW --> DB["db.ts (localStorage + Zod + Seed)"]
```

## 2. Folder Structure

```
src/
├── app/       Composition root (App, router, store, queryClient, ThemeProvider)
├── features/  Bounded-context domains (intake, queue, dossier, studio)
├── shared/    Cross-cutting primitives (api, components, domain, state, utils)
├── mocks/     Dual-mode MSW backend (browser + Jest) + localStorage DB + seed
├── styles/    SCSS tokens, mixins, reset, print (@use / @forward only)
└── test/      Test harness, renderWithProviders, smoke & jest-axe suites
```

Cross-feature imports go strictly through `@features/<name>` public barrels (enforced by ESLint `no-restricted-imports`).

## 3. State Ownership Boundaries

See [ADR 0001](adr/0001-state-ownership-matrix.md) for full rationale:
- **TanStack React Query:** cases, templates, versions, drafts, published releases.
- **Redux Toolkit:** `uiSlice` (theme/density/high-contrast), `toastSlice` (bounded queue), `queueSelection` (selected IDs only), `studioHistory` (bounded undo/redo stack).
- **React Hook Form + Zod:** reviewer disposition and studio metadata.
- **RJSF (AJV8):** dynamic multi-step intake and studio live preview.
- **Styled Components v6:** `SlaHealthBar.tsx` and `SplitPaneResizer.tsx` only (transient `$` props).
- **SCSS:** design tokens, mixins, global reset, and `@media print` dossier stylesheet.

## 4. Immutable Schema Versioning

Every `TemplateVersion` is a discriminated union (`status: 'draft' | 'published'`).
- Submitting a case stores both `templateKey` and the exact `versionId` (e.g. `it-hardware-exception@v1`).
- Editing in Template Studio writes exclusively to a separate draft record (`PUT /api/templates/:key/draft`).
- Publishing (`POST /api/templates/:key/publish`) mints a new immutable version (`@v2`, `@v3`, ...) and updates `template.activeVersionId`.
- Existing cases remain permanently rendered against the exact schema version stored in `case.versionId`.

## 5. Optimistic Updates & Failure Recovery

Reviewer dispositions (`PATCH /api/cases/:id/disposition`) use React Query's full optimistic lifecycle:
1. `onMutate`: cancels in-flight detail queries, snapshots the cached `CaseRecord`, and writes the optimistic status, disposition, and pending audit event immediately.
2. `onError`: restores the exact snapshot, surfaces an inline alert + pinned error toast with **Retry**, and keeps the reviewer's typed note/reason in React Hook Form.
3. `onSettled`: invalidates detail and queue list queries to guarantee eventual consistency.

The AppBar **Env: local** `DevPanel` exposes a one-shot **Force next request to 500** toggle so rollback and input retention can be demonstrated deterministically.
