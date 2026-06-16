# Feature Specification: Modulo de Clientes CRM

**Feature Branch**: `002-clientes-crm`

**Created**: 2026-06-14

**Status**: Draft

**Input**: User description: "crie uma spec, utilizando o speckit-specify para estruturar o modulo de clientes, este modulo tem como intuito fazer o cadastro e controle do cliente, com as informações cruciais, como nome, telefone, endereço histórico de pedidos, preço estimado de frete e coisas parecidas"

## Clarifications

### Session 2026-06-15

- Q: Como o sistema deve tratar clientes com telefone/WhatsApp ja existente? -> A: Bloquear cadastro com telefone/WhatsApp ja existente e orientar o usuario a abrir o cliente existente.
- Q: Como o sistema deve armazenar estimativas de frete do cliente? -> A: Manter a estimativa de frete como campo editavel no cadastro do cliente, representando o valor atual.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar e manter dados do cliente (Priority: P1)

Um usuario autenticado cadastra ou atualiza um cliente com as informacoes essenciais para relacionamento comercial: nome, telefone/WhatsApp, endereco completo, observacoes operacionais e dados de contato.

**Why this priority**: O cadastro confiavel do cliente e a base do CRM. Sem dados corretos de contato e endereco, a equipe nao consegue atender, cotar frete, abrir pedidos ou consultar historico com seguranca.

**Independent Test**: Um usuario autenticado consegue criar um cliente completo, localizar esse cliente na listagem e abrir sua pagina de detalhe vendo nome, telefone, endereco e observacoes salvos.

**Acceptance Scenarios**:

1. **Given** um usuario autenticado no modulo de clientes, **When** ele informa nome, telefone e endereco completo, **Then** o cliente e salvo e aparece na listagem com as principais informacoes.
2. **Given** um cliente existente, **When** um usuario autenticado altera telefone, endereco ou observacoes, **Then** a pagina do cliente passa a exibir os dados atualizados sem duplicar o cadastro.
3. **Given** um cadastro de cliente sem nome, **When** o usuario tenta salvar, **Then** o sistema impede o salvamento e informa claramente que o nome e obrigatorio.

---

### User Story 2 - Consultar historico e contexto comercial do cliente (Priority: P2)

Um usuario autenticado abre o perfil do cliente para consultar rapidamente historico de pedidos, valores, status, itens comprados e resumo comercial antes de atender, negociar ou criar um novo pedido.

**Why this priority**: A equipe precisa entender o relacionamento anterior com o cliente para evitar retrabalho, acompanhar promessas comerciais e tomar decisoes de atendimento com contexto.

**Independent Test**: Com pedidos vinculados a um cliente, o usuario abre a pagina desse cliente e visualiza historico ordenado, status dos pedidos, itens e valores totais.

**Acceptance Scenarios**:

1. **Given** um cliente com pedidos anteriores, **When** o usuario abre o perfil do cliente, **Then** o sistema exibe o historico de pedidos com data, status, itens e valores.
2. **Given** um cliente sem pedidos, **When** o usuario abre o perfil do cliente, **Then** o sistema informa que ainda nao ha historico de pedidos.
3. **Given** um usuario consultando o cliente durante atendimento, **When** ele precisa iniciar um novo pedido, **Then** consegue fazer isso a partir do contexto do cliente.

---

### User Story 3 - Registrar e consultar estimativa de frete (Priority: P3)

Um usuario autenticado registra uma estimativa de frete para o cliente, associada ao endereco e a observacoes relevantes, para apoiar orcamentos e alinhamento comercial antes da venda.

**Why this priority**: O frete influencia diretamente a negociacao e a viabilidade do pedido. Ter uma estimativa registrada reduz erros de comunicacao e evita recalculos repetidos.

**Independent Test**: O usuario informa um valor estimado de frete para um cliente e consegue consultar esse valor no perfil do cliente junto ao endereco usado como referencia.

**Acceptance Scenarios**:

1. **Given** um cliente com endereco cadastrado, **When** o usuario informa um preco estimado de frete, **Then** esse valor fica visivel no perfil do cliente.
2. **Given** um cliente sem endereco suficiente, **When** o usuario tenta registrar frete estimado, **Then** o sistema orienta que o endereco deve ser completado para tornar a estimativa confiavel.
3. **Given** uma estimativa de frete desatualizada, **When** o usuario edita o campo de frete ou observacao, **Then** o perfil do cliente exibe a estimativa atualizada como valor vigente.

---

### User Story 4 - Buscar clientes por dados operacionais (Priority: P4)

Um usuario autenticado busca clientes por nome, telefone, cidade, bairro ou outros dados relevantes para localizar rapidamente cadastros durante atendimento e operacao.

**Why this priority**: A busca reduz tempo de atendimento e evita criacao de registros duplicados quando o cliente ja existe.

**Independent Test**: O usuario pesquisa por diferentes dados do cliente e encontra o registro correto em poucos segundos.

**Acceptance Scenarios**:

1. **Given** uma lista com varios clientes, **When** o usuario busca por nome, telefone ou cidade, **Then** a listagem mostra os clientes correspondentes.
2. **Given** uma busca sem resultados, **When** nenhum cliente corresponde ao termo informado, **Then** o sistema informa que nenhum cliente foi encontrado.

### Edge Cases

- Cliente com nome igual ou parecido a outro deve continuar distinguivel por telefone, endereco ou observacoes.
- Cliente com telefone/WhatsApp ja existente nao deve gerar novo cadastro; o sistema deve orientar o usuario a abrir o cliente existente.
- Telefone ausente deve ser permitido quando o cliente ainda nao forneceu contato, mas o cadastro deve indicar claramente a falta de telefone.
- Endereco incompleto deve ser permitido para cadastro inicial, mas deve limitar a confiabilidade da estimativa de frete.
- Historico de pedidos cancelados, entregues ou em andamento deve permanecer visivel para contexto comercial.
- Valores de frete negativos, zero quando nao fizer sentido operacional, ou em formato invalido devem ser rejeitados com mensagem clara.
- Clientes sem pedidos devem exibir estado vazio compreensivel, sem parecer erro.
- Usuarios nao autenticados nao devem acessar dados de clientes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST oferecer um modulo de clientes acessivel somente a usuarios autenticados.
- **FR-002**: O sistema MUST permitir cadastrar clientes com nome obrigatorio e campos opcionais de telefone, email, endereco e observacoes.
- **FR-002a**: O sistema MUST bloquear cadastro ou atualizacao que reutilize telefone/WhatsApp ja vinculado a outro cliente, orientando o usuario a abrir o cadastro existente.
- **FR-003**: O sistema MUST permitir editar dados cadastrais do cliente sem criar duplicatas acidentais.
- **FR-004**: O sistema MUST exibir no perfil do cliente as informacoes principais de contato e endereco.
- **FR-005**: O sistema MUST permitir buscar clientes por nome, telefone, email, cidade, bairro ou endereco.
- **FR-006**: O sistema MUST exibir historico de pedidos vinculados ao cliente com data, status, itens e valores.
- **FR-007**: O sistema MUST apresentar um resumo comercial do cliente, incluindo quantidade de pedidos e valor total comprado.
- **FR-008**: O sistema MUST permitir registrar e atualizar preco estimado de frete do cliente.
- **FR-008a**: O sistema MUST tratar o preco estimado de frete como campo editavel do cadastro do cliente, mantendo o valor vigente em vez de um historico de estimativas.
- **FR-009**: O sistema MUST associar a estimativa de frete ao endereco atual ou a observacoes suficientes para indicar sua referencia.
- **FR-010**: O sistema MUST impedir valores de frete invalidos e orientar o usuario sobre como corrigir.
- **FR-011**: O sistema MUST permitir iniciar novo pedido a partir do perfil do cliente.
- **FR-012**: O sistema MUST indicar claramente quando cliente, endereco, historico ou frete ainda nao possuem informacoes cadastradas.
- **FR-013**: O sistema MUST reduzir risco de duplicidade exibindo informacoes de contato e endereco na busca e listagem.
- **FR-014**: O sistema MUST manter historico de pedidos preservado mesmo quando dados cadastrais do cliente forem atualizados.
- **FR-AUTH**: ADMIN e Colaborador podem cadastrar, editar e consultar clientes; acoes futuras de exclusao, mesclagem ou alteracao sensivel devem ser tratadas como permissao administrativa.
- **FR-WHATSAPP**: O telefone do cliente deve servir como dado de contato para relacionamento via WhatsApp, mas esta feature nao altera envio de mensagens, recebimento, webhooks ou conversas existentes.
- **FR-PRODUCTION**: Esta feature pode consultar pedidos do cliente, mas nao altera estados de kanban nem sequenciamento produtivo.
- **FR-STOCK**: Esta feature pode consultar pedidos e itens do cliente, mas nao altera estoque disponivel, estoque reservado, cancelamento ou entrega.

