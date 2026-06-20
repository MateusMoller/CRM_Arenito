# Feature Specification: UX/UI do Chat WhatsApp

**Feature Branch**: `006-chat-whatsapp-ux`

**Created**: 2026-06-19

**Status**: Draft

**Input**: User description: "Melhorar UX/UI do modulo de chat, deixar as conversas mais parecidas com a do aplicativo do WhatsApp, permitir rolagem independente do chat e da lista de contatos, mostrar nome salvo da pessoa junto com foto de perfil, e melhorar a usabilidade geral do modulo, 100% inspirado no WhatsApp."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navegar conversas como WhatsApp (Priority: P1)

Como usuario autenticado da Arenitos Moller, quero visualizar a lista de conversas em uma coluna parecida com o WhatsApp, com contatos identificaveis, ultima mensagem, horario e indicadores de nao lidas, para encontrar rapidamente o atendimento correto.

**Why this priority**: A lista de conversas e o principal ponto de entrada do modulo; se ela for confusa, o atendimento fica lento e a ferramenta perde valor operacional.

**Independent Test**: Pode ser testado abrindo o modulo de Chat WhatsApp com conversas existentes e verificando se o usuario identifica, seleciona e alterna conversas sem perder contexto.

**Acceptance Scenarios**:

1. **Given** que existem conversas sincronizadas, **When** o usuario abre o modulo de Chat WhatsApp, **Then** cada conversa mostra nome do contato quando disponivel, foto/avatar, telefone quando necessario, ultima mensagem, horario e estado visual de mensagens nao lidas.
2. **Given** que o usuario selecionou uma conversa, **When** ele clica em outra conversa da lista, **Then** a area principal troca para a nova conversa e a lista continua acessivel sem recarregar a pagina inteira.
3. **Given** que uma conversa esta vinculada a um cliente, **When** ela aparece na lista, **Then** o nome salvo do cliente tem prioridade sobre nomes recebidos do WhatsApp ou apenas telefone.

---

### User Story 2 - Ler mensagens com experiencia semelhante ao WhatsApp (Priority: P1)

Como atendente, quero que a conversa aberta tenha bolhas de mensagem, cabecalho do contato e composer visualmente familiares ao WhatsApp, para entender rapidamente o historico e responder sem treinamento adicional.

**Why this priority**: A tela de conversa e o fluxo principal de atendimento; a experiencia deve reduzir atrito e se aproximar do aplicativo que os usuarios ja conhecem.

**Independent Test**: Pode ser testado abrindo uma conversa com mensagens recebidas e enviadas, verificando diferenciacao visual, timestamps, anexos e area de resposta.

**Acceptance Scenarios**:

1. **Given** que uma conversa possui mensagens recebidas e enviadas, **When** o usuario abre a conversa, **Then** as mensagens recebidas e enviadas aparecem em lados distintos, com bolhas, horario e status visual coerente.
2. **Given** que a conversa possui imagens, audios ou documentos, **When** o usuario visualiza o historico, **Then** os anexos aparecem com representacao clara, legenda quando houver e sem quebrar o layout.
3. **Given** que uma conversa esta aberta, **When** o usuario olha o topo da area principal, **Then** o cabecalho mostra avatar, nome prioritario do contato, telefone e acoes relacionadas ao cliente.

---

### User Story 3 - Rolar lista e conversa de forma independente (Priority: P2)

Como usuario em desktop ou celular, quero rolar a lista de contatos e o historico da conversa de forma independente, para nao perder minha posicao ao alternar entre conversas longas e listas grandes.

**Why this priority**: A operacao diaria envolve muitas conversas e historicos longos; rolagem independente melhora velocidade e reduz perda de contexto.

**Independent Test**: Pode ser testado com lista de conversas longa e conversa com muitas mensagens, rolando cada area separadamente em desktop e mobile.

**Acceptance Scenarios**:

1. **Given** que ha muitas conversas na lista, **When** o usuario rola a lista lateral, **Then** apenas a lista se move e a conversa aberta permanece na mesma posicao.
2. **Given** que uma conversa tem muitas mensagens, **When** o usuario rola o historico, **Then** apenas o historico da conversa se move e a lista de contatos permanece estavel.
3. **Given** que o usuario esta em aparelho movel, **When** alterna entre lista e conversa, **Then** a navegacao permanece clara, sem sobreposicao de elementos e com area util suficiente para leitura e resposta.

---

### User Story 4 - Melhorar usabilidade operacional do atendimento (Priority: P3)

Como colaborador ou ADMIN, quero acoes claras para salvar contato como cliente, abrir cliente, vincular cliente, criar pedido e sincronizar mensagens sem poluir a tela, para transformar a conversa em acao comercial rapidamente.

**Why this priority**: As acoes comerciais sao importantes, mas dependem de uma experiencia de conversa clara e devem complementar o atendimento sem competir com a leitura das mensagens.

**Independent Test**: Pode ser testado abrindo conversas vinculadas e nao vinculadas, confirmando que as acoes corretas aparecem no contexto certo e sao acessiveis em desktop e mobile.

**Acceptance Scenarios**:

1. **Given** que a conversa nao esta vinculada a um cliente, **When** o usuario abre a conversa, **Then** aparecem acoes claras para salvar como cliente ou vincular a cliente existente.
2. **Given** que a conversa esta vinculada a um cliente, **When** o usuario abre a conversa, **Then** aparecem acoes para abrir o cliente e criar pedido associado.
3. **Given** que o usuario precisa sincronizar mensagens, **When** aciona a sincronizacao, **Then** o sistema informa progresso ou resultado sem bloquear a leitura da conversa por mais do que o necessario.

### Edge Cases

- Quando o contato nao possui foto de perfil, o sistema deve exibir um avatar substituto consistente com iniciais, nome ou telefone.
- Quando o contato nao possui nome salvo nem nome recebido do WhatsApp, o telefone formatado deve ser o identificador principal.
- Quando a foto de perfil nao carrega, o sistema deve manter a conversa usavel e trocar para o avatar substituto.
- Quando a lista de contatos esta vazia, o modulo deve exibir estado vazio claro com orientacao para conectar/sincronizar o WhatsApp.
- Quando uma conversa tem muitas mensagens, a tela deve preservar leitura, composer e cabecalho sem sobreposicoes.
- Quando mensagens novas chegam durante a leitura, o sistema deve indicar novidade sem deslocar agressivamente o usuario se ele estiver lendo mensagens antigas.
- Quando o usuario usa aparelho movel, a interface deve evitar controles pequenos demais, cortes de texto relevantes e competicao entre lista e area de conversa.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST present the Chat WhatsApp module with a two-area experience: conversation list and active conversation, adapting the layout for desktop and mobile.
- **FR-002**: System MUST allow ADMIN and Colaborador users to view and select conversations from the conversation list.
- **FR-003**: System MUST show each conversation item with the best available contact identity: linked customer name first, saved contact name second, WhatsApp display name third, and formatted phone number as fallback.
- **FR-004**: System MUST show an avatar or profile picture for each conversation when available, with a consistent fallback avatar when no picture exists or loading fails.
- **FR-005**: System MUST show each conversation item with a preview of the latest message, latest message time, unread indicator when applicable, and a visual selected state.
- **FR-006**: System MUST allow the conversation list to scroll independently from the active conversation history on desktop-sized screens.
- **FR-007**: System MUST allow the active conversation history to scroll independently from the conversation list and page shell on desktop-sized screens.
- **FR-008**: System MUST provide a mobile layout that lets users move between the conversation list and the active conversation without losing the selected conversation context.
- **FR-009**: System MUST display the active conversation header with avatar/profile picture, contact name, phone number, and customer-link state.
- **FR-010**: System MUST display inbound and outbound messages with visually distinct bubbles, alignment, timestamps, and delivery/status cues when available.
- **FR-011**: System MUST display text, image, audio, and document messages in a readable format appropriate for each type.
- **FR-012**: System MUST keep the message composer visible and usable when the user is at the current end of the conversation, without covering existing messages.
- **FR-013**: System MUST provide clear actions for saving an unknown contact as a customer, linking to an existing customer, opening a linked customer, and creating an order for a linked customer.
- **FR-014**: System MUST keep WhatsApp session controls and message synchronization available without dominating the primary chat experience.
- **FR-015**: System MUST provide visible feedback for synchronization actions, including loading state, success with number of imported messages when known, and user-friendly failure state.
- **FR-016**: System MUST avoid layout jumps when avatars, contact names, message previews, attachments, or timestamps load or update.
- **FR-017**: System MUST preserve readable spacing and touch targets for mobile users performing common chat actions.
- **FR-018**: System MUST not expose ADMIN-only WhatsApp connection actions to Colaborador users, while allowing both ADMIN and Colaborador users to use the chat for conversations and customer workflow.
- **FR-AUTH**: System MUST define access as follows: ADMIN can manage WhatsApp connection state; ADMIN and Colaborador can view conversations, synchronize messages, send messages when connected, create/vinculate customers from chat, open customer details, and create orders when allowed by existing app rules.
- **FR-WHATSAPP**: Requirements affect WhatsApp conversations, inbound messages, outbound messages, contact identity, profile picture/avatar presentation, unread indicators, synchronization feedback, and customer linkage from chat. Webhook behavior is not expanded by this feature except where message updates must appear coherently in the UI.
- **FR-PRODUCTION**: This feature does not change order kanban status transitions or production sequencing; any order creation action must continue using the existing order workflow.
- **FR-STOCK**: This feature does not change product stock, reserved stock, cancellation, or delivery behavior; any order created from chat must continue following existing stock rules.

