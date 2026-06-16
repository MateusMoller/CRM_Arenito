# Implementation Plan: Modulo de Clientes CRM

**Branch**: `002-clientes-crm` | **Date**: 2026-06-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-clientes-crm/spec.md`

## Summary

Estruturar o modulo de clientes como centro operacional do CRM da Arenitos
Moller: cadastro e manutencao de dados do cliente, endereco, contato
WhatsApp, historico de pedidos, resumo comercial e preco estimado de frete.

A implementacao deve evoluir a tabela `customers` com endereco estruturado e
campos de frete estimado, reaproveitar os pedidos ja vinculados ao cliente para
historico de compras, manter rotas autenticadas `/customers` e `/customers/$id`,
e preservar a integridade de WhatsApp, pedidos, producao e estoque sem alterar
seus fluxos nesta feature.

## Technical Context

**Language/Version**: TypeScript, React 19, TanStack Start, Vite

**Primary Dependencies**: TanStack Router, TanStack Query, Supabase, shadcn/ui,
lucide-react

**Storage**: Supabase Postgres com migrations em `supabase/migrations/`

**Testing**: `npm run build`, `node ./node_modules/typescript/bin/tsc --noEmit`,
`npx eslint` nos arquivos alterados, `supabase db lint --linked`, verificacao
manual/browser de `/customers` e `/customers/:id`

**Target Platform**: Web application responsiva para desktop e aparelhos moveis

**Project Type**: Single TanStack Start web app with Supabase backend services

**Performance Goals**: Busca de cliente retorna resultados em ate 10 segundos em
base operacional comum; perfil do cliente exibe dados principais em ate 2
segundos em conexao comum; cadastro ou atualizacao de cliente em ate 2 minutos

**Constraints**: Rotas autenticadas; ADMIN e Colaborador podem cadastrar, editar
e consultar clientes; exclusao/mesclagem futura fica reservada para acao
administrativa; a feature nao altera webhooks, envio de WhatsApp, kanban,
reservas ou baixas de estoque

**Scale/Scope**: Clientes internos da Arenitos Moller, com multiplos usuarios,
historico de pedidos, contato via WhatsApp e estimativas comerciais de frete

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **CRM scope**: PASS. A feature organiza cadastro, contato, endereco,
  historico e frete estimado de clientes da Arenitos Moller.
- **WhatsApp linkage**: PASS. O telefone/WhatsApp e mantido como dado central do
  cliente e link para chat existente, sem alterar conversas, mensagens,
  webhooks ou provider identifiers.
- **Production and stock integrity**: PASS. Historico consulta pedidos e itens,
  mas nao altera status de kanban, reservas, liberacoes, deducoes, cancelamento
  ou entrega.
- **Secure multi-user access**: PASS. O modulo permanece em rota autenticada;
  ADMIN e Colaborador podem manter clientes conforme a spec, com politicas de
  banco ja aplicadas para usuarios autenticados.
- **Verification**: PASS. Verificacoes incluem build, TypeScript, ESLint,
  lint de schema Supabase, criacao/edicao de cliente, busca, detalhe,
  historico de pedidos e frete estimado.

## Project Structure

### Documentation (this feature)

```text
specs/002-clientes-crm/
+-- plan.md
+-- research.md
+-- data-model.md
+-- quickstart.md
+-- contracts/
|   +-- customers-ui.md
+-- tasks.md
```

### Source Code (repository root)

```text
src/
+-- components/
|   +-- CustomerDialog.tsx
|   +-- NewOrderDialog.tsx
|   +-- ui/
+-- integrations/
|   +-- supabase/
|       +-- client.ts
|       +-- types.ts
+-- lib/
|   +-- customer.ts
|   +-- order-status.ts
+-- routes/
|   +-- _authenticated/
|       +-- customers.tsx
|       +-- customers_.$id.tsx
|       +-- route.tsx
+-- styles.css

supabase/
+-- config.toml
+-- migrations/
```

**Structure Decision**: Manter o modulo em rotas autenticadas existentes
`/customers` e `/customers/$id`. Usar `CustomerDialog` para cadastro/edicao,
`src/lib/customer.ts` para formatacao e tipos de dominio, e migrations Supabase
para evoluir `customers` com frete estimado.

## Phase 0: Research

See [research.md](research.md).

## Phase 1: Design

See [data-model.md](data-model.md), [contracts/customers-ui.md](contracts/customers-ui.md),
and [quickstart.md](quickstart.md).

## Post-Design Constitution Check

- **CRM scope**: PASS. Entidades e telas planejadas sao especificas do CRM de
  clientes da Arenitos Moller.
- **WhatsApp linkage**: PASS. Telefone permanece linkavel ao chat, sem mudanca
  nos fluxos de mensagem.
- **Production and stock integrity**: PASS. Pedido e itens sao usados somente
  como leitura para historico e resumo comercial.
- **Secure multi-user access**: PASS. Rotas seguem autenticadas e o modelo de
  permissoes ADMIN/Colaborador e documentado.
- **Verification**: PASS. Quickstart cobre cadastro, edicao, busca, historico,
  frete estimado e responsividade.

## Complexity Tracking

Nenhuma violacao constitucional planejada.