### Key Entities *(include if feature involves data)*

- **User/Profile**: Usuario autenticado da Arenitos Moller com permissao para consultar e manter clientes conforme seu papel operacional.
- **Customer**: Registro do cliente com nome, telefone, email, endereco, observacoes, resumo comercial e dados usados para atendimento.
- **Customer Address**: Endereco operacional do cliente, incluindo logradouro/localidade, numero, complemento, bairro, cidade, UF e CEP.
- **Freight Estimate**: Valor estimado de frete vigente associado ao cliente, com referencia de endereco, data de atualizacao e observacoes comerciais.
- **Order/Order Item**: Pedido e itens vinculados ao cliente, usados para compor historico de compras, valores e contexto de atendimento.
- **WhatsApp Contact**: Telefone usado para identificar ou iniciar relacionamento por WhatsApp sem modificar o modulo de mensagens nesta feature. Quando informado, o telefone/WhatsApp deve ser unico entre clientes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuario autenticado consegue cadastrar um cliente com contato e endereco em ate 2 minutos.
- **SC-002**: Um usuario autenticado consegue localizar um cliente existente por nome, telefone ou cidade em ate 10 segundos em uma base operacional comum.
- **SC-003**: 100% dos perfis de cliente exibem estado claro para contato, endereco, historico de pedidos e frete, mesmo quando algum dado ainda nao foi preenchido.
- **SC-004**: Um usuario consegue consultar historico de pedidos de um cliente e identificar ultimo pedido, status e valor total em ate 30 segundos.
- **SC-005**: Um usuario consegue registrar ou atualizar preco estimado de frete em ate 1 minuto quando o endereco esta disponivel.
- **SC-006**: A criacao de clientes duplicados por falta de contexto visual deve ser reduzida, exibindo pelo menos dois identificadores do cliente na listagem quando disponiveis.
- **SC-CRM**: A equipe consegue partir do perfil do cliente para consultar contato, endereco, historico, frete estimado e iniciar pedido sem sair do app autenticado.
- **SC-SECURITY**: Usuarios nao autenticados nao acessam dados de clientes, historico de pedidos ou informacoes comerciais.

## Assumptions

- O modulo de clientes e usado internamente pela equipe da Arenitos Moller durante atendimento, orcamento e acompanhamento de pedidos.
- Nome do cliente e obrigatorio; telefone, email, endereco e observacoes podem ser completados posteriormente.
- O preco estimado de frete e uma informacao comercial de apoio, nao um calculo definitivo de logistica, e deve ser mantido como campo editavel com o valor vigente.
- O historico de pedidos e derivado dos pedidos ja vinculados ao cliente.
- A feature nao cria uma regra automatica de calculo de frete; registra e apresenta uma estimativa informada ou atualizada pela equipe.
- A feature nao altera fluxos de WhatsApp, producao ou estoque, apenas usa dados relacionados para contexto do cliente.
