# Quickstart: UX/UI do Chat WhatsApp

## Goal

Validar que o modulo `/chat` ficou mais parecido com uma experiencia de WhatsApp, com lista e conversa independentes, identidade clara do contato, uso bom em mobile e acoes comerciais preservadas.

## Prerequisites

- Usuario autenticado no CRM.
- Pelo menos uma conversa sincronizada.
- Idealmente uma conversa vinculada a cliente e uma conversa nao vinculada.
- Ambiente local com variaveis de Supabase e Evolution configuradas quando a validacao envolver sincronizacao/envio.

## Run Checks

```powershell
npm run typecheck
npm run build
```

## Desktop Verification

1. Abrir `http://127.0.0.1:5173/chat`.
2. Confirmar que a lista de conversas mostra avatar/fallback, nome prioritario, telefone quando necessario, ultima mensagem, horario e marcador de nao lidas.
3. Selecionar uma conversa vinculada a cliente.
4. Confirmar que o cabecalho mostra avatar/fallback, nome do cliente, telefone e acoes de abrir cliente/criar pedido.
5. Selecionar uma conversa nao vinculada.
6. Confirmar que aparecem acoes para salvar como cliente ou vincular cliente.
7. Rolar a lista de conversas e confirmar que o historico da conversa nao se move.
8. Rolar o historico de mensagens e confirmar que a lista de conversas nao se move.
9. Confirmar que o composer permanece usavel e nao cobre mensagens.
10. Conferir mensagens enviadas e recebidas com bolhas em lados distintos, timestamp e status quando aplicavel.

## Mobile Verification

1. Abrir `/chat` em viewport mobile.
2. Confirmar que a lista e a conversa nao exigem rolagem horizontal.
3. Abrir uma conversa.
4. Confirmar que ha caminho claro para voltar a lista.
5. Confirmar que cabecalho, historico e composer nao se sobrepoem.
6. Enviar ou simular texto longo e confirmar quebra de linha adequada.
7. Validar que botoes de anexar, enviar e acoes de cliente tem area de toque confortavel.

## Message Types

Validar ao menos uma mensagem de cada tipo quando houver dados:

- Texto: preservar quebras de linha e nao estourar a bolha.
- Imagem: exibir preview com tamanho controlado.
- Audio: exibir controle ou bloco claro.
- Documento: exibir nome/tipo e link quando disponivel.

## Sync Verification

1. Acionar `Sincronizar mensagens`.
2. Confirmar estado de carregamento.
3. Confirmar toast ou feedback de sucesso com mensagens importadas ou nenhuma nova mensagem.
4. Em caso de erro, confirmar mensagem compreensivel.
5. Confirmar que a sincronizacao nao bloqueia a leitura por mais do que o necessario.

## Permission Verification

1. Com usuario ADMIN, confirmar que controles de conexao WhatsApp aparecem.
2. Com usuario Colaborador, confirmar que controles de conexao/desconexao nao aparecem como acoes disponiveis.
3. Confirmar que ambos conseguem ler conversas e executar acoes de atendimento permitidas.

## Regression Checks

- Abrir cliente a partir do chat continua funcionando.
- Criar pedido a partir de conversa vinculada continua funcionando.
- Envio de mensagem respeita estado conectado/desconectado.
- Conversas existentes continuam carregando depois da alteracao visual.
- Nao ha alteracao em pedidos, producao ou estoque.
