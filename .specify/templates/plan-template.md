# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]

**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command.

## Summary

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

**Language/Version**: TypeScript, React 19, TanStack Start, Vite

**Primary Dependencies**: TanStack Router, TanStack Query, Supabase, shadcn/ui,
lucide-react

**Storage**: Supabase Postgres with migrations under `supabase/migrations/`

**Testing**: [Project checks or NEEDS CLARIFICATION]

**Target Platform**: Web application

**Project Type**: Single TanStack Start web app with Supabase backend services

**Performance Goals**: [Domain-specific target or NEEDS CLARIFICATION]

**Constraints**: Authenticated operational CRM for Arenitos Moller with ADMIN and
Colaborador roles

**Scale/Scope**: Multiple internal users, customer conversations, production
orders, and inventory records for Arenitos Moller

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The plan MUST answer each CRM Arenito gate below:

- **CRM scope**: Does the feature directly support Arenitos Moller customer
  management, WhatsApp communication, orders, production kanban, inventory, or
  secure administration?
- **WhatsApp linkage**: If client communication is involved, are phone numbers,
  conversation history, message direction, timestamps, and provider identifiers
  accounted for?
- **Production and stock integrity**: If orders, kanban states, or inventory are
  involved, are reservation, release, deduction, cancellation, and delivery
  effects documented?
- **Secure multi-user access**: Are ADMIN and Colaborador permissions defined
  across UI, server routes, and database policies?
- **Verification**: Are focused checks listed for any authentication,
  authorization, WhatsApp, order status, or inventory accounting changes?

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── components/
├── integrations/
├── lib/
├── routes/
└── styles.css

supabase/
├── config.toml
└── migrations/
```

**Structure Decision**: [Document the selected structure and reference the real
directories captured above]

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., bypassing role policy] | [current need] | [why compliant path is insufficient] |
