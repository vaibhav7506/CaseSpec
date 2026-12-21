# CaseSpec Testing Guide

## Stack & Harness

- **Runner:** Jest `29.7.0` with `ts-jest@29.4.15` and `jest-fixed-jsdom@0.0.11`.
- **UI Testing:** `@testing-library/react@16.3.3` + `@testing-library/user-event@14.6.15` + `@testing-library/jest-dom@6.10.0`.
- **Network Mocking:** MSW v2 (`msw/node`) sharing the exact same handlers (`src/mocks/handlers/`) as the browser worker.
- **Accessibility:** `jest-axe@10.0.0` (aligned with Jest 29 via `jest-matcher-utils@29.2.2`).

## Key Configuration Notes (`jest.config.cjs`)

1. **`jest.config.cjs` instead of `jest.config.ts`:** Jest 29 requires `ts-node` to load `.ts` config files; using `.cjs` avoids adding an extra dev dependency.
2. **`@rjsf/mui` moduleNameMapper workaround:** `@rjsf/mui@6.11.1/dist/index.cjs` calls esbuild's `__toESM(require('@mui/material/*'), 1)` (`isNodeMode = true`), which double-wraps MUI's `__esModule: true` CJS exports. `jest.config.cjs` maps `^@rjsf/mui$` to `@rjsf/mui/lib/index.js` transformed by `ts-jest`.
3. **ESM-only transitive dependencies:** `@rjsf/mui/lib`, `@x0k/json-schema-merge`, `msw`, `@mswjs`, `@open-draft`, `until-async`, `rettime`, `headers-polyfill`, `outvariant`, `is-node-process`, and `strict-event-emitter` are allowlisted in `transformIgnorePatterns`.
4. **Global MSW lifecycle (`src/test/setupTests.ts`):** `beforeAll` starts `server.listen({ onUnhandledRequest: 'error' })`; `afterEach` resets handlers, clears `forceNextError`, and restores clean seed data.

## Conventions

- Use `renderWithProviders()` from `@test/renderWithProviders` — it provides an isolated Redux store (`createAppStore`), fresh `QueryClient` (`retry: false`), `ConnectedThemeProvider`, `MemoryRouter`, and optional `ToastHost`.
- Query by accessible role/label (`getByRole`, `getByLabelText`, `findByRole`) over test IDs or snapshots.
- Cover both happy paths and failure paths (validation errors, HTTP 500 rollbacks, note retention, retry flows, corrupt `localStorage` recovery).
- **Critical rule:** Never run `jest-axe` while Jest fake timers are active (axe schedules real timers internally and will hang).
- Run `npm test -- --runInBand` for predictable parallel-free execution on resource-constrained machines, and `npm run test:coverage -- --runInBand` for coverage reports.
