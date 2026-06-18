# Feature Specification: Integracao WhatsApp por QR Code

**Feature Branch**: `005-whatsapp-qr-chat`

**Created**: 2026-06-17

**Status**: Draft

**Input**: User description: "Criar uma especificacao da integracao com o WhatsApp. No modulo de Chat WhatsApp deve ser feita a conexao por meio de QR code, semelhante ao acesso do WhatsApp Web, deve ser possivel salvar contatos de jeito simplificado na base de clientes da ferramenta, e ter acesso a aba do cliente por meio do chat."

## Clarifications

### Session 2026-06-17

- Q: Quando chegar uma mensagem de um telefone ainda nao cadastrado, o sistema deve criar cliente automaticamente ou aguardar acao do usuario? -> A: Mensagens recebidas criam apenas conversa; cliente so e criado/vinculado manualmente pelo chat.
- Q: Quais perfis podem criar ou vincular clientes a partir do chat? -> A: ADMIN e Colaborador podem criar/vincular clientes pelo chat.
- Q: O webhook publico do WhatsApp deve exigir segredo/token para aceitar eventos? -> A: Webhook WhatsApp deve exigir segredo/token compartilhado antes de aceitar eventos.
- Q: Quais tipos de mensagem devem ser suportados na primeira versao? -> A: Suportar texto, imagem, audio e documentos ja na primeira versao.
- Q: Quais usuarios podem visualizar as conversas do WhatsApp? -> A: ADMIN e Colaborador veem todas as conversas do WhatsApp.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Conectar WhatsApp por QR Code (Priority: P1)

Como usuario autenticado do CRM, quero conectar o WhatsApp da empresa ao modulo de Chat WhatsApp usando um QR Code parecido com o WhatsApp Web, para centralizar as conversas dos clientes dentro da plataforma.

**Why this priority**: Sem a conexao ativa do WhatsApp, o modulo de chat nao consegue entregar o principal valor da funcionalidade: visualizar e operar conversas reais com clientes.

**Independent Test**: Pode ser testado acessando o modulo de Chat WhatsApp sem uma sessao conectada, iniciando a conexao, lendo o QR Code com o celular autorizado da empresa e confirmando que o sistema passa a exibir o estado conectado e as conversas disponiveis.

**Acceptance Scenarios**:

1. **Given** que nao existe sessao WhatsApp conectada, **When** um usuario autorizado abre o modulo de Chat WhatsApp, **Then** o sistema mostra a opcao de iniciar conexao por QR Code.
2. **Given** que o QR Code esta visivel, **When** o responsavel faz a leitura pelo WhatsApp da empresa, **Then** o sistema confirma a conexao e libera a visualizacao das conversas.
3. **Given** que a sessao WhatsApp expirou, foi desconectada ou falhou, **When** o usuario abre o modulo de Chat WhatsApp, **Then** o sistema mostra o estado de desconectado e permite gerar uma nova conexao por QR Code.
4. **Given** que um usuario sem permissao administrativa acessa o modulo, **When** tenta conectar, reconectar ou desconectar a sessao WhatsApp, **Then** o sistema bloqueia a acao e orienta que um ADMIN realize a operacao.

---

### User Story 2 - Atender conversas no Chat WhatsApp (Priority: P2)

Como colaborador da Arenitos Moller, quero ver as conversas do WhatsApp em uma tela simples de chat, para acompanhar mensagens recebidas e responder clientes sem sair do CRM.

**Why this priority**: Depois da conexao, a operacao diaria depende de conseguir localizar conversas, ler historico e responder clientes com rapidez.

**Independent Test**: Pode ser testado abrindo o Chat WhatsApp conectado, selecionando uma conversa, visualizando historico em ordem cronologica e enviando uma resposta que fica registrada na conversa.

**Acceptance Scenarios**:

1. **Given** que o WhatsApp esta conectado e existem conversas, **When** o usuario abre o modulo de Chat WhatsApp, **Then** o sistema lista conversas recentes com nome ou telefone, ultima mensagem, horario e indicador de mensagens nao lidas quando aplicavel.
2. **Given** que o usuario seleciona uma conversa, **When** a conversa abre, **Then** o sistema mostra o historico de mensagens em ordem cronologica, diferenciando mensagens recebidas e enviadas.
3. **Given** que a conversa esta aberta, **When** o usuario envia uma mensagem de texto, imagem, audio ou documento, **Then** a mensagem aparece na conversa com estado de envio claro para o usuario.
4. **Given** que a conexao WhatsApp fica indisponivel durante o uso, **When** o usuario tenta enviar ou atualizar mensagens, **Then** o sistema informa a indisponibilidade sem perder o contexto da conversa aberta.

---

### User Story 3 - Salvar contato como cliente pelo chat (Priority: P3)

Como usuario do CRM, quero salvar rapidamente um contato do WhatsApp na base de clientes, para transformar uma conversa em cadastro de cliente sem preencher dados desnecessarios.

**Why this priority**: O WhatsApp e o principal canal de entrada de clientes; reduzir atrito no cadastro melhora o controle comercial e evita conversas sem dono na base.

