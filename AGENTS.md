# AGENTS.md — CaseSpec Engineering Contract

Re-read this file at the start of every phase.

## Project Overview

**CaseSpec** is a dynamic intake, triage, and approval portal for regulated teams
(insurance claims, vendor security reviews, IT exceptions). Admins define forms
as versioned JSON Schemas; applicants fill dynamically rendered forms; reviewers
triage and approve/reject cases with an immutable audit trail.

There is NO real backend: an MSW + `localStorage`-seeded mock API provides
simulated latency (200–700ms) and optional forced 500s, working identically in
the browser (Vercel) and in Jest.

## Workflow Rules

1. **One phase at a time.** At the start of each phase, give a short plan (files
   you will touch, new deps) and wait for explicit **"go ahead"**.
2. At the end of each phase, run:
   - `npm run typecheck`
   - `npm run lint`
   - `npm test`
   - `npm run build`
   Summarize the changes and **STOP**. Do not start the next phase until confirmed.
3. Never refactor or restyle work from earlier phases unless the current phase
   explicitly requires it. If unsure, ask.
4. Strict TypeScript (`strict: true`). No `any` unless justified in a comment.
5. Docs (`docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/TESTING.md`,
   `docs/adr/0001..0004`) are written progressively alongside the phases that
   implement them so they describe real, shipped code.

## Dependency Pinning Rules

- Pin **exact** versions (no `^` or `~`).
- Before installing any new dependency, verify with:
  `npm view <pkg> version peerDependencies engines`
- Report any conflicts (peer deps, Node version, React 18 support) and propose
  alternatives. Do NOT silently substitute versions.
- After installing, run `npm ls` (and `npm ls zod` /
  `npm ls react react-is @mui/material @rjsf/mui` when relevant) and inspect
  any peer warnings.
- Keep MUI on its default Emotion engine (do NOT swap in
  `@mui/styled-engine-sc`).
- Keep `react-is@18.3.1` pinned and listed in `"overrides"` for MUI v7 + React 18.
- Keep `jest-axe@10.0.0` aligned with `jest@29.7.0` (`jest-matcher-utils@29.x`).
- Keep `typescript@5.9.3` (TS 7.x conflicts with `ts-jest@29` and `typescript-eslint@8`).
- Keep `@testing-library/jest-dom@6.10.0` (v7/v8 target Vitest 5).
- Import routing directly from `"react-router"` (v7).
- Avoid fixed `useForm<T>` generics with Zod v4 + `@hookform/resolvers@5`.

## State Ownership Matrix (Enforce Everywhere)

| Concern                                                                                                   | Owner                 |
| --------------------------------------------------------------------------------------------------------- | --------------------- |
| All server state (cases, templates, versions, saved drafts, published)                                    | TanStack React Query  |
| Client/ephemeral UI state (studio unsaved undo/redo stack, queue bulk selection, toast queue, density/theme/high-contrast) | Redux Toolkit         |
| Static fixed forms (reviewer disposition, template metadata, settings)                                    | React Hook Form + Zod |
| Runtime-schema-driven forms (intake, studio preview)                                                      | RJSF                  |
| Prop-driven custom widgets (SLA health bar, studio resizer) — **ONLY these**                              | Styled Components     |
| Design tokens, mixins, `@media print`                                                                     | SCSS (`@use`/`@forward`) |

Hard boundaries:
- Never copy fetched server arrays into Redux.
- Never scatter `styled-components` outside `SlaHealthBar.tsx` and
  `SplitPaneResizer.tsx` (enforced by ESLint `no-restricted-imports`).
- With Styled Components v6, always use transient props (`$status`, `$width`,
  `$isDragging`) so custom props never leak to the DOM.
- Cross-feature imports must go through `@features/<name>` public barrels only
  (enforced by ESLint `no-restricted-imports`).
- Never use SCSS `@import`; use `@use` / `@forward` only.

## UI / Design Rules

Think "internal enterprise tool built by a careful product team"
(ServiceNow / Linear / GitHub Issues density), NOT a landing page.

- No purple/blue gradients, no glassmorphism, no glowing shadows, no hero
  sections, no "Welcome to CaseSpec" banners, no icon-in-a-circle feature grids.
