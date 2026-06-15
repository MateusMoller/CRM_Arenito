# Feature Specification: Preparacao para Hospedagem na Vercel

**Feature Branch**: `003-vercel-deploy-prep`

**Created**: 2026-06-15

**Status**: Draft

**Input**: User description: "Preparar o app para hospedagem na Vercel para disponibilizar um prototipo ao cliente ver como esta ficando a plataforma."

## Clarifications

### Session 2026-06-15

- Q: Como a URL do prototipo deve ser protegida para o cliente acessar? -> A: URL publica, protegida apenas pelo login do app.
- Q: Quais dados o prototipo publicado deve usar na demonstracao? -> A: Dados atuais/controlados do Supabase ja conectado.
- Q: Qual ambiente da Vercel deve ser usado para enviar o prototipo ao cliente? -> A: Vercel Preview.
- Q: Por quanto tempo o acesso ao prototipo deve permanecer ativo apos o envio ao cliente? -> A: Manter ativo indefinidamente ate nova decisao.
- Q: Qual perfil de usuario o cliente deve usar para avaliar o prototipo? -> A: Usuario ADMIN.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publicar prototipo acessivel ao cliente (Priority: P1)

Como responsavel pelo projeto, quero disponibilizar uma versao online do CRM para que o cliente possa acessar o prototipo e avaliar o andamento da plataforma sem depender do ambiente local do desenvolvedor.

**Why this priority**: Sem uma publicacao acessivel, o cliente nao consegue validar a experiencia real da plataforma e o projeto fica limitado a demonstracoes locais.

**Independent Test**: Acessar a URL publica do prototipo em uma janela anonima, autenticar com um usuario ADMIN de demonstracao e navegar pelos modulos principais.

**Acceptance Scenarios**:

1. **Given** que o prototipo foi publicado em uma URL publica, **When** o cliente acessa a URL, **Then** a aplicacao carrega a tela de autenticacao do app sem exigir protecao adicional da hospedagem.
2. **Given** um usuario ADMIN autorizado para demonstracao, **When** ele faz login no prototipo publicado, **Then** consegue acessar painel, clientes, catalogo, pedidos, estoque e chat conforme permissoes existentes.
3. **Given** uma pessoa sem login, **When** ela tenta acessar uma rota operacional diretamente, **Then** nao consegue visualizar dados internos.

---

### User Story 2 - Validar ambiente de demonstracao (Priority: P2)

Como responsavel pelo projeto, quero garantir que o ambiente publicado use as configuracoes corretas para evitar demonstrar uma versao quebrada, com conexoes ausentes ou dados inconsistentes.

**Why this priority**: Um prototipo publicado com variaveis erradas, build incompativel ou conexao ausente com o backend causa perda de confianca na demonstracao.

**Independent Test**: Publicar a versao de preview, executar o roteiro de validacao e confirmar que as funcionalidades principais conectadas ao Supabase atual respondem corretamente com dados controlados para demonstracao.

**Acceptance Scenarios**:

1. **Given** que as configuracoes de ambiente foram cadastradas, **When** o prototipo e publicado, **Then** os modulos que dependem do backend carregam dados sem mensagens tecnicas para o cliente.
2. **Given** que uma publicacao falha, **When** o responsavel consulta o resultado da publicacao, **Then** identifica claramente qual etapa falhou antes de enviar a URL ao cliente.
3. **Given** que o cliente acessa a URL em desktop ou celular, **When** navega pela plataforma, **Then** a experiencia permanece responsiva e sem telas em branco.

---

### User Story 3 - Proteger o prototipo durante avaliacao (Priority: P3)

Como responsavel pelo projeto, quero que o prototipo publicado preserve seguranca basica e controle de acesso para que dados operacionais nao fiquem publicos durante a avaliacao do cliente.

**Why this priority**: Mesmo sendo prototipo, a plataforma contem dados de CRM e deve demonstrar desde cedo o padrao minimo de protecao esperado pela Arenitos Moller.

**Independent Test**: Tentar acessar rotas internas sem autenticacao, revisar o usuario ADMIN de demonstracao e confirmar que somente usuarios autorizados entram no app.

**Acceptance Scenarios**:

1. **Given** um visitante nao autenticado, **When** ele acessa uma URL operacional do prototipo, **Then** e redirecionado ou bloqueado antes de visualizar dados.
2. **Given** um usuario ADMIN de demonstracao, **When** ele acessa a plataforma, **Then** ve a experiencia administrativa esperada para avaliacao do prototipo.
3. **Given** que a URL foi compartilhada com o cliente, **When** a avaliacao continua apos a primeira demonstracao, **Then** o acesso permanece ativo ate nova decisao do responsavel e pode ser revisado ou revogado sem alterar dados de producao indevidamente.

