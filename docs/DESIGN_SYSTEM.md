# CaseSpec Design System

CaseSpec is designed as a restrained, utilitarian internal operations tool (ServiceNow / Linear / GitHub Issues density) — flat surfaces, 1px hairline borders, tight 4px-based spacing, 4px max border radius, and zero decorative gradients, glassmorphism, or emoji.

## 1. Color Tokens (`src/styles/_tokens.scss`)

- **Neutrals (Light):** canvas `#f4f5f6`, surface `#ffffff`, subtle `#f8f9fa`, hover `#eff2f4`, border `#d8dde2`, ink `#172026` / `#4b5763` / `#5f6b77`.
- **Neutrals (Dark):** canvas `#101418`, surface `#161b21`, subtle `#1c222a`, border `#2d3640`, ink `#e6ebef` / `#b0bcc7` / `#8b97a3`.
- **Single Accent (Slate Teal):** `#0f5c6e` light (hover `#0b4756`, subtle `#e8f1f3`) / `#58b0c2` dark. Never uses default MUI blue.
- **Semantic Statuses:**
  - `healthy` / `approved`: green family (`#1a5d3a` on `#eaf4ee`, dark `#69c591` on `#13261c`)
  - `at-risk`: amber family (`#7d5200` on `#fdf4e3`, dark `#e3b354` on `#292112`)
  - `breached` / `rejected`: crimson family (`#912018` on `#fdecea`, dark `#f07e76` on `#2b1715`)
  - `info-requested`: accent slate-teal family (`#0f5c6e` on `#e8f1f3`)
- **High-Contrast Mode (`[data-high-contrast='true']`):** pure `#000000` / `#ffffff` surface contrast, 2px borders, high-visibility focus rings, reinforced semantic pairs.

## 2. Typography

- **Sans:** `IBM Plex Sans` (weights 400, 500, 600, 700)
- **Mono:** `IBM Plex Mono` (weights 400, 500, 600) — used for case IDs (`CLM-2026-004183`), schema version IDs, timestamps, and environment badges.
- **Numeric Alignment:** `font-variant-numeric: tabular-nums` (`@include tabular-nums` / `.cs-tabular`) on all case IDs, dollar amounts, SLA timers, counts, and timestamps.
- **Scale:** `xs` 12px · `sm` 13px · `base` 14px · `md` 15px · `lg` 18px · `xl` 22px.

## 3. Density Scale

Controlled via Redux `uiSlice` → `document.documentElement.dataset.density` and mirrored into both CSS custom properties and MUI theme overrides:

| Token | Compact (default) | Comfortable |
| --- | --- | --- |
| Table row height | `36px` | `44px` |
| Cell padding | `6px 12px` | `10px 16px` |
| Control height | `32px` | `36px` |

## 4. Print Rules (`src/styles/_print.scss`, `src/features/dossier/styles/_print-dossier.scss`)

- Uses SCSS `@use` / `@forward` only (never `@import`).
- `@page { margin: 16mm 14mm; }`.
- Hides shell chrome (`AppBar`, `Drawer`, `ToastHost`, `DevPanel`, Back link, Print button, Disposition form) via `.cs-no-print`.
- Displays `.cs-print-only` formal record header (`PrintDossierHeader`) with Case ID, immutable `versionId`, decision/reviewer, SLA status, and generation timestamp.
- Forces white background, black text, crisp borders, and greyscale-safe chips/progress bars regardless of active dark or high-contrast theme.
- Uses `break-inside: avoid` on record sections and individual audit entries, and `break-after: avoid` on section headings.

## 5. Accessibility Standards

- Visible `:focus-visible` outlines using `--cs-focus-ring`.
- Skip link (`Skip to main content`) in `AppShell`.
- Color is never the sole indicator of meaning (`SlaHealthBar` always pairs bar geometry with explicit status text and `role="progressbar"` attributes).
- ARIA live regions (`role="status"` / `role="alert"`) announce validation errors, async queue counts, draft autosave status, and mutation failures.
- Honors `prefers-reduced-motion: reduce`.