**Independent Test**: Pode ser testado abrindo uma conversa sem cliente vinculado, acionando "salvar como cliente", preenchendo apenas informacoes essenciais e confirmando que o cliente passa a existir e fica vinculado a conversa.

**Acceptance Scenarios**:

1. **Given** uma conversa de telefone ainda nao vinculado a um cliente, **When** o usuario escolhe salvar como cliente, **Then** o sistema cria um cadastro simplificado com nome, telefone WhatsApp e campos opcionais disponiveis.
2. **Given** que ja existe cliente com o mesmo telefone, **When** o usuario tenta salvar o contato como cliente, **Then** o sistema evita duplicidade e oferece vincular a conversa ao cliente existente.
3. **Given** que uma conversa foi vinculada a um cliente, **When** o usuario retorna para a lista de conversas, **Then** a conversa passa a exibir a identidade do cliente vinculado.

---

### User Story 4 - Acessar aba do cliente a partir do chat (Priority: P4)

Como usuario do CRM, quero abrir a aba/detalhe do cliente diretamente a partir da conversa, para consultar cadastro, endereco, historico de pedidos e informacoes comerciais enquanto converso.

**Why this priority**: Acesso rapido ao contexto do cliente reduz troca de telas e ajuda o atendimento a responder com informacoes corretas.

**Independent Test**: Pode ser testado em uma conversa vinculada a cliente, acionando o atalho do cliente e confirmando que a tela ou aba de cliente abre com o cadastro correto.

**Acceptance Scenarios**:

1. **Given** uma conversa vinculada a cliente, **When** o usuario clica no acesso ao cliente, **Then** o sistema abre a aba/detalhe do cliente correto sem perder a conversa como origem.
2. **Given** uma conversa sem cliente vinculado, **When** o usuario procura o acesso ao cliente, **Then** o sistema mostra uma acao clara para salvar ou vincular o contato antes de abrir o cadastro.
3. **Given** que o usuario esta no detalhe do cliente aberto a partir do chat, **When** retorna ao modulo de Chat WhatsApp, **Then** consegue continuar a conversa anterior sem perder o contexto operacional.

### Edge Cases

- O QR Code expira antes da leitura: o sistema deve permitir gerar um novo QR Code e informar que o anterior nao e mais valido.
- A sessao WhatsApp e desconectada pelo celular ou por outro dispositivo: o sistema deve detectar o estado desconectado e impedir envio de novas mensagens ate reconectar.
- Duas conversas usam o mesmo telefone em formatos diferentes: o sistema deve normalizar a exibicao e evitar cadastro duplicado quando representar o mesmo numero.
- O contato do WhatsApp nao possui nome publico: o sistema deve permitir criar cliente usando o telefone como identificador inicial e editar o nome depois.
- Um usuario nao autenticado ou sem acesso interno tenta salvar cliente pelo chat: o sistema deve bloquear a criacao e nao expor dados operacionais.
- Mensagens chegam enquanto o usuario esta visualizando outra conversa: a lista deve indicar novas mensagens sem interromper o atendimento atual.
- A conversa vinculada a cliente excluido, inativo ou mesclado deve orientar o usuario a escolher um cliente valido antes de continuar o vinculo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an ADMIN user to initiate WhatsApp connection from the Chat WhatsApp module through a visible QR Code flow.
- **FR-002**: System MUST show the current WhatsApp connection state as disconnected, waiting for QR Code scan, connected, reconnecting, or failed.
- **FR-003**: System MUST allow ADMIN users to disconnect the active WhatsApp session intentionally.
- **FR-004**: System MUST prevent Colaborador users from connecting, reconnecting, or disconnecting the company WhatsApp session.
- **FR-005**: System MUST allow ADMIN and Colaborador users to view all WhatsApp conversations when an active company session is connected.
- **FR-006**: System MUST list conversations with at least contact name or phone, latest message preview, latest activity time, and unread indication when available.
- **FR-007**: System MUST show a selected conversation with chronological inbound and outbound message history.
- **FR-008**: System MUST allow authorized users to send outbound text, image, audio, and document messages from an open conversation when the WhatsApp session is connected.
- **FR-009**: System MUST show user-friendly feedback for sent, pending, failed, and received messages.
- **FR-010**: System MUST preserve existing conversation context when temporary connection or message delivery failures occur.
- **FR-011**: System MUST allow ADMIN and Colaborador users to create a simplified customer record from a WhatsApp conversation using the WhatsApp phone as the minimum required identifier and name as an editable field.
- **FR-012**: System MUST allow optional customer fields available in the existing customer model to be filled or edited after simplified creation.
- **FR-013**: System MUST check for existing customers by WhatsApp phone before creating a new customer from chat.
- **FR-014**: System MUST offer linking a conversation to an existing customer when the phone already matches a customer record.
- **FR-015**: System MUST display the linked customer identity inside the chat conversation when a link exists.
- **FR-016**: System MUST provide an action from the chat to open the linked customer detail/aba.
- **FR-017**: System MUST provide a clear action to create or link a customer before opening customer detail when a conversation has no linked customer.
- **FR-018**: System MUST keep the conversation linked to the customer after the user navigates between chat and customer detail.
- **FR-019**: System MUST support mobile-responsive use for scanning connection state, viewing conversations, opening customer context, and creating simplified customers.
- **FR-020**: System MUST record enough operational history to show which messages belong to each conversation and which customer, when linked.
- **FR-021**: System MUST NOT automatically create customer records from inbound WhatsApp messages; inbound messages from unknown phones MUST create or update only the conversation until a user manually creates or links the customer from chat.
- **FR-022**: System MUST require a configured shared secret or token validation before accepting WhatsApp webhook events; events without valid validation MUST be rejected before any conversation or message is persisted.
- **FR-023**: System MUST support inbound and outbound text, image, audio, and document messages in the first version, showing a usable preview or attachment access for each supported media type.
- **FR-AUTH**: ADMIN users MUST be able to connect, reconnect, disconnect, view conversations, send messages, link customers, and create simplified customers. Colaborador users MUST be able to view conversations, send messages, open linked customers, and create or link customers from chat. Colaborador users MUST NOT connect, reconnect, or disconnect the company WhatsApp session.
- **FR-WHATSAPP**: This feature affects WhatsApp phone, conversation, inbound messages, outbound messages, and connection/session behavior. It MUST NOT alter production, order, inventory, or catalog behavior except where customer context is opened from chat.
- **FR-PRODUCTION**: This feature MUST NOT change kanban status transitions or production sequencing. Customer order and production status may be visible from the customer detail screen only through existing customer context.
- **FR-STOCK**: This feature MUST NOT change available stock, reserved stock, cancellation, delivery, product quantities, or order item stock behavior.