### Edge Cases

- A publicacao deve falhar de forma detectavel se alguma configuracao obrigatoria estiver ausente.
- A aplicacao publicada nao deve expor chaves privadas, senhas, tokens administrativos ou arquivos locais.
- Uma URL antiga de preview pode continuar existindo; o responsavel deve saber qual URL enviar ao cliente.
- O prototipo deve lidar com recarregamento direto em rotas internas, como clientes ou catalogo.
- A demonstracao deve continuar utilizavel em celular mesmo que algumas funcionalidades ainda estejam em evolucao.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a publishable prototype URL that can be accessed outside the developer machine.
- **FR-002**: System MUST keep the prototype URL publicly reachable while requiring app authentication before showing CRM operational data.
- **FR-003**: System MUST preserve existing ADMIN and Colaborador access rules in the published prototype.
- **FR-004**: System MUST define the environment settings required for the published prototype before the URL is shared with the client.
- **FR-005**: System MUST verify that backend-dependent modules load successfully against the current connected Supabase project using controlled data suitable for demonstration.
- **FR-006**: System MUST provide a validation checklist for the responsible user to run before sending the prototype URL to the client.
- **FR-007**: System MUST make build or publication failures visible enough that the responsible user can decide not to share a broken URL.
- **FR-008**: System MUST support direct browser refresh and direct URL access for authenticated routes used in the client demonstration.
- **FR-009**: System MUST avoid exposing local-only files, private credentials, service-role credentials, database passwords, or administrative tokens in the client-accessible prototype.
- **FR-010**: System MUST document which Vercel Preview URL is safe to share with the client and clearly state that Production launch is outside this prototype step.
- **FR-011**: System MUST preserve existing CRM behavior for customers, catalog, orders, inventory, and WhatsApp chat while preparing the prototype for hosting.
- **FR-012**: System MUST provide a rollback or recovery expectation if the latest published prototype is not suitable for client review.
- **FR-013**: System MUST keep the prototype access active after sharing until the responsible user explicitly decides to revoke, rotate, or replace the access.
- **FR-AUTH**: The published prototype MUST preserve existing ADMIN and Colaborador behavior, and the client demonstration account MUST use the ADMIN role unless a later access decision changes it.
- **FR-WHATSAPP**: This feature MUST NOT change WhatsApp phone, conversation, inbound message, outbound message, or webhook behavior; it only validates that existing chat screens remain accessible after publication.
- **FR-PRODUCTION**: This feature MUST NOT change order kanban status transitions or production sequencing; it only validates that published screens preserve existing behavior.
- **FR-STOCK**: This feature MUST NOT change available stock, reserved stock, cancellation, or delivery behavior; it only validates that published screens preserve existing behavior.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The responsible user can open a public prototype URL and reach the login screen in under 10 seconds on a common broadband connection.
- **SC-002**: An authorized ADMIN demo user can complete login and open at least five main CRM modules in under 5 minutes during a demonstration rehearsal.
- **SC-003**: Unauthorized visitors cannot view operational CRM data when accessing protected URLs directly.
- **SC-004**: The pre-share validation checklist is completed with zero critical failures before the client receives the URL.
- **SC-005**: The prototype remains usable on a mobile viewport without horizontal overflow or blocked primary navigation in the demonstrated modules.
- **SC-006**: 100% of required environment settings for the prototype are identified before publication.
- **SC-007**: The client receives a validated Vercel Preview URL, not a Production launch URL, for this prototype review.
- **SC-008**: Prototype access remains available after the first demonstration until a responsible user records a new access decision.
- **SC-CRM**: A staff user can complete the target CRM workflow from customer context to WhatsApp/order/stock outcome without leaving the authenticated app.
- **SC-SECURITY**: Unauthorized users cannot access operational data, and Colaborador users cannot perform ADMIN-only actions.

## Assumptions

- The prototype is intended for client review and feedback, not final production launch.
- Existing authentication, roles, Supabase project, and CRM modules will be reused.
- The client will receive credentials for an authorized ADMIN demonstration user instead of open public access.
- The published prototype will use current controlled data from the connected Supabase project, as long as access remains authenticated and no inappropriate real customer data is intentionally exposed for the demonstration.
- Final domain, branding polish, analytics, monitoring, Production promotion, and production hardening are outside this prototype-readiness feature unless explicitly requested later.
