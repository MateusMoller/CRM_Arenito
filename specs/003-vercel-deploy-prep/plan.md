# Implementation Plan: Preparacao para Hospedagem na Vercel

**Branch**: `003-vercel-deploy-prep` | **Date**: 2026-06-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-vercel-deploy-prep/spec.md`

## Summary

Preparar o CRM Arenito para publicacao de um prototipo online que possa ser
compartilhado com o cliente de forma autenticada. A abordagem sera validar a
compatibilidade de build, ajustar configuracoes de hospedagem quando necessario,
documentar variaveis obrigatorias, definir um checklist de pre-compartilhamento
e garantir que rotas autenticadas, Supabase e modulos principais funcionem no
ambiente publicado sem alterar regras de CRM, WhatsApp, pedidos ou estoque.

## Technical Context

**Language/Version**: TypeScript, React 19, TanStack Start, Vite, Node.js 24.x

**Primary Dependencies**: TanStack Router, TanStack Query, Supabase, shadcn/ui,
lucide-react, Nitro, Vercel hosting/runtime

**Storage**: Supabase Postgres com migrations em `supabase/migrations/`; esta
feature nao planeja alteracoes de schema

**Testing**: `node ./node_modules/typescript/bin/tsc --noEmit`, `npx eslint`,
`npm run build`, validacao de preview publicado, smoke test autenticado em
desktop e mobile, verificacao de rotas diretas e variaveis de ambiente

**Target Platform**: Web application publicada como prototipo Vercel Preview ou
Production protegida por autenticacao da aplicacao

**Project Type**: Single TanStack Start web app with Supabase backend services

**Performance Goals**: Login ou tela inicial em ate 10 segundos em conexao
comum; usuario autenticado abre ao menos cinco modulos principais em ate 5
minutos durante ensaio de demonstracao; sem overflow horizontal em viewport
mobile nos modulos demonstrados

**Constraints**: Rotas operacionais autenticadas; ADMIN e Colaborador preservam
permissoes existentes; nenhuma chave privada deve ser exposta; publicacao de
prototipo nao pode alterar mensagens WhatsApp, kanban, reservas ou estoque

**Scale/Scope**: Prototipo para avaliacao do cliente da Arenitos Moller, com
usuarios internos de demonstracao e dados operacionais controlados

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **CRM scope**: PASS. A feature habilita demonstracao online do CRM da Arenitos
  Moller sem transformar o produto em SaaS generico.
- **WhatsApp linkage**: PASS. A feature nao muda telefone, conversa, mensagens,
  webhooks ou provider identifiers; apenas valida que as telas existentes seguem
  acessiveis no prototipo publicado.
- **Production and stock integrity**: PASS. A feature nao altera pedidos,
  status de kanban, reservas, liberacoes, deducoes, cancelamento ou entrega.
- **Secure multi-user access**: PASS. O prototipo deve manter autenticacao e
  regras existentes de ADMIN e Colaborador; visitantes nao autenticados nao
  podem ver dados operacionais.
- **Verification**: PASS. O plano inclui build, typecheck, lint, verificacao de
  variaveis, preview publicado, acesso anonimo bloqueado, login autenticado,
  rotas diretas, desktop/mobile e smoke dos modulos principais.

## Project Structure

### Documentation (this feature)

```text
specs/003-vercel-deploy-prep/
+-- plan.md
+-- research.md
+-- data-model.md
+-- quickstart.md
+-- contracts/
|   +-- deployment-readiness.md
+-- tasks.md
```

### Source Code (repository root)

```text
src/
+-- components/
+-- integrations/
|   +-- supabase/
+-- lib/
+-- routes/
+-- styles.css

supabase/
+-- config.toml
+-- migrations/

package.json
vite.config.ts
.node-version
.nvmrc
.env
```

**Structure Decision**: Manter a aplicacao como TanStack Start existente,
ajustando somente arquivos de configuracao de build/hospedagem e documentacao de
deploy quando necessario. A feature nao deve criar novos modulos de dominio nem
alterar migrations Supabase.

## Phase 0: Research

See [research.md](research.md).

## Phase 1: Design

See [data-model.md](data-model.md), [contracts/deployment-readiness.md](contracts/deployment-readiness.md),
and [quickstart.md](quickstart.md).

## Post-Design Constitution Check

- **CRM scope**: PASS. Os artefatos de design focam em publicar o CRM atual para
  avaliacao da Arenitos Moller.
- **WhatsApp linkage**: PASS. O contrato exige smoke test do chat sem alterar
  mensagens ou webhooks.
- **Production and stock integrity**: PASS. O contrato exige smoke test de
  pedidos/estoque sem alterar regras operacionais.
- **Secure multi-user access**: PASS. O contrato e quickstart exigem bloqueio de
  acesso anonimo e login com usuario autorizado.
- **Verification**: PASS. Quickstart e contrato definem verificacoes locais,
  publicacao, ambiente, mobile, rotas diretas e URL final compartilhavel.

## Complexity Tracking

Nenhuma violacao constitucional planejada.
