# Implementation Plan: Desvincular Pedidos da Producao

**Branch**: `004-desvincular-producao-pedidos` | **Date**: 2026-06-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/004-desvincular-producao-pedidos/spec.md`

## Summary

Separar o compromisso comercial do cliente da execucao produtiva. Pedidos continuam representando o que o cliente comprou, inclusive quando nao ha estoque disponivel imediato, enquanto ordens de producao representam o lote que a fabrica decide produzir. Um item de pedido pode reservar parte de uma ordem maior, uma ordem pode existir sem pedido vinculado para formar estoque, e somente excedente confirmado entra no estoque disponivel.

A implementacao deve evoluir o fluxo atual de pedidos/kanban/estoque com novas entidades de ordem de producao, reserva, movimentos de estoque e historico. Ao concluir uma ordem, quantidades de cliente ficam reservadas/prontas para entrega; se a producao for menor que o reservado, a quantidade produzida sera alocada automaticamente pela ordem de criacao dos pedidos e o saldo restante ficara pendente.

## Technical Context

**Language/Version**: TypeScript, React 19, TanStack Start, Vite

**Primary Dependencies**: TanStack Router, TanStack Query, Supabase, shadcn/ui, lucide-react, sonner

**Storage**: Supabase Postgres com migrations em `supabase/migrations/`, tabelas atuais `orders`, `order_items`, `products`, `profiles`, `customers` e novas tabelas planejadas para ordens/reservas/eventos/movimentos de producao

**Testing**: `npm run typecheck`, `npm run lint`, `npm run build` ou `npm run check:deploy`; verificacao browser das rotas de pedidos, producao, estoque e detalhe do cliente; validacao de migration e RLS no Supabase

**Target Platform**: Web application autenticada para desktop e mobile

**Project Type**: Single TanStack Start web app with Supabase backend services

**Performance Goals**: Criacao de pedido sem estoque, ordem de producao e reserva em ate 2 minutos; quadro de producao carrega em ate 3 segundos para dados internos usuais; consulta de rastreabilidade pedido -> ordem em ate 30 segundos

**Constraints**: CRM operacional da Arenitos Moller; rotas autenticadas; ADMIN finaliza/cancela/ajusta producao e afeta estoque; Colaborador visualiza e move etapas permitidas; service role nunca exposto ao cliente; novas tabelas publicas devem ter RLS; estoque nao pode ser duplicado por repeticao de acao

**Scale/Scope**: Multiplos usuarios internos, dezenas/centenas de pedidos e ordens de producao ativas, produtos de catalogo/estoque da Arenitos Moller e controle por lote de um produto por ordem nesta primeira versao

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **CRM scope**: PASS. A feature atende diretamente pedidos, producao kanban e estoque da Arenitos Moller.
- **WhatsApp linkage**: PASS. O plano nao altera conversas, mensagens, webhook ou envio de WhatsApp; apenas preserva possibilidade de mostrar status ao cliente futuramente.
- **Production and stock integrity**: PASS. O plano documenta pedido sem estoque, ordem sem pedido, reserva, liberacao, atendimento parcial, excedente, entrega, cancelamento e prevencao de duplicidade de estoque.
- **Secure multi-user access**: PASS. ADMIN e Colaborador ficam definidos para UI, rotas e politicas RLS.
- **Verification**: PASS. Checks incluem TypeScript, lint, build, migration, RLS e smoke tests de pedidos, producao e estoque.

## Project Structure

### Documentation (this feature)

```text
specs/004-desvincular-producao-pedidos/
+-- plan.md
+-- research.md
+-- data-model.md
+-- quickstart.md
+-- contracts/
|   +-- production-workflow.md
+-- tasks.md
```

### Source Code (repository root)

```text
src/
+-- components/
|   +-- NewOrderDialog.tsx
|   +-- ProductionOrderDialog.tsx
|   +-- ProductionReservationPicker.tsx
|   +-- ProductionOrderDetails.tsx
|   +-- ProductionCompletionDialog.tsx
|   +-- ui/
+-- integrations/
|   +-- supabase/
+-- lib/
|   +-- order-status.ts
|   +-- production-status.ts
|   +-- production.ts
|   +-- roles.ts
+-- routes/
|   +-- _authenticated/
|       +-- orders.tsx
|       +-- production.tsx
|       +-- inventory.tsx
|       +-- customers_.$id.tsx
|       +-- route.tsx
+-- styles.css

supabase/
+-- config.toml
+-- migrations/
```

**Structure Decision**: Manter pedidos comerciais em `/orders` e criar um modulo/rota separada de producao (`/production`) para o quadro de ordens de producao. O quadro atual de pedidos deve deixar de ser a fonte de sequenciamento produtivo. A migration adiciona entidades novas em vez de reaproveitar `orders` como ordem de producao, porque pedidos e producao passam a ter ciclos de vida distintos. O fluxo de pedido deve aceitar demanda sem estoque imediato e controlar o atendimento via reserva/producao.

## Phase 0: Research

See [research.md](research.md).

## Phase 1: Design

See [data-model.md](data-model.md), [contracts/production-workflow.md](contracts/production-workflow.md), and [quickstart.md](quickstart.md).

## Post-Design Constitution Check

- **CRM scope**: PASS. Entidades e fluxos conectam cliente, pedido, producao e estoque no dominio da Arenitos Moller.
- **WhatsApp linkage**: PASS. Sem mudanca em tabelas ou fluxos WhatsApp.
- **Production and stock integrity**: PASS. `production_orders`, `production_reservations`, `stock_movements` e eventos definem rastreio e evitam duplicidade de reserva/entrada, incluindo atendimento parcial automatico e ordens para reposicao de estoque.
- **Secure multi-user access**: PASS. RLS planejada exige autenticacao; acoes de finalizacao, ajuste, cancelamento e impacto de estoque exigem ADMIN.
- **Verification**: PASS. Quickstart cobre pedido sem estoque, ordem maior que pedido, ordem sem pedido, reserva, movimentacao kanban, conclusao, entrega, excedente, cancelamento e atendimento parcial.

## Complexity Tracking

Nenhuma violacao constitucional planejada.