### Key Entities *(include if feature involves data)*

- **User/Profile**: Authenticated employee with role ADMIN or Colaborador; determines whether WhatsApp connection controls are available.
- **Customer**: Client record linked to a conversation; provides the preferred display name and access to customer detail/actions.
- **Conversation**: WhatsApp conversation shown in the contact list, including phone, display identity, unread state, latest message preview, selected state, and customer link.
- **Message**: Individual WhatsApp communication shown inside the active conversation, including direction, content type, timestamp, status, and attachment information.
- **Contact Identity**: Aggregated presentation data for a conversation, including linked customer name, saved/received contact name, phone number, profile picture, and fallback avatar.
- **Message Attachment**: Media or document associated with a message, presented in a way that is readable inside the chat thread.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can identify and open the correct conversation from a list of at least 50 conversations in under 15 seconds.
- **SC-002**: A user can switch between two conversations and return to the previous one without losing list position or selected context in at least 90% of observed attempts.
- **SC-003**: On desktop, users can independently scroll a long contact list and a long message history without the other area moving.
- **SC-004**: On mobile, a user can open a conversation, read messages, return to the list, and open another conversation without horizontal scrolling or overlapping controls.
- **SC-005**: At least 90% of conversation items show a human-readable identity using customer name, contact name, WhatsApp name, or formatted phone fallback.
- **SC-006**: A user can recognize received versus sent messages and locate each message timestamp without additional instructions.
- **SC-007**: A user can save or link an unknown WhatsApp contact to a customer from the conversation in under 60 seconds.
- **SC-008**: A user can synchronize messages and understand the result of the action within 10 seconds after completion.
- **SC-CRM**: A staff user can complete the target CRM workflow from WhatsApp conversation to customer context or order creation without leaving the authenticated app.
- **SC-SECURITY**: Unauthorized users cannot access operational data, and Colaborador users cannot perform ADMIN-only WhatsApp connection actions.

## Assumptions

- The module remains part of the authenticated CRM for Arenitos Moller.
- The visual direction should be strongly inspired by WhatsApp, but must not copy protected branding assets or imply official WhatsApp ownership beyond the integration context.
- Profile pictures may not always be available from the WhatsApp provider; fallback avatars are required.
- The existing WhatsApp connection, message synchronization, customer linking, and order creation capabilities remain available and are improved mainly through layout and usability.
- The first version targets one company WhatsApp session shared by internal users.
- Desktop and mobile experiences are both in scope, with mobile requiring a practical single-column or drawer-style navigation pattern.