### Key Entities *(include if feature involves data)*

- **User/Profile**: Authenticated employee with role ADMIN or Colaborador. ADMIN controls WhatsApp session actions; both ADMIN and Colaborador can access chat and create or link customers from chat.
- **WhatsApp Session**: Company connection state used by the Chat WhatsApp module, including whether a QR Code is pending, connected, disconnected, failed, or reconnecting.
- **QR Code Connection Attempt**: Temporary connection attempt initiated by an ADMIN, visible until scanned, expired, cancelled, or completed.
- **Conversation**: WhatsApp conversation associated with a phone/contact, message history, unread state, latest activity, and optional customer link.
- **Message**: Inbound or outbound WhatsApp communication with content, direction, timestamp, delivery state, and conversation association.
- **Message Attachment**: Media content associated with a WhatsApp message, including image, audio, or document metadata and access reference.
- **WhatsApp Contact**: Contact identity received from WhatsApp, including phone and optional display name, which may or may not be linked to a CRM customer.
- **Customer**: CRM client record with WhatsApp phone and existing customer details, created or linked from a chat conversation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An ADMIN can start a WhatsApp connection attempt and see a QR Code or clear connection state in under 30 seconds.
- **SC-002**: At least 95% of successful QR Code scans result in the Chat WhatsApp module showing connected state without requiring a page reload.
- **SC-003**: A staff user can open a recent conversation and identify the customer or phone number in under 10 seconds.
- **SC-004**: A staff user can create a simplified customer from an unlinked WhatsApp conversation in under 60 seconds.
- **SC-005**: The system prevents duplicate customer creation by WhatsApp phone in 100% of tested duplicate-phone attempts.
- **SC-006**: A staff user can open the linked customer detail from an active chat conversation in under 5 seconds.
- **SC-007**: In mobile viewport tests, users can access connection state, conversation list, conversation detail, and customer link/create action without horizontal scrolling.
- **SC-008**: Staff users can send and receive text, image, audio, and document messages in tested conversations, with each type visible in the chat history.
- **SC-CRM**: A staff user can complete the CRM workflow from WhatsApp conversation to customer creation/linking and customer detail access without leaving the authenticated app.
- **SC-SECURITY**: Unauthorized users cannot access operational chat data, ADMIN and Colaborador users can view all WhatsApp conversations, and Colaborador users cannot perform ADMIN-only WhatsApp session actions.
- **SC-WEBHOOK**: 100% of webhook requests without a valid shared secret or token are rejected without creating or updating conversations, messages, or customers.

## Assumptions

- The WhatsApp account connected by QR Code belongs to Arenitos Moller and represents the company communication channel.
- Only one active company WhatsApp session is required for the first version of this feature.
- Text, image, audio, and document messages are supported in the first version; reactions, stickers, polls, location, contacts, and message templates remain outside the initial scope unless added later.
- Simplified customer creation requires WhatsApp phone and allows name to be edited; other customer details remain optional and can be completed in the customer module.
- Existing authentication, role model, customer module, and customer detail screen will be reused.
- Chat access is limited to authenticated internal users of the CRM, and all authenticated ADMIN and Colaborador users can view all WhatsApp conversations in the first version.
- Inbound WhatsApp messages from unknown phones create conversation context only; customer creation/linking is a deliberate user action from the chat.
- The WhatsApp provider can be configured to send a shared secret or token with webhook events.
- The feature should preserve existing orders, production, inventory, catalog, and dashboard behavior.
