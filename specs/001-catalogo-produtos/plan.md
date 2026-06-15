# Implementation Plan: Catalogo de Produtos

**Branch**: `001-catalogo-produtos` | **Date**: 2026-06-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-catalogo-produtos/spec.md`

## Summary

Criar um modulo autenticado de catalogo para Arenitos Moller onde ADMIN cadastra,
edita e inativa produtos com imagem enviada por upload, nome, unidade de medida
controlada e valor por unidade. Colaborador pode consultar o catalogo, mas nao
pode criar, editar, inativar produtos nem gerenciar unidades.

A implementacao deve reaproveitar o app TanStack Start existente, evoluir a
tabela `products`, criar unidades de medida controladas, adicionar controle de
papel ADMIN/Colaborador no banco e na UI, armazenar imagens em Supabase Storage
e entregar uma interface responsiva com foco em uso por celular.

## Technical Context

**Language/Version**: TypeScript, React 19, TanStack Start, Vite

**Primary Dependencies**: TanStack Router, TanStack Query, Supabase, shadcn/ui,
lucide-react, zod

**Storage**: Supabase Postgres com migrations em `supabase/migrations/` e
Supabase Storage para imagens de produtos

**Testing**: `bun run lint`, `bun run build`, verificacao manual/browser da rota
`/catalog` em desktop e mobile

**Target Platform**: Web application responsiva para desktop e aparelhos moveis

**Project Type**: Single TanStack Start web app with Supabase backend services

**Performance Goals**: Catalogo inicial renderiza em ate 2 segundos em conexao
movel comum; cadastro completo de produto em ate 2 minutos; imagens exibidas sem
quebrar layout mobile

**Constraints**: Rotas autenticadas; ADMIN pode criar/editar/inativar produtos e
unidades; Colaborador pode consultar; service role nao pode ser exposta no
cliente; novas tabelas expostas devem ter RLS habilitado

**Scale/Scope**: Catalogo interno da Arenitos Moller para multiplos usuarios,
preparado para vinculo futuro com pedidos, estoque e producao

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **CRM scope**: PASS. O catalogo e base operacional para produtos que serao
  usados em pedidos, estoque e producao da Arenitos Moller.
- **WhatsApp linkage**: PASS. A feature nao altera conversas, mensagens, webhook
  ou envio de WhatsApp.
- **Production and stock integrity**: PASS. O plano preserva campos atuais de
  estoque em `products` e nao altera reservas, baixas, cancelamento ou kanban.
  Produtos inativos ficam preservados para historico e nao devem ser usados em
  novos vinculos futuros.
- **Secure multi-user access**: PASS. O plano inclui perfil de usuario com role
  ADMIN/Colaborador, RLS e checks de UI para acoes administrativas.
- **Verification**: PASS. Verificacoes incluem lint, build, fluxo ADMIN,
  bloqueio Colaborador, upload de imagem e layout mobile.

## Project Structure

### Documentation (this feature)

```text
specs/001-catalogo-produtos/
+-- plan.md
+-- research.md
+-- data-model.md
+-- quickstart.md
+-- contracts/
|   +-- catalog-ui.md
+-- tasks.md
```

### Source Code (repository root)

```text
src/
+-- components/
|   +-- ProductCatalogDialog.tsx
|   +-- ui/
+-- integrations/
|   +-- supabase/
+-- lib/
|   +-- product-catalog.ts
|   +-- roles.ts
+-- routes/
|   +-- _authenticated/
|       +-- catalog.tsx
|       +-- route.tsx
+-- styles.css

supabase/
+-- config.toml
+-- migrations/
```

**Structure Decision**: Manter o projeto como app unico TanStack Start. O
catalogo fica em uma rota autenticada propria (`/catalog`) para separar dados
mestres de produto do modulo de estoque atual (`/inventory`). A migration evolui
`products` em vez de criar uma tabela paralela, porque pedidos e estoque ja
referenciam `products`.

## Phase 0: Research

See [research.md](research.md).

## Phase 1: Design

See [data-model.md](data-model.md), [contracts/catalog-ui.md](contracts/catalog-ui.md),
and [quickstart.md](quickstart.md).

## Post-Design Constitution Check

- **CRM scope**: PASS. Entidades `products` e `unit_measures` sao especificas do
  catalogo operacional.
- **WhatsApp linkage**: PASS. Sem alteracao em tabelas ou fluxos WhatsApp.
- **Production and stock integrity**: PASS. `products.active` evita novos usos
  sem apagar historico; campos de estoque existentes continuam na mesma tabela.
- **Secure multi-user access**: PASS. `profiles.role` e politicas RLS planejadas
  aplicam ADMIN/Colaborador no banco; UI reflete as mesmas permissoes.
- **Verification**: PASS. Quickstart cobre criacao ADMIN, consulta Colaborador,
  upload de imagem, inativacao e responsividade mobile.

## Complexity Tracking

Nenhuma violacao constitucional planejada.
