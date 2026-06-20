# Research: UX/UI do Chat WhatsApp

## Decision: Reaproveitar dados existentes como fonte principal da UI

**Rationale**: O modulo ja possui `conversations`, `messages`, `message_attachments` e relacionamento com `customers`. A melhoria solicitada e principalmente de experiencia visual e fluxo de uso; criar um novo modelo central aumentaria risco sem melhorar o atendimento no curto prazo.

**Alternatives considered**:

- Criar uma entidade nova de contatos WhatsApp separada: rejeitado para esta fase porque duplicaria dados de conversa e cliente.
- Refazer o modulo de chat do zero: rejeitado porque o fluxo atual de QR, sincronizacao, envio e vinculo de cliente ja existe e deve ser preservado.

## Decision: Identidade do contato deve ser calculada por prioridade

**Rationale**: Para o atendente, o nome salvo no cliente e mais confiavel do que o nome recebido do WhatsApp. A ordem deve ser cliente vinculado, nome salvo/recebido no contato, nome de exibicao da conversa e telefone formatado como fallback.

**Alternatives considered**:

- Usar sempre o nome vindo do WhatsApp: rejeitado porque pode ser apelido, nome incompleto ou ausente.
- Usar sempre telefone: rejeitado porque reduz velocidade de identificacao.

## Decision: Avatar/foto deve ter fallback consistente

**Rationale**: Fotos de perfil podem nao estar disponiveis, podem falhar ou depender do provedor. A experiencia nao pode quebrar quando a foto nao existir; um fallback com iniciais ou indicador visual consistente atende o fluxo operacional.

**Alternatives considered**:

- Exigir foto de perfil em todas as conversas: rejeitado porque o provedor pode nao fornecer.
- Omitir avatar quando nao houver foto: rejeitado porque reduz escaneabilidade da lista.

## Decision: Rolagem independente no desktop e navegacao focada no mobile

**Rationale**: Em desktop, lista e historico devem ser areas persistentes e independentes. Em mobile, a largura limitada favorece alternancia entre lista e conversa, preservando contexto e evitando controles comprimidos.

**Alternatives considered**:

- Manter sempre duas colunas no mobile: rejeitado por baixa usabilidade e risco de texto cortado.
- Usar uma pagina longa unica: rejeitado porque lista e historico interfeririam um no outro.

## Decision: Controles operacionais devem ficar contextuais

**Rationale**: O chat precisa parecer uma ferramenta de conversa, nao um painel administrativo. Acoes como sincronizar, salvar cliente, vincular cliente, abrir cliente e criar pedido devem estar proximas do contexto certo, mas sem competir com leitura e resposta.

**Alternatives considered**:

- Manter todos os controles sempre visiveis no topo: rejeitado porque polui a tela e ocupa espaco critico, especialmente no mobile.
- Esconder acoes comerciais em uma tela separada: rejeitado porque atrasa o fluxo conversa -> cliente/pedido.

## Decision: Nenhuma mudanca de permissao ou regra operacional nesta feature

**Rationale**: O objetivo e melhorar UX/UI. ADMIN continua gerenciando conexao; ADMIN e Colaborador continuam usando o atendimento e acoes permitidas. Produção, pedidos e estoque nao mudam.

**Alternatives considered**:

- Revisar permissoes do chat junto com a UI: rejeitado para evitar ampliar escopo.
- Alterar o fluxo de pedido criado pelo chat: rejeitado porque pertence a outro dominio funcional.
