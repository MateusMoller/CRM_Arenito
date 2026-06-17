# Feature Specification: Desvincular Pedidos da Producao

**Feature Branch**: `004-desvincular-producao-pedidos`

**Created**: 2026-06-16

**Status**: Draft

**Input**: User description: "Agora eu quero que estruture melhor a forma em que ira ser tratado pedidos, pois gostaria que fosse desvinculado o pedido da producao. O cliente solicitou um pedido de 50 unidades de um item X, mas nao vale a pena produtivamente produzir apenas 50 unidades deste item X, mas sim 100 unidades, entao quero que eu consiga organizar o card de producao com o pedido do cliente reservado na ordem de producao de 100 unidades, e que futuramente quando concluida e entregue as 50 unidades do cliente as outras 50 restantes serao incluidas automaticamente no estoque."

## Clarifications

### Session 2026-06-16

- Q: O que acontece com a quantidade reservada ao cliente quando a producao termina antes da entrega? -> A: Ao concluir a producao, a quantidade reservada ao cliente fica como estoque reservado/pronto para entrega; somente o excedente entra no estoque disponivel.
- Q: O pedido comercial pode ser criado quando nao ha estoque disponivel para entrega imediata? -> A: Sim. O pedido pode ser criado sem estoque disponivel; o item fica como demanda pendente de producao/reserva.
- Q: O que acontece se um pedido reservado em uma ordem de producao ativa for cancelado? -> A: Cancelar o pedido libera a reserva; se a ordem continuar, a quantidade liberada vira excedente e entra no estoque quando produzida.
- Q: O que acontece quando a quantidade produzida e menor que a quantidade total reservada para clientes? -> A: O sistema atende parcialmente os pedidos automaticamente pela ordem de criacao e deixa o restante pendente.
- Q: Pode existir ordem de producao sem pedido de cliente vinculado? -> A: Sim. Ordem de producao sem pedido vinculado e permitida; toda quantidade produzida entra no estoque disponivel ao concluir.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Planejar producao maior que o pedido (Priority: P1)

Como usuario responsavel por producao, quero criar uma ordem de producao com quantidade maior que a quantidade solicitada pelo cliente, mantendo o pedido do cliente reservado dentro dessa ordem, para produzir lotes economicamente viaveis sem perder o compromisso com o cliente.

**Why this priority**: Esta historia resolve o problema central: o pedido do cliente deixa de ser o proprio card de producao e passa a ser um compromisso reservado dentro de uma ordem produtiva mais ampla.

**Independent Test**: Criar um pedido de cliente para 50 unidades de um produto, criar uma ordem de producao para 100 unidades do mesmo produto, vincular o pedido de 50 unidades a essa ordem e confirmar que o card de producao mostra 100 unidades planejadas, 50 unidades reservadas para cliente e 50 unidades excedentes previstas.

**Acceptance Scenarios**:

1. **Given** um pedido de cliente com 50 unidades de um produto, **When** o usuario cria uma ordem de producao de 100 unidades para o mesmo produto e vincula o pedido, **Then** o sistema registra a ordem com 100 unidades planejadas e o pedido com 50 unidades reservadas nessa ordem.
2. **Given** uma ordem de producao com pedidos vinculados, **When** o usuario visualiza o quadro de producao, **Then** o card exibe a quantidade total da ordem, a quantidade comprometida com pedidos e a quantidade excedente prevista.
3. **Given** uma ordem de producao existente para o produto correto, **When** o usuario vincula mais um pedido a essa ordem, **Then** o sistema recalcula os totais reservados e excedentes da ordem sem alterar a quantidade original do pedido do cliente.
4. **Given** que o usuario quer produzir para formar estoque, **When** cria uma ordem de producao sem pedidos vinculados, **Then** o sistema permite a ordem e considera toda a quantidade produzida como futuro estoque disponivel ao concluir.

---

### User Story 2 - Acompanhar producao separada do pedido (Priority: P2)

Como usuario operacional, quero movimentar a ordem de producao por etapas sem transformar cada pedido do cliente em um card separado de producao, para controlar a fabrica por lotes e manter os pedidos vinculados visiveis.

**Why this priority**: Depois que o lote existe, a equipe precisa enxergar o andamento da producao por ordem, nao por pedido individual, preservando a rastreabilidade entre producao e cliente.

**Independent Test**: Movimentar uma ordem de producao vinculada a um ou mais pedidos pelas etapas do quadro e confirmar que os pedidos permanecem vinculados, mas seus status comerciais nao sao confundidos com as etapas produtivas.

**Acceptance Scenarios**:

1. **Given** uma ordem de producao com pedidos vinculados, **When** o usuario move a ordem para uma nova etapa produtiva, **Then** a etapa da ordem muda e os pedidos vinculados continuam associados a ela.
2. **Given** um pedido vinculado a uma ordem em producao, **When** o usuario consulta o pedido do cliente, **Then** consegue ver que ele esta reservado em uma ordem de producao e qual a etapa atual dessa ordem.
3. **Given** uma ordem de producao com quantidade planejada maior que a soma dos pedidos, **When** o usuario visualiza seus detalhes, **Then** o sistema diferencia claramente quantidade planejada, quantidade reservada para clientes e excedente previsto.

---

### User Story 3 - Concluir lote e atualizar estoque excedente (Priority: P3)

Como usuario responsavel por fechamento de producao, quero concluir uma ordem de producao e entregar os pedidos vinculados, para que a quantidade dos clientes seja baixada corretamente e o excedente produzido entre automaticamente no estoque.

**Why this priority**: Esta historia completa o ciclo de negocio: a producao atende o cliente e transforma o excedente em estoque disponivel para vendas futuras.

**Independent Test**: Concluir uma ordem de 100 unidades vinculada a um pedido de 50 unidades, confirmar que as 50 unidades do cliente ficam reservadas/prontas para entrega, registrar a entrega do pedido e confirmar que as 50 unidades excedentes entram como estoque disponivel.

**Acceptance Scenarios**:

1. **Given** uma ordem de producao de 100 unidades com 50 unidades reservadas para um pedido, **When** a ordem e concluida antes da entrega, **Then** o sistema mantem 50 unidades como reservadas/prontas para entrega e adiciona somente as 50 unidades excedentes ao estoque disponivel.
2. **Given** uma ordem concluida com varios pedidos vinculados, **When** os pedidos sao entregues, **Then** o sistema calcula o excedente usando a quantidade produzida menos a soma das quantidades entregues aos clientes.
3. **Given** uma ordem de producao concluida, **When** o usuario tenta concluir novamente a mesma ordem, **Then** o sistema impede duplicidade de entrada em estoque ou duplicidade de entrega.

---

### Edge Cases

- O que acontece quando a soma dos pedidos vinculados e maior que a quantidade planejada da ordem de producao?
- Como o sistema trata uma ordem de producao parcialmente concluida ou com quantidade real produzida diferente da quantidade planejada?
- Se a quantidade produzida for menor que a quantidade total reservada para clientes, o sistema deve atender automaticamente as reservas pela ordem de criacao dos pedidos e deixar o saldo restante como pendente de producao/reserva.
- Como o sistema impede que um pedido seja vinculado a duas ordens de producao ao mesmo tempo para o mesmo item?
- Quando um pedido reservado em uma ordem ativa e cancelado, sua reserva deve ser liberada e, se a ordem continuar, a quantidade liberada deve virar excedente planejado/produzido para entrada em estoque no fechamento.
- Como cancelar ou ajustar uma ordem de producao que ainda possui pedidos de clientes vinculados?
- Como registrar perdas, quebras ou refugos quando a producao final for menor que o planejado?
- Como lidar com pedidos de produtos diferentes dentro da mesma ordem, se isso vier a ser permitido no futuro?
- Ordens de producao sem pedido vinculado devem ser permitidas e, ao serem concluidas, toda a quantidade produzida deve entrar como estoque disponivel.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow a customer order item to be linked to a production order without making the customer order itself the production card.
- **FR-002**: System MUST allow a production order quantity to be greater than the linked customer order quantity for the same product.
- **FR-003**: System MUST show, for each production order, planned quantity, quantity reserved for linked customer orders, and expected surplus quantity.
- **FR-004**: System MUST prevent the same customer order item quantity from being reserved more than once across active production orders.
- **FR-005**: System MUST prevent linked customer order quantities from exceeding the production order quantity unless the user explicitly adjusts the production order quantity first.
- **FR-006**: System MUST allow customer orders to be created even when there is no available stock for immediate delivery; such order items MUST be treated as pending production/reservation demand.
- **FR-007**: System MUST allow users to view all customer orders reserved inside a production order, including customer name, product, quantity, and delivery/commercial status.
- **FR-008**: System MUST allow users to view from a customer order whether its items are reserved in a production order and what the current production stage is.
- **FR-009**: System MUST keep production stage tracking separate from customer order commercial status, so moving production does not automatically mark a customer order as delivered.
- **FR-010**: System MUST calculate surplus as produced quantity minus quantities fulfilled for linked customer orders.
- **FR-011**: System MUST add only surplus quantity automatically to available stock when production is completed; quantities reserved for linked customers MUST remain reserved/ready for delivery until delivered, cancelled, or otherwise released.
- **FR-012**: System MUST prevent duplicate stock entries if a completed production order is processed more than once.
- **FR-013**: System MUST support quantity adjustment at production completion when actual produced quantity differs from planned quantity.
- **FR-014**: System MUST require a clear user confirmation before completing a production order that will affect customer fulfillment or stock.
- **FR-015**: System MUST keep an auditable history of reservation, completion, fulfillment, surplus, cancellation, and adjustment events for production orders.
- **FR-016**: System MUST automatically fulfill linked customer reservations by customer order creation order when produced quantity is insufficient for all reservations, and MUST leave any remaining customer quantities pending production/reservation.
- **FR-017**: System MUST release reservations when a linked customer order item is cancelled; if the production order continues, the released quantity MUST become planned/produced surplus eligible for stock entry at completion.
- **FR-018**: System MUST allow production orders without linked customer orders; when completed, their entire confirmed produced quantity MUST enter available stock.
- **FR-AUTH**: ADMIN users MUST be able to create, adjust, complete, and cancel production orders; Colaborador users MAY move production stages and view reservations, but ADMIN approval is required for actions that alter stock or finalize fulfillment.
- **FR-WHATSAPP**: This feature MUST NOT change WhatsApp phone, conversation, inbound message, outbound message, or webhook behavior; customer communication may only reference production/order status already available in the CRM.
- **FR-PRODUCTION**: This feature MUST replace the current assumption that each order card directly represents production; production sequencing MUST be based on production orders with their own stages, while customer orders remain linked commitments.
- **FR-STOCK**: Available stock MUST increase only by confirmed surplus after production completion; reserved stock MUST represent customer commitments, including produced units ready for delivery, and MUST be released, consumed, or converted according to delivery, cancellation, or production completion outcomes.

