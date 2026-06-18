# Research: Integracao WhatsApp por QR Code

## Decision: Manter Evolution API como provedor inicial de QR e envio

**Rationale**: O projeto ja possui `sendWhatsappMessage` usando `EVOLUTION_API_URL`, `EVOLUTION_API_KEY` e `EVOLUTION_INSTANCE`, alem do webhook `/api/public/webhooks/whatsapp` documentado para eventos Evolution API. A documentacao da Evolution API descreve instancia como uma conexao WhatsApp independente com estado de autenticacao, QR Code, webhooks e eventos, e expoe endpoints de conexao por QR/pairing code e estado da instancia. Isso atende ao requisito de uma experiencia parecida com WhatsApp Web sem hospedar a sessao diretamente dentro do app.

**Alternatives considered**:
- WhatsApp Cloud API oficial: mais estavel e suportada oficialmente, mas nao oferece fluxo de conexao por QR Code estilo WhatsApp Web para conectar o aparelho da empresa.
- Rodar Baileys/WPPConnect diretamente no app: aproxima o comportamento de WhatsApp Web, mas exige processo persistente, armazenamento de sessao e reconexao continua; isso e inadequado para a aplicacao web/serverless atual.
- Trocar para outro provedor agora: aumenta risco e retrabalho, porque envio e webhook ja estao acoplados a Evolution API.

## Decision: Representar sessao WhatsApp no banco, mas manter segredos no servidor

**Rationale**: Usuarios precisam ver estados como desconectado, aguardando QR, conectado e falha. Esses estados devem ser persistidos para auditoria e para que multiplos usuarios vejam a mesma situacao. A chave da Evolution API, URL do provedor e identificador de instancia devem permanecer em variaveis server-side, nunca em componentes client-side.

**Alternatives considered**:
- Consultar o provedor direto do client: rejeitado por expor credenciais e violar o modelo de seguranca.
- Nao persistir estado local: rejeitado porque dificulta auditoria, mensagens de erro e sincronizacao entre usuarios.

## Decision: Uma instancia WhatsApp corporativa na primeira versao

**Rationale**: A spec informa que o app e para uma empresa especifica, Arenitos Moller. Uma unica sessao corporativa reduz escopo, evita roteamento complexo de conversas por numero e atende ao prototipo operacional.

**Alternatives considered**:
- Multiplas instancias/filas por setor: util no futuro, mas desnecessario para o primeiro fluxo e aumenta complexidade de permissoes, webhooks e UI.

## Decision: Webhook deve exigir segredo/token antes de persistir eventos

**Rationale**: O webhook e publico por natureza e pode receber requisicoes fora do app autenticado. Exigir segredo/token compartilhado evita que terceiros criem conversas, mensagens ou anexos falsos. A validacao deve acontecer antes de qualquer normalizacao ou persistencia.

**Alternatives considered**:
- Validar apenas formato do payload: rejeitado porque qualquer origem poderia inserir mensagens falsas com payload plausivel.
- Aceitar sem segredo no prototipo: rejeitado porque criaria um comportamento inseguro dificil de remover depois.

## Decision: Cadastro simplificado deve usar telefone normalizado como chave operacional e ser sempre manual

**Rationale**: Conversas de WhatsApp chegam pelo telefone/JID. Para evitar duplicidade, o sistema deve normalizar o telefone e procurar cliente existente antes de criar novo cadastro. O nome pode vir do pushName do WhatsApp ou ser editado pelo usuario. Mensagens recebidas de telefones desconhecidos devem criar apenas conversa; cliente so nasce quando ADMIN ou Colaborador escolhe criar/vincular pelo chat.

**Alternatives considered**:
- Criar cliente automaticamente para toda mensagem recebida: rejeitado pela clarificacao da feature; a nova abordagem deve permitir conversa sem cliente e vinculo consciente, evitando cadastros poluidos.
- Exigir formulario completo de cliente: rejeitado por aumentar atrito no atendimento.

## Decision: ADMIN e Colaborador veem todas as conversas e podem criar/vincular clientes pelo chat

**Rationale**: A Arenitos Moller precisa de atendimento interno simples no primeiro escopo. Visibilidade total reduz risco de conversa sem resposta e evita complexidade de atribuicao/responsavel. Acoes de sessao WhatsApp continuam restritas a ADMIN.

**Alternatives considered**:
- Colaborador ver apenas conversas atribuidas: util futuramente, mas exige fluxo de atribuicao e regras adicionais que nao foram solicitadas.
- Colaborador vincular mas nao criar cliente: rejeitado porque cria atrito no atendimento, e criacao simplificada pelo chat e parte do fluxo principal.

## Decision: Suportar texto, imagem, audio e documentos na primeira versao

**Rationale**: A clarificacao exige que os tipos comuns de atendimento WhatsApp estejam disponiveis no primeiro release. O modelo deve tratar mensagem e anexos separadamente para permitir preview/acesso, status e metadados por arquivo.

**Alternatives considered**:
- Texto apenas: menor escopo, mas nao atende a clarificacao.
- Texto e imagem apenas: ainda deixaria audio e documentos fora de fluxos comuns de atendimento.

## Decision: Status de mensagem deve ser local e visivel, mesmo quando o provedor falha

**Rationale**: A constituicao exige registrar a intencao local de envio e surfacar falha. O fluxo deve criar mensagem local como pendente/enviando, tentar envio server-side, atualizar para enviada ou falha e permitir que o usuario entenda o estado.

**Alternatives considered**:
- Inserir mensagem apenas depois do sucesso do provedor: perde a intencao e dificulta auditoria.
- Mostrar erro sem persistir estado: fragil para troubleshooting e para usuarios simultaneos.

## Sources

- Evolution API Instance Connect documentation: https://docs.evoapicloud.com/api-reference/instance-controller/instance-connect
- Evolution API Instances concept documentation: https://evolutionapi-evolution-api-90.mintlify.app/concepts/instances
