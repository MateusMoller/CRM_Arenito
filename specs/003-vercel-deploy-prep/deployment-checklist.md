# Deployment Checklist: Prototipo Vercel Preview

**Feature**: Preparacao para Hospedagem na Vercel  
**Branch**: `003-vercel-deploy-prep`  
**Target**: Public Vercel Preview URL protected by the app login  
**Data Source**: Current connected Supabase project with controlled demo-safe data  
**Client Demo Role**: ADMIN  
**Access Duration**: Active indefinitely until a responsible user records a new decision

## Project Target

- **Vercel project**: Pending
- **Vercel team/account**: Blocked - Codex Vercel integration returned `HTTP 401 token_expired` on 2026-06-15 10:53 -03:00
- **Preview URL**: Pending
- **Validated commit/branch**: `003-vercel-deploy-prep`
- **Deployment status**: Blocked until Vercel authentication is refreshed and project/env are confirmed
- **Build warnings**: Local build passes with non-blocking warnings for TanStack/Radix `use client` directives, chunk size >500 kB, and Windows builder architecture notice

## Required Preview Environment Variables

| Variable | Environment | Source | Status |
|----------|-------------|--------|--------|
| `SUPABASE_URL` | Preview | Current connected Supabase project | Present locally in `.env`; must be configured in Vercel Preview |
| `SUPABASE_PUBLISHABLE_KEY` | Preview | Current connected Supabase project | Present locally in `.env`; must be configured in Vercel Preview |
| `VITE_SUPABASE_URL` | Preview | Current connected Supabase project | Present locally in `.env`; must be configured in Vercel Preview |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Preview | Current connected Supabase project | Present locally in `.env`; must be configured in Vercel Preview |
| `SUPABASE_SERVICE_ROLE_KEY` | Preview | Supabase service role, server-side only | Required for server admin routes/functions and WhatsApp webhook persistence; never expose to browser |
| `EVOLUTION_API_URL` | Preview | Evolution API provider endpoint | Required server-side for WhatsApp QR/session/send actions |
| `EVOLUTION_API_KEY` | Preview | Evolution API provider secret | Required server-side for WhatsApp QR/session/send actions; never expose to browser |
| `EVOLUTION_INSTANCE` | Preview | Evolution API instance name | Required server-side for company WhatsApp session |
| `WHATSAPP_WEBHOOK_SECRET` | Preview | Shared webhook secret configured in provider and app | Required server-side; invalid or missing values must return 401 before persistence |

## Forbidden Public Values

These values must not be committed, exposed to the browser bundle, or shared in
client-facing notes:

- Supabase service-role key.
- Database password.
- Vercel token.
- WhatsApp provider secrets.
- Webhook secrets.
- Raw `.env` file contents.

## Local Readiness

| Check | Status | Evidence |
|-------|--------|----------|
| `.env` ignored by Git | Pass | `.gitignore` contains `.env` and `.env.*`; `git status --short -- .env .env.local` returned no staged/untracked env files |
| Vercel local folder ignored by Git | Pass | `.gitignore` contains `.vercel`; `.vercel/output` is generated locally and ignored |
| TypeScript check | Pass | `node ./node_modules/typescript/bin/tsc --noEmit` passed |
| Lint | Pass with warnings | `npx eslint .` passed with 6 Fast Refresh warnings in shared UI components |
| Production build | Pass with warnings | `npm run build` generated `.vercel/output` with Nitro preset `vercel` |
| Deploy readiness script | Pass with warnings | `npm run check:deploy` passed on 2026-06-15 |

## Published Preview Validation

| Check | Status | Evidence |
|-------|--------|----------|
| Public Preview URL opens without Vercel-level auth | Pending | Anonymous browser reaches app login |
| Anonymous visitor cannot see operational data | Pending | Direct protected routes block or redirect |
| ADMIN demo login works | Pending | ADMIN account opens authenticated app |
| `/dashboard` opens | Pending | Browser smoke test |
| `/customers` opens with controlled Supabase data | Pending | Browser smoke test |
| `/catalog` opens with controlled Supabase data | Pending | Browser smoke test |
| `/orders` opens without mutating kanban/stock | Pending | Read-only smoke test |
| `/inventory` opens without changing stock totals | Pending | Read-only smoke test |
| `/chat` opens without changing messages/webhooks | Pending | Read-only smoke test |
| Direct `/customers` refresh works after login | Pending | Browser smoke test |
| Mobile viewport has no blocking overflow | Pending | Browser smoke test |

## Access Review

- **ADMIN demo account**: Pending
- **Colaborador behavior check**: Pending
- **Access decision**: Keep active indefinitely until a responsible user records a revoke, rotate, or replace decision.
- **Post-demo review owner**: Mateus/responsavel pelo projeto, unless replaced by a later access decision

## Known Limitations

- Public Preview URL could not be generated in this session because the Vercel integration token is expired (`HTTP 401 token_expired`).
- WhatsApp inbound webhook/server-admin flows require `SUPABASE_SERVICE_ROLE_KEY`, `WHATSAPP_WEBHOOK_SECRET`, `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, and `EVOLUTION_INSTANCE` in Vercel Preview before QR, sending, and webhook validation can be tested end to end.
- Lint currently reports 6 non-blocking Fast Refresh warnings in shared UI component files.
- Build currently reports non-blocking dependency/bundle warnings from TanStack/Radix packages and bundle size.

## Final Share Decision

- **Decision**: Do not share yet
- **Safe to send to client**: No
- **Reason**: Preview URL has not been generated or validated yet because Vercel authentication is expired.