- No emoji anywhere in the UI. MUI icons sparingly, only where meaningful.
- No `rounded-2xl` card-on-card layouts. Flat surfaces, 1px borders, tight
  4px-based spacing, 4px max border radius, compact density (13–14px body).
- Restrained palette in `src/styles/_tokens.scss`: neutral greys, ONE accent
  color (slate-teal), and semantic statuses (`healthy`, `at-risk`, `breached`,
  `approved`, `rejected`, `info-requested`). Never ship default MUI blue.
- Typography: `IBM Plex Sans` + `IBM Plex Mono`, explicit type scale, and
  `font-variant-numeric: tabular-nums` for case IDs, amounts, and SLA timers.
- Realistic content only (e.g. `CLM-2026-004183`). No lorem ipsum, no
  "John Doe", no "Test case 1".
- Design empty, loading (skeleton rows), and error (specific message + retry)
  states. No spinner-only screens.
- Left-aligned, asymmetric, content-first layouts. Hierarchy via weight and
  spacing, not colored boxes.
- Accessibility: visible focus rings, AA contrast, full keyboard operation,
  semantic landmarks and headings, ARIA live regions for async results and
  validation.
- Never run `jest-axe` while Jest fake timers are active.

## Engineering Standards

Apply these to every file written or modified:

1. **Contract First, Failure Modes Upfront:** Define domain types, API contracts, and invariants before writing components/hooks. Explicitly list and handle failure modes (HTTP 500, empty result, slow network, stale schema version, corrupt `localStorage`, invalid JSON). Single source of truth — derive values instead of mirroring them in Redux or extra `useState`.
2. **Make Invalid States Unrepresentable:** Strict TypeScript, zero `any` (unless justified), no unsafe `as` casts. Model mutually exclusive states with discriminated unions. Add exhaustive `switch` checks (`const _exhaustive: never = value;`). Validate untrusted boundaries at runtime (API payloads, `localStorage`, pasted Studio JSON) with Zod or AJV.
3. **Pure Cores, Thin Shells:** Extract business rules (SLA calculation, URL-filter serialization, undo/redo transitions, schema validation helpers) into pure functions with zero React, DOM, or `localStorage` imports. Keep components thin. Rule of Three before abstracting.
4. **Flat Control Flow & "Why" Comments:** Use guard clauses and early returns. Name identifiers for intent. Keep side effects explicit at call sites. Comment *why*, never *what*.
5. **Vertical Slices & Continuous Verification:** Build contract → pure logic → UI wiring → behavior test. Prefer accessible queries (`getByRole`, `getByLabelText`) over test IDs or snapshots. Respect module boundaries and avoid fixed `useForm<T>` generics with Zod v4.
6. **Treat External Boundaries as Unreliable:** Handle loading, empty, error, cancellation/stale responses, and retry cleanly. Preserve user input on failure. Clean up side effects (listeners, timers, aborted requests, submitted `templateKey:versionId` drafts).
7. **Pre-Stop Self-Review:** Before ending each phase, inspect `git diff` and report scope, failure modes, accessibility, and verification results.

## Architecture Layout

```
src/
├── app/       Composition root (App, router, store, queryClient, ThemeProvider)
├── features/  Bounded-context domains (intake, queue, dossier, studio)
├── shared/    Cross-cutting primitives (api, components, domain, state, utils)
├── mocks/     Dual-mode MSW backend (browser + Jest) + localStorage DB + seed
├── styles/    SCSS tokens, mixins, reset, print
└── test/      Test harness, renderWithProviders, smoke test
```

## Phase Status

- [x] Phase 1 — Foundation, tooling, design tokens
- [x] Phase 2 — Mock API layer (MSW + localStorage)
- [x] Phase 3 — Query layer + RTK UI slices
- [x] Phase 4 — Dynamic intake portal (RJSF)
- [x] Phase 5 — Case queue
- [x] Phase 6 — Case dossier + reviewer disposition
- [x] Phase 7 — Print dossier (SCSS)
- [x] Phase 8 — Template Studio (admin)
- [x] Phase 9 — Test hardening + accessibility pass
- [x] Phase 10 — CI, deploy, README
