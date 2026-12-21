# CaseSpec

Dynamic intake, triage, and approval portal for regulated teams (IT hardware exceptions, insurance reimbursement claims, and vendor security questionnaires). Admins define versioned JSON Schemas; applicants fill dynamically rendered multi-step forms; reviewers triage and approve/reject cases with an immutable audit trail and paper-ready print summaries.

> **Backend note:** CaseSpec ships with **no real backend**. A dual-mode MSW v2 + `localStorage`-seeded mock API provides simulated latency (200–700ms), 60 realistic cases with SLA dates computed relative to `Date.now()`, and a one-shot **Force next request to 500** toggle in the AppBar (`Env: local`) to demonstrate failure rollback and retry flows.

---

## Problem Statement

Regulated operations teams juggle intake forms that evolve over time, strict SLA deadlines, and audit requirements where past decisions must stay legible against the exact questions asked at submission time. CaseSpec models those invariants on the frontend:

- Versioned JSON Schemas with **immutable published releases** (`v1` cases always render against `v1` labels even after `v2` is published).
- Dynamic conditional intake flows (`claimType = Medical` reveals and requires `Provider NPI` and `ICD-10 diagnosis code`).
- Server-paginated, URL-synced triage queue with bulk mutations and greyscale-safe SLA indicators.
- Optimistic reviewer dispositions that roll back cleanly on HTTP 500 while preserving the reviewer's typed note for one-click Retry.

---

## Architecture & State Ownership Matrix

Full architecture overview: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · ADRs: [0001](docs/adr/0001-state-ownership-matrix.md) · [0002](docs/adr/0002-mui-over-fluent-and-emotion.md) · [0003](docs/adr/0003-rjsf-vs-rhf-form-split.md) · [0004](docs/adr/0004-msw-localstorage-backend.md).

| Concern | Owner | Why |
| --- | --- | --- |
| Server state (cases, templates, versions, saved drafts, published) | **TanStack React Query** | Caching, `AbortSignal` cancellation, `keepPreviousData`, optimistic updates + rollback, and cache invalidation. |
| Client / ephemeral UI state (theme/density/high-contrast, bounded toast queue, queue bulk-selected IDs, studio undo/redo stack) | **Redux Toolkit** | Synchronous, deterministic, serializable UI state without duplicating server arrays. |
| Static fixed forms (reviewer disposition, template metadata) | **React Hook Form + Zod** | Uncontrolled perf, discriminated-union validation, and note retention across HTTP 500 rollbacks. |
| Runtime-schema-driven forms (intake, studio preview) | **@rjsf/core + @rjsf/mui (AJV8)** | Interprets admin-authored JSON Schemas and `if/then` conditional rules at runtime. |
| Prop-driven custom widgets (`SlaHealthBar`, `SplitPaneResizer`) | **Styled Components v6** | Strictly restricted to those 2 files via ESLint; transient `$` props prevent DOM leaks. |
| Design tokens, mixins, reset, `@media print` | **SCSS (`@use` / `@forward`)** | Single palette/density/high-contrast source of truth and greyscale-safe paper summaries. |

### Why MUI v7 Only (and Not Fluent UI)

CaseSpec standardizes on **MUI v7 on its default Emotion engine** rather than mixing MUI and Fluent UI. The primary drivers are first-party `@rjsf/mui` compatibility and single design-token coherence across every surface, focus ring, and density tier. The token-to-provider mapping in `src/app/providers/ThemeProvider.tsx` translates cleanly to Fluent UI theming patterns in enterprise repos. See [ADR 0002](docs/adr/0002-mui-over-fluent-and-emotion.md).

---

## Dependency Pinning Notes

All dependencies are pinned to exact versions (no `^` or `~`) in `package.json`:

- **`react@18.3.1` + `react-is@18.3.1` override:** MUI v7 bundles `react-is@19`; `"overrides": { "react-is": "18.3.1" }` keeps React 18 element checks aligned.
- **`msw@2.15.0`:** Dual-mode handlers run identically via Service Worker in production builds and `msw/node` in Jest 29 (`jest-fixed-jsdom`).
- **`typescript@5.9.3`:** TypeScript 7 conflicts with `ts-jest@29` and `typescript-eslint@8`.
- **`react-router@7.18.8`:** Imported directly from `"react-router"` (React 18 compatible).
- **`jest-axe@10.0.0`:** Aligned with `jest@29.7.0` (`jest-matcher-utils@29.2.2`; v11 uses `jest-matcher-utils@30.x`).
- **`@testing-library/jest-dom@6.10.0`:** Avoids v7/v8 which target Vitest 5.
- **`zod@4.6.7` + `@hookform/resolvers@5.9.2`:** Static forms intentionally omit fixed `useForm<T>` generics.
- **`@rjsf/mui@6.11.1` in Jest:** Mapped to `@rjsf/mui/lib/index.js` in `jest.config.cjs` to bypass an upstream esbuild `__toESM` double-wrap bug in `dist/index.cjs` (see [docs/TESTING.md](docs/TESTING.md)).

---

## How the Mock API Works

- **Dual-mode handlers (`src/mocks/handlers/`):** Shared verbatim between `setupWorker` in the browser (`public/mockServiceWorker.js`) and `setupServer` in Jest (`msw/node`).
- **Persistence (`src/mocks/db.ts`):** Saved in `localStorage` under `casespec.mockdb.v1` and validated with Zod on load. Corrupt or outdated snapshots reset cleanly to the 60-case seed dataset; unavailable/full storage falls back to memory.
- **Relative SLA timestamps:** Seeded `slaDueAt` values are computed relative to `Date.now()` so the queue always contains `healthy`, `at-risk`, and `breached` cases.
- **Dev controls (`Env: local` in AppBar):** Toggle **Force next request to 500** (one-shot failure, auto-clears for immediate Retry) or click **Reset seed data**.

---

## Local Development & Verification

Requires **Node `>= 22.12.0`**.

```bash
npm ci
npm run dev              # Start Vite dev server (http://localhost:5173)
npm run typecheck        # tsc --noEmit && tsc -p tsconfig.node.json --noEmit
npm run lint             # ESLint 9 flat config + boundary rules
npm test -- --runInBand  # Jest + RTL + MSW + jest-axe (real timers)
npm run test:coverage -- --runInBand
npm run build            # Production bundle + dist/mockServiceWorker.js
```

---

## Known Limitations

- **Client-local persistence:** Changes live in browser `localStorage` and are not shared across devices or tabs.
- **No authentication / RBAC:** Reviewer identity defaults to `Elena Rostova` for demo workflows.
- **Bundle size:** Initial client chunk exceeds 500 kB due to `@rjsf/*` + `ajv` bundled eagerly (lazy route splitting is a straightforward follow-up).
- **Fonts:** `IBM Plex Sans` / `IBM Plex Mono` load from Google Fonts with system sans/mono fallbacks when offline.

---

## Screenshots

Capture 3–4 real screenshots from the running app (`npm run dev` or deployed Vercel URL) and place them under `docs/screenshots/`:

- `docs/screenshots/queue.png` — Case Queue with filters, SLA health bars, and bulk action bar
- `docs/screenshots/intake.png` — Multi-step Insurance Reimbursement Claim with `Medical` conditional fields revealed
- `docs/screenshots/dossier.png` — Case Dossier split view with read-only v1 schema record, audit trail, and disposition panel
- `docs/screenshots/studio.png` — Template Studio split pane with JSON Schema editor, version chips, and live RJSF preview
