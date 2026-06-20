# Implementation Plan: UX/UI do Chat WhatsApp

**Branch**: `006-chat-whatsapp-ux` | **Date**: 2026-06-19 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-chat-whatsapp-ux/spec.md`

## Summary

Evoluir o modulo `/chat` para uma experiencia operacional inspirada no WhatsApp: lista de conversas mais escaneavel, conversa ativa com bolhas e cabecalho de contato, rolagem independente entre lista e historico, experiencia responsiva para mobile e acoes comerciais preservadas sem poluir a tela.

A abordagem tecnica deve reaproveitar a integracao WhatsApp ja existente, os dados atuais de `conversations`, `messages`, `message_attachments`, `customers` e o fluxo de sincronizacao/envio. A feature e majoritariamente de UI/UX, mas pode adicionar campos opcionais de apresentacao de contato caso a fonte de dados atual nao comporte foto de perfil ou nome salvo. Permissoes ADMIN/Colaborador, envio, sincronizacao, vinculo de cliente e criacao de pedido devem continuar respeitando as regras existentes.

## Technical Context

**Language/Version**: TypeScript, React 19, TanStack Start, Vite

**Primary Dependencies**: TanStack Router, TanStack Query, Supabase, shadcn/ui, lucide-react, sonner

**Storage**: Supabase Postgres com migrations em `supabase/migrations/`; tabelas atuais relevantes: `conversations`, `messages`, `message_attachments`, `customers`, `profiles`, `whatsapp_sessions`, `whatsapp_qr_attempts`. Possivel extensao opcional em `conversations` para metadados de perfil visual quando disponivel pelo provedor.

**Testing**: `npm run typecheck`, `npm run build`; verificacao visual/browser de `/chat` em desktop e mobile; teste manual de lista longa, conversa longa, conversa vinculada, conversa nao vinculada, sincronizacao e estado desconectado/conectado.

**Target Platform**: Web application autenticada para desktop e mobile

**Project Type**: Single TanStack Start web app with Supabase backend services

**Performance Goals**: Conversa selecionada deve abrir visualmente em ate 1 segundo apos clique quando os dados ja estiverem carregados; listas com pelo menos 50 conversas devem permanecer escaneaveis; historico longo deve manter rolagem fluida sem deslocar a lista lateral; layout mobile nao deve exigir rolagem horizontal.

**Constraints**: CRM operacional autenticado da Arenitos Moller; ADMIN gerencia conexao WhatsApp; ADMIN e Colaborador atendem conversas e executam acoes comerciais permitidas; interface deve ser inspirada no WhatsApp sem copiar branding protegido; credenciais e dados sensiveis continuam isolados no servidor.

**Scale/Scope**: Uma sessao WhatsApp corporativa, multiplos usuarios internos simultaneos, dezenas/centenas de conversas e historicos com mensagens de texto, imagem, audio e documento.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **CRM scope**: PASS. A feature melhora diretamente o modulo de atendimento WhatsApp do CRM Arenitos Moller.
- **WhatsApp linkage**: PASS. O plano preserva telefone, conversa, direcao, timestamps, status e vinculo com cliente; adiciona foco de apresentacao para identidade de contato e avatar.
- **Production and stock integrity**: PASS. A feature nao altera pedidos, kanban, producao ou estoque; a criacao de pedido a partir do chat permanece no fluxo existente.
- **Secure multi-user access**: PASS. ADMIN-only continua restrito a conexao/desconexao; ADMIN e Colaborador continuam usando conversas e acoes comerciais conforme regras existentes.
- **Verification**: PASS. Checks incluem typecheck, build e verificacao visual/browser da rota `/chat` em desktop/mobile, alem de fluxos com conversas vinculadas, nao vinculadas e sincronizacao.

## Project Structure

### Documentation (this feature)

```text
specs/006-chat-whatsapp-ux/
+-- plan.md
+-- research.md
+-- data-model.md
+-- quickstart.md
+-- contracts/
|   +-- whatsapp-chat-ui.md
+-- checklists/
|   +-- requirements.md
```

### Source Code (repository root)

```text
src/
+-- components/
|   +-- WhatsappConnectionPanel.tsx
|   +-- WhatsappConversationList.tsx
|   +-- WhatsappMessageThread.tsx
|   +-- WhatsappMessageComposer.tsx
|   +-- WhatsappCustomerDialog.tsx
|   +-- WhatsappCustomerLinker.tsx
|   +-- ui/
+-- integrations/
|   +-- supabase/
+-- lib/
|   +-- whatsapp.functions.ts
|   +-- whatsapp-session.ts
|   +-- whatsapp-conversations.ts
|   +-- whatsapp-customers.ts
|   +-- whatsapp-format.ts
|   +-- whatsapp-status.ts
|   +-- whatsapp-media.ts
|   +-- evolution-api.ts
|   +-- roles.ts
+-- routes/
|   +-- _authenticated/
|       +-- chat.tsx
+-- styles.css

supabase/
+-- config.toml
+-- migrations/
```

**Structure Decision**: Manter `/chat` como tela principal e dividir a melhoria em componentes de apresentacao: lista de conversas com identidade/avatar, cabecalho da conversa ativa, thread de mensagens com bolhas, composer mais ergonomico e controles de sessao/sincronizacao menos dominantes. Alteracoes de dados devem ser opcionais e limitadas a metadados visuais de contato se necessarias; regras de envio, sincronizacao, cliente, pedido e permissao devem continuar nos helpers existentes.

## Phase 0: Research

See [research.md](research.md).

## Phase 1: Design

See [data-model.md](data-model.md), [contracts/whatsapp-chat-ui.md](contracts/whatsapp-chat-ui.md), and [quickstart.md](quickstart.md).

## Post-Design Constitution Check

- **CRM scope**: PASS. O design cobre a tela operacional de atendimento WhatsApp e suas acoes de cliente/pedido dentro do CRM.
- **WhatsApp linkage**: PASS. O modelo de apresentacao inclui conversa, mensagem, anexo, identidade do contato, foto/avatar e vinculo de cliente sem remover rastreabilidade existente.
- **Production and stock integrity**: PASS. Nenhuma mudanca planejada em kanban, producao, estoque ou regras de reserva/deducao.
- **Secure multi-user access**: PASS. Contrato de UI preserva ADMIN-only para conexao e permite uso operacional autenticado por ADMIN/Colaborador.
- **Verification**: PASS. Quickstart define verificacao desktop/mobile, lista longa, conversa longa, anexos, acoes de cliente, sincronizacao e estados vazios/erro.

## Complexity Tracking

Nenhuma violacao constitucional planejada.
