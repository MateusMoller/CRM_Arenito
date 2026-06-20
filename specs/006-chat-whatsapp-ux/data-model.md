# Data Model: UX/UI do Chat WhatsApp

## Overview

Esta feature usa principalmente dados existentes e define modelos de apresentacao para organizar a UI. Alteracoes persistentes sao opcionais e devem ser limitadas a metadados visuais de contato quando a fonte atual nao for suficiente.

## Existing Persistent Entities

### Conversation

**Source**: `public.conversations`

**Relevant fields**:

- `id`: identificador da conversa
- `phone`: telefone original associado ao WhatsApp
- `normalized_phone`: telefone normalizado para busca e vinculo
- `display_name`: nome recebido ou salvo para exibicao quando nao houver cliente vinculado
- `customer_id`: vinculo opcional com cliente
- `provider_chat_id`: identificador externo da conversa no provedor
- `last_message_at`: horario usado para ordenacao da lista
- `last_message_preview`: resumo da ultima mensagem
- `last_message_type`: tipo da ultima mensagem
- `unread_count`: contador de mensagens nao lidas

**Relationships**:

- Pode estar vinculada a um `Customer`
- Possui muitas `Message`

**Validation rules**:

- `normalized_phone` deve existir para conversas validas.
- A identidade visual deve funcionar mesmo quando `display_name` e `customer_id` estiverem ausentes.

### Customer

**Source**: `public.customers`

**Relevant fields**:

- `id`: identificador do cliente
- `name`: nome preferencial para exibicao quando vinculado
- `phone`: telefone do cliente

**Relationships**:

- Pode estar vinculado a uma ou mais conversas.
- Pode originar pedidos pelo fluxo existente.

**Validation rules**:

- Quando uma conversa esta vinculada, `Customer.name` tem prioridade no titulo da conversa.

### Message

**Source**: `public.messages`

**Relevant fields**:

- `id`: identificador da mensagem
- `conversation_id`: conversa vinculada
- `body`: texto ou legenda
- `direction`: recebida ou enviada
- `created_at`: horario de exibicao
- `message_type`: texto, imagem, audio ou documento
- `status`: status da mensagem
- `failure_reason`: erro de envio quando aplicavel
- `external_id`: identificador externo para deduplicacao/rastreio

**Relationships**:

- Pertence a uma `Conversation`
- Pode possuir `MessageAttachment`

**Validation rules**:

- Mensagens enviadas e recebidas devem ter apresentacao visual distinta.
- Status de falha deve ser visivel sem quebrar o layout.

### MessageAttachment

**Source**: `public.message_attachments`

**Relevant fields**:

- `id`: identificador do anexo
- `message_id`: mensagem vinculada
- `media_type`: imagem, audio ou documento
- `file_name`: nome do arquivo quando disponivel
- `mime_type`: tipo de midia
- `external_url` / `storage_path`: origem visual ou link do arquivo
- `caption`: legenda quando disponivel

**Validation rules**:

- Imagens devem ter tamanho visual controlado.
- Audio e documentos devem ter bloco de midia identificavel.
- Anexos sem URL devem manter representacao textual.

## Presentation Models

### ContactIdentity

**Purpose**: Resolver como cada conversa sera identificada na lista e no cabecalho.

**Fields**:

- `displayName`: nome final exibido
- `secondaryLabel`: telefone formatado ou detalhe complementar
- `avatarUrl`: URL de foto de perfil quando disponivel
- `avatarFallback`: iniciais, telefone abreviado ou icone
- `source`: `customer`, `contact`, `conversation`, ou `phone`
- `isLinkedCustomer`: booleano indicando vinculo com cliente

**Resolution order**:

1. Nome do cliente vinculado
2. Nome salvo/recebido do contato WhatsApp, se disponivel
3. `conversation.display_name`
4. Telefone formatado

### ConversationListItem

**Purpose**: Representar uma linha da lista de conversas.

**Fields**:

- `conversationId`
- `identity`
- `lastMessagePreview`
- `lastMessageTypeLabel`
- `lastMessageTimeLabel`
- `unreadCount`
- `selected`
- `linkedCustomerState`

**State rules**:

- Selecionada: destaque visual persistente.
- Nao lida: contador e peso visual suficiente para escaneabilidade.
- Nao vinculada: marcador discreto de contato nao vinculado.

### ActiveChatHeader

**Purpose**: Representar o topo da conversa aberta.

**Fields**:

- `identity`
- `phoneLabel`
- `connectionState`
- `customerActions`: salvar, vincular, abrir cliente, criar pedido
- `mobileBackAction`: voltar para lista em mobile

**State rules**:

- Acoes dependem do vinculo com cliente.
- Estado de conexao deve ser visivel, mas secundario em relacao ao contato.

### MessageBubble

**Purpose**: Representar cada mensagem no historico.

**Fields**:

- `messageId`
- `direction`
- `body`
- `attachments`
- `createdAtLabel`
- `statusLabel`
- `failedReason`

**State rules**:

- Mensagem enviada deve alinhar em lado distinto de mensagem recebida.
- Bolhas devem ter largura maxima para leitura.
- Timestamp e status devem ser discretos, mas acessiveis.

### ChatViewportState

**Purpose**: Controlar layout e rolagem da experiencia.

**Fields**:

- `activeConversationId`
- `listScrollPosition`
- `threadScrollPosition`
- `mobileMode`: `list` ou `conversation`
- `isAtThreadEnd`
- `hasNewMessagesWhileReading`

**State rules**:

- Desktop preserva lista e conversa visiveis com rolagens independentes.
- Mobile alterna entre lista e conversa sem perder selecao.
- Novas mensagens nao devem deslocar agressivamente o usuario se ele nao estiver no fim do historico.

## Optional Persistent Extension

### Conversation Profile Metadata

Adicionar somente se a fonte atual nao comportar foto/nome salvo.

**Candidate fields in `conversations`**:

- `profile_name`: nome de perfil ou contato recebido do provedor
- `profile_picture_url`: foto de perfil quando disponivel
- `profile_picture_updated_at`: horario da ultima atualizacao da foto

**Rules**:

- Campos sao opcionais e nao bloqueiam a UI.
- `profile_picture_url` nunca deve substituir `Customer.name`; serve apenas para apresentacao visual.
- Falhas ao obter foto nao devem impedir sincronizacao de mensagens.
