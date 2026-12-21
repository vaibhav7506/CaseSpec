# ADR 0001 — State Ownership Matrix

- **Status:** Accepted (Phase 3)
- **Context:** Mixing server caches, form drafts, ephemeral UI flags, and styling state inside a single global store leads to stale duplicates, complex invalidation bugs, and unpredictable re-renders.

## Decision

Each category of state has exactly one owner:

| Concern | Owner | Where It Lives | Why |
| --- | --- | --- | --- |
| Server state (cases, templates, versions, saved drafts, published) | TanStack React Query | `src/shared/api/` + `src/app/queryClient.ts` | Caching, deduplication, `AbortSignal` cancellation, `placeholderData`, optimistic updates + rollback, and invalidation. |
| Ephemeral / client UI state (theme/density/high-contrast, toast queue, queue bulk selection, studio undo/redo stack) | Redux Toolkit | `src/shared/state/`, `src/features/queue/state/`, `src/features/studio/state/` | Synchronous, deterministic, serializable transitions with typed hooks and zero coupling to network lifecycles. |
| Static fixed forms (reviewer disposition, template metadata) | React Hook Form + Zod | Feature components (Phases 6 & 8) | Uncontrolled perf, schema-level validation, and preserving typed notes on HTTP 500 failure. |
| Runtime-schema-driven forms (intake, studio preview) | `@rjsf/core` + `@rjsf/mui` (AJV8) | `src/features/intake/`, `src/features/studio/` | Forms defined dynamically by versioned JSON Schemas at runtime. |
| Prop-driven custom widgets (`SlaHealthBar`, `SplitPaneResizer`) | Styled Components v6 (`$` transient props) | Only those 2 files (enforced by ESLint) | Continuous prop-driven geometry/status styling without polluting the global stylesheet. |
| Design tokens, mixins, print rules | SCSS (`@use`/`@forward`) | `src/styles/` | Single palette/density/high-contrast source of truth + `@media print` dossier styling. |

## Hard Invariants Enforced by Tooling

- Never copy fetched server arrays into Redux (`selectionSlice` stores `string[]` IDs only).
- Never import `styled-components` outside `SlaHealthBar.tsx` and `SplitPaneResizer.tsx` (ESLint `no-restricted-imports`).
- Cross-feature imports must go through `@features/<name>` public barrels only (ESLint `no-restricted-imports`).
- Keep Redux state serializable (toast retry callbacks live in a small module-level map keyed by toast ID).
