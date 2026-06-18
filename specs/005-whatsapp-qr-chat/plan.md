# Implementation Plan: Integracao WhatsApp por QR Code

**Branch**: `005-whatsapp-qr-chat` | **Date**: 2026-06-17 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-whatsapp-qr-chat/spec.md`

## Summary

Evoluir o modulo `/chat` para operar a conexao WhatsApp da Arenitos Moller por QR Code, mostrando estado da sessao, permitindo leitura de conversas, envio/recebimento de texto, imagem, audio e documentos, cadastro simplificado de cliente a partir de contato do WhatsApp e abertura do detalhe do cliente a partir da conversa.

A implementacao deve aproveitar o caminho ja existente com Evolution API para envio e webhook, adicionando controles server-side para estado/conexao da instancia, validacao obrigatoria de segredo/token no webhook, persistencia de tentativas/status, suporte a anexos, enriquecimento do modelo de conversas/mensagens e acoes de vinculo com clientes. Mensagens recebidas de telefones desconhecidos criam apenas conversas; clientes sao criados/vinculados manualmente por ADMIN ou Colaborador no chat. Como o app roda em ambiente web/serverless, o CRM nao deve hospedar um cliente WhatsApp Web persistente dentro do proprio processo da aplicacao; a sessao deve permanecer no provedor/servico Evolution API, com credenciais isoladas no servidor.

## Technical Context

**Language/Version**: TypeScript, React 19, TanStack Start, Vite

**Primary Dependencies**: TanStack Router, TanStack Query, Supabase, shadcn/ui, lucide-react, sonner, Evolution API via chamadas server-side existentes

**Storage**: Supabase Postgres com migrations em `supabase/migrations/`; tabelas atuais `conversations`, `messages`, `customers`, `profiles`; novas tabelas/campos planejados para sessao WhatsApp, tentativas de QR, status de mensagens, anexos de mensagens, metadados de contato e leitura

**Testing**: `npm run typecheck`, `npm run lint`, `npm run build`; validacao de migration/RLS; smoke test autenticado de `/chat`; validacao manual do QR Code com Evolution API em ambiente configurado; teste do webhook `/api/public/webhooks/whatsapp` com e sem segredo valido; verificacao de envio/recebimento de texto, imagem, audio e documento

**Target Platform**: Web application autenticada para desktop e mobile

**Project Type**: Single TanStack Start web app with Supabase backend services

**Performance Goals**: estado de conexao carregando em ate 3 segundos; QR Code exibido em ate 30 segundos para instancia configurada; conversa recente identificavel em ate 10 segundos; cadastro simplificado de cliente em ate 60 segundos; abertura do detalhe do cliente em ate 5 segundos; mensagens e anexos suportados aparecem no historico apos sincronizacao/envio sem bloquear a conversa

**Constraints**: CRM operacional da Arenitos Moller; rotas autenticadas; ADMIN conecta/reconecta/desconecta WhatsApp; ADMIN e Colaborador visualizam todas as conversas, atendem conversas e criam/vinculam clientes pelo chat; service role e credenciais Evolution nunca expostos ao cliente; webhook publico deve validar segredo/token antes de persistir qualquer evento; mensagens recebidas de telefones desconhecidos criam apenas conversa, nunca cliente automatico; envio deve registrar intencao local e falha de entrega de forma rastreavel

**Scale/Scope**: Uma sessao WhatsApp corporativa ativa na primeira versao, multiplos usuarios internos simultaneos, dezenas/centenas de conversas e mensagens ativas, suporte inicial obrigatorio para mensagens de texto, imagem, audio e documentos

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **CRM scope**: PASS. A feature atende diretamente comunicacao WhatsApp, cadastro de cliente e acesso ao contexto comercial dentro do CRM Arenitos Moller.
- **WhatsApp linkage**: PASS. O plano cobre telefone, conversas, direcao de mensagens, timestamps, provider identifiers, anexos, estado de sessao e vinculo manual com cliente.
- **Production and stock integrity**: PASS. A feature nao altera pedidos, producao, kanban ou estoque; qualquer acesso a historico comercial ocorre pelo detalhe do cliente existente.
- **Secure multi-user access**: PASS. ADMIN fica responsavel por conectar/desconectar; ADMIN e Colaborador veem todas as conversas e podem criar/vincular clientes; credenciais e service role permanecem server-side; webhook exige segredo/token.
- **Verification**: PASS. Checks incluem typecheck, lint, build, migrations/RLS, smoke test do chat, QR, envio, midia, webhook autenticado/rejeitado e fluxo chat -> cliente.

## Project Structure

### Documentation (this feature)

```text
specs/005-whatsapp-qr-chat/
+-- plan.md
+-- research.md
+-- data-model.md
+-- quickstart.md
+-- contracts/
|   +-- whatsapp-chat.md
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
|   +-- roles.ts
|   +-- whatsapp.functions.ts
|   +-- whatsapp-session.ts
|   +-- whatsapp-conversations.ts
|   +-- whatsapp-customers.ts
|   +-- whatsapp-format.ts
|   +-- whatsapp-media.ts
|   +-- evolution-api.ts
+-- routes/
|   +-- _authenticated/
|   |   +-- chat.tsx
|   |   +-- customers_.$id.tsx
|   +-- api/
|       +-- public/
|           +-- webhooks/
|               +-- whatsapp.ts
+-- styles.css

supabase/
+-- config.toml
+-- migrations/
```

**Structure Decision**: Manter `/chat` como tela operacional principal e adicionar componentes/helper functions para estado da sessao, QR Code, envio com status, anexos e vinculo de cliente. O webhook publico existente continua sendo a entrada de mensagens recebidas, mas deve ser endurecido com segredo/token obrigatorio, normalizacao, deduplicacao, status e suporte a midia. A criacao/vinculo simplificado de cliente deve reaproveitar o modelo `customers`, ser sempre uma acao manual do usuario e abrir o detalhe existente em `/customers/$id`.

## Phase 0: Research

See [research.md](research.md).

## Phase 1: Design

See [data-model.md](data-model.md), [contracts/whatsapp-chat.md](contracts/whatsapp-chat.md), and [quickstart.md](quickstart.md).

## Post-Design Constitution Check

- **CRM scope**: PASS. Entidades e contratos conectam WhatsApp, contato, cliente e conversa dentro do CRM.
- **WhatsApp linkage**: PASS. `whatsapp_sessions`, `whatsapp_qr_attempts`, `conversations`, `messages` e `message_attachments` registram sessao, QR, telefone, direcao, timestamps, midia/anexos e identificadores externos.
- **Production and stock integrity**: PASS. Nenhuma entidade ou contrato toca status de pedido, producao ou estoque.
- **Secure multi-user access**: PASS. Contratos separam ADMIN-only para sessao WhatsApp, acesso autenticado compartilhado para todas as conversas por ADMIN/Colaborador, criacao/vinculo de cliente por ambos os perfis e validacao de segredo/token no webhook.
- **Verification**: PASS. Quickstart inclui verificacoes de QR, permissao, envio de texto/midia, webhook com/sem segredo, cadastro manual, vinculo e acesso ao cliente.

## Complexity Tracking

Nenhuma violacao constitucional planejada.
