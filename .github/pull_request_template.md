## Summary

- What changed and why:

## Verification Checklist

- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm run lint` passes with zero errors and zero warnings
- [ ] `npm test -- --runInBand` passes (all behavior and `jest-axe` checks)
- [ ] `npm run build` succeeds

## Engineering Contract Checks

- [ ] **State Ownership Matrix respected:** server state in React Query, ephemeral UI state in RTK (no fetched server arrays in Redux), static forms in RHF + Zod, runtime JSON Schema forms in RJSF.
- [ ] **Module boundaries respected:** cross-feature imports go through `@features/<name>` barrels only; `styled-components` restricted to `SlaHealthBar.tsx` and `SplitPaneResizer.tsx` with `$` transient props.
- [ ] **Design system compliance:** flat surfaces, 1px borders, 4px max radius, no default MUI blue, no gradients/glassmorphism/emoji, SCSS `@use`/`@forward` only.
- [ ] **Accessibility:** keyboard operation (`Tab`/`Enter`/`Arrow`/`Escape`), visible focus rings, AA contrast, ARIA live regions for async updates/errors, and `jest-axe` run with real timers only.
- [ ] **Failure modes handled:** loading skeletons, empty states, specific error messages with Retry, and user input preserved on failure.
