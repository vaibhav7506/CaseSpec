# ADR 0002 — MUI v7 (Emotion) over Fluent UI

- **Status:** Accepted (Phase 1, documented in Phase 10)
- **Context:** CaseSpec is an enterprise intake and triage portal that renders dynamic forms from admin-authored JSON Schemas via `@rjsf/core` v6 while maintaining a tight, consistent, flat internal-tool design system.

## Decision

1. **Standardize on MUI v7 (`@mui/material@7.3.11`) as the single component library — do NOT mix MUI and Fluent UI.**
2. **Keep MUI on its default Emotion engine** (`@emotion/react` + `@emotion/styled`) instead of swapping in `@mui/styled-engine-sc`.
3. **Restrict `styled-components` v6 strictly to two continuous prop-driven custom widgets** (`SlaHealthBar.tsx` and `SplitPaneResizer.tsx`), enforced by ESLint `no-restricted-imports`.

## Rationale

- **First-party `@rjsf/mui` compatibility:** `@rjsf/mui@6.11.1` targets `@mui/material@7` directly (there is no equivalent official `@rjsf` Fluent UI v9 theme with comparable maturity).
- **Single design-token coherence:** Customizing one library via `src/styles/_tokens.scss` and `src/app/providers/ThemeProvider.tsx` eliminates mismatched focus rings, typography scales, border radii, and dark/high-contrast behaviors across pages.
- **Transferable theming architecture:** CaseSpec maps abstract design tokens (canvas, surface, hairline border, single slate-teal accent, semantic statuses, density scale, high-contrast overrides) into MUI theme overrides. That same token-to-provider mapping translates directly to Fluent UI `createLightTheme` / `FluentProvider` if a team uses Fluent UI in production.
- **React 18 safety:** MUI v7 bundles `react-is@19`, so `package.json` explicitly pins `react-is@18.3.1` and lists `"overrides": { "react-is": "18.3.1" }`.

## Trade-offs

- **Pros:** Cohesive UI with zero default MUI blue, clean Emotion runtime compatibility with `@rjsf/mui`, and zero dual-library bundle bloat.
- **Cons:** `@rjsf/mui@6.11.1` ships an esbuild `__toESM` interop bug in `dist/index.cjs` requiring a Jest `moduleNameMapper` alias to `@rjsf/mui/lib/index.js` (documented in `docs/TESTING.md`).