### Key Entities *(include if feature involves data)*

- **User/Profile**: Authenticated employee with role ADMIN or Colaborador and permissions for production, stock, and order actions.
- **Customer**: Client record with name, WhatsApp phone, email, notes, and links to conversations and orders.
- **Customer Order/Order Item**: Commercial commitment requested by a customer, containing product, requested quantity, price, customer, and delivery/commercial status.
- **Production Order**: Factory work unit for one product and planned quantity, independent from a single customer order, with its own production stage and completion state.
- **Production Reservation**: Link between a customer order item and a production order, defining how many units from the production order are reserved for that customer commitment.
- **Production Surplus**: Quantity produced beyond the linked customer commitments and eligible to become available stock after completion.
- **Product/Stock**: Inventory item with price, total stock, reserved stock, available stock, and stock movements resulting from production surplus, delivery, cancellation, or adjustment.
- **Production Event History**: Audit trail of key changes, including reservation, stage movement, completion, surplus entry, delivery, cancellation, and manual adjustment.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can create a production order larger than the customer order and reserve the customer quantity in under 2 minutes.
- **SC-002**: At least 95% of production cards clearly show total planned quantity, customer-reserved quantity, and expected surplus without opening a secondary screen.
- **SC-003**: A completed production order with surplus keeps customer quantities reserved/ready for delivery and updates only surplus available stock with zero duplicated stock entries in repeated completion attempts.
- **SC-004**: Users can trace any customer order item to its production order and current production stage in under 30 seconds.
- **SC-005**: The system prevents over-reservation of production quantity in 100% of tested reservation attempts.
- **SC-006**: In insufficient-production scenarios, the system automatically allocates produced quantity by customer order creation order and leaves any remaining quantities pending with a visible status in 100% of tested attempts.
- **SC-007**: The system records an auditable event for 100% of production completion, surplus stock entry, partial fulfillment, cancellation, and quantity adjustment actions.
- **SC-CRM**: A staff user can complete the target CRM workflow from customer context to WhatsApp/order/stock outcome without leaving the authenticated app.
- **SC-SECURITY**: Unauthorized users cannot access operational data, and Colaborador users cannot perform ADMIN-only actions.

## Assumptions

- Existing authentication and role model with ADMIN and Colaborador will be reused.
- A customer order remains the commercial commitment, while a production order becomes the operational factory commitment.
- Initial production orders are assumed to concern one product at a time; mixed-product production batches are outside this first version unless clarified later.
- Customer delivery remains a distinct action from production completion, even when both happen close together.
- If actual production is smaller than planned, customer reservations have priority over surplus stock and are fulfilled by customer order creation order until produced quantity is exhausted.
- Stock should not increase from planned surplus until the production order is actually completed and confirmed.
- Production orders can be created to replenish stock even when there is no linked customer order.
- Existing WhatsApp communication remains unchanged and can later consume the improved order/production statuses if needed.
