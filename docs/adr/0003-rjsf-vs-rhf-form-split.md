# ADR 0003 — Form Library Split: RJSF vs React Hook Form + Zod

- **Status:** Accepted (Phase 4)
- **Context:** CaseSpec has two fundamentally different kinds of forms:
  1. **Dynamic, admin-authored intake forms** whose fields, validation rules, and conditional branches come from versioned JSON Schemas at runtime (and are live-previewed inside Template Studio).
  2. **Static, developer-authored application forms** with fixed fields and strong compile-time contracts (reviewer disposition, template metadata).

## Decision

- **Use `@rjsf/core` + `@rjsf/mui` (AJV8)** for all runtime JSON Schema forms:
  - Dynamic intake portal (`/submit/:templateKey`, Phase 4)
  - Template Studio live preview (`/studio`, Phase 8)
  - Case dossier read-only submission view against the exact submitted `versionId` (Phase 6)
- **Use React Hook Form + Zod (`@hookform/resolvers`)** for all static fixed forms:
  - Reviewer disposition panel (Approve / Reject / Request Info, Phase 6)
  - Template Studio metadata editor (Phase 8)

## Rationale & Trade-offs

- Trying to force dynamic JSON Schemas into RHF/Zod would require rebuilding RJSF's schema interpreter, conditional `if/then` evaluation, and AJV8 error mapping by hand.
- Conversely, using RJSF for static forms adds unnecessary JSON Schema ceremony where plain TypeScript + Zod discriminated unions provide tighter UX control (such as keeping a typed rejection note mounted after an HTTP 500 rollback).
- Both layers share the exact same custom MUI v7 theme tokens, so applicants and reviewers experience one cohesive visual system.
- Note on React Hook Form + Zod v4 + `@hookform/resolvers@5`: avoid fixed `useForm<T>` generics and let `zodResolver` infer types cleanly.
