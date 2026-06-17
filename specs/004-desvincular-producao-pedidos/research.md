# Research: Desvincular Pedidos da Producao

## Decision: Separar pedido comercial de ordem de producao

**Rationale**: O pedido representa o compromisso com o cliente; a ordem de producao representa a decisao operacional de fabricar um lote. O exemplo de 50 unidades vendidas e 100 unidades produzidas exige que esses conceitos tenham quantidades, status e efeitos de estoque independentes.

**Alternatives considered**:
- Reutilizar `orders` como card de producao: rejeitado porque mistura status comercial com status produtivo e impede lote maior que o pedido sem distorcer a quantidade vendida.
- Criar apenas um campo "quantidade_producao" no pedido: rejeitado porque nao suporta varios pedidos vinculados a uma mesma producao nem historico limpo de excedente.

## Decision: Pedidos podem existir como demanda sem estoque disponivel

**Rationale**: O novo fluxo separa compromisso comercial de disponibilidade fisica imediata. Bloquear pedido por falta de estoque impediria registrar a demanda que deve originar ou alimentar a ordem de producao.

**Alternatives considered**:
- Manter bloqueio por estoque disponivel: rejeitado porque continuaria tratando pedido como venda apenas de estoque pronto.
- Permitir apenas para ADMIN: rejeitado para v1 porque criaria comportamento operacional inconsistente entre usuarios.

## Decision: Uma ordem de producao por produto na primeira versao

**Rationale**: A spec menciona um item X e o sistema atual modela itens por produto. Limitar cada ordem a um produto reduz risco de estoque inconsistente e mantem calculos de reserva/excedente claros.

**Alternatives considered**:
- Ordem multi-produto desde o inicio: rejeitado para v1 porque exige linhas de producao, regras de perdas por produto e UI mais complexa.
- Ordem livre sem produto definido: rejeitado porque nao permite validar reservas e entrada de estoque.

## Decision: Ordens sem pedido vinculado sao permitidas para formar estoque

**Rationale**: A empresa pode produzir lotes para reposicao de estoque sem venda imediata. Usar a mesma entidade de ordem de producao mantem rastreabilidade e entrada de estoque auditavel.

**Alternatives considered**:
- Exigir pedido vinculado: rejeitado porque impediria reposicao planejada de estoque.
- Criar ajuste manual de estoque sem ordem: rejeitado porque perderia rastreabilidade produtiva.

## Decision: Reservas vinculam order_items a production_orders

**Rationale**: O menor compromisso comercial rastreavel e o item do pedido, pois um pedido pode ter varios produtos. A reserva deve travar quantidade de um item especifico dentro de uma ordem de producao especifica, evitando duplicidade de reserva.

**Alternatives considered**:
- Reservar no nivel do pedido inteiro: rejeitado porque pedidos com varios produtos podem depender de ordens diferentes.
- Reservar somente no produto: rejeitado porque perderia rastreabilidade do cliente e do pedido.

## Decision: Estoque disponivel aumenta somente no fechamento confirmado

**Rationale**: O excedente planejado nao existe fisicamente ate a producao ser concluida. Quantidades de clientes ja produzidas permanecem reservadas/prontas para entrega ate serem entregues, canceladas ou liberadas. Somente excedente e ordens sem pedido entram em estoque disponivel.

**Alternatives considered**:
- Adicionar excedente ao criar ordem: rejeitado porque inflaria estoque antes da producao real.
- Adicionar todo o lote produzido ao estoque e depois baixar pedidos: rejeitado para v1 porque pode gerar janela de venda do estoque reservado ao cliente.

## Decision: Cancelamento de pedido reservado libera reserva e vira excedente

**Rationale**: Se a ordem de producao continuar, a quantidade que deixou de pertencer ao cliente deve ser tratada como excedente do lote e entrar no estoque somente quando produzida. Isso preserva a decisao operacional de continuar o lote.

**Alternatives considered**:
- Reduzir automaticamente a ordem: rejeitado porque a producao pode ja estar em andamento ou continuar sendo viavel para estoque.
- Bloquear cancelamento: rejeitado porque o CRM precisa refletir o cancelamento comercial real.

## Decision: Atendimento parcial automatico segue ordem de criacao dos pedidos

**Rationale**: Quando a producao real for menor que o reservado, a regra precisa ser previsivel e auditavel. Usar a ordem de criacao dos pedidos evita escolha manual subjetiva e permite explicar por que alguns pedidos ficaram pendentes.

**Alternatives considered**:
- Escolha manual pelo ADMIN: rejeitado para v1 porque aumenta decisao humana em momento critico.
- Reducao proporcional de todos os pedidos: rejeitado porque pode gerar varias entregas parciais pequenas e pouco praticas.
- Bloquear conclusao: rejeitado porque impediria registrar producao real menor.

## Decision: Historico explicito de eventos e movimentos de estoque

**Rationale**: A constituicao exige entrega incremental auditavel, e esta feature altera compromissos comerciais e estoque. Eventos de producao e movimentos de estoque permitem explicar quem reservou, concluiu, ajustou, cancelou, atendeu parcialmente ou gerou excedente.

**Alternatives considered**:
- Confiar apenas em `updated_at`: rejeitado por nao capturar quantidade, motivo e ator da mudanca.
- Log apenas em texto livre no pedido: rejeitado porque nao suporta auditoria confiavel nem reconciliacao de estoque.

## Decision: Finalizacao e cancelamento com permissao ADMIN

**Rationale**: Concluir producao, inserir excedente no estoque, cancelar ordem com pedidos vinculados e ajustar quantidade produzida afetam estoque e cliente. Essas acoes devem ficar restritas a ADMIN, enquanto Colaborador pode acompanhar e mover etapas operacionais permitidas.

**Alternatives considered**:
- Liberar todas as acoes ao Colaborador: rejeitado por risco de alteracao indevida de estoque.
- Bloquear Colaborador de todo o modulo: rejeitado porque a operacao diaria precisa acompanhar e atualizar etapas de producao.
