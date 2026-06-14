# Feature Specification: Catalogo de Produtos

**Feature Branch**: `001-catalogo-produtos`

**Created**: 2026-06-12

**Status**: Draft

**Input**: User description: "quero que crie um modulo de catalogo, para que seja possivel criar os produtos, que futuramente serao vinculados a pedidos, estoque e producao, este produto deve conter as seguintes informacoes: Imagem; Nome do produto; Unidade de medida; valor (por unidade de medida). a interface deve ser simples, intuitiva e totalmente responsivo para aparelhos moveis, de forma que os usuarios de aparelhos moveis tenham uma boa experiencia"

## Clarifications

### Session 2026-06-12

- Q: Como o catalogo deve tratar unidades de medida? -> A: Lista controlada de unidades comuns, com opcao ADMIN para adicionar novas.
- Q: Como a imagem do produto deve ser informada? -> A: Upload direto de imagem pelo usuario.
- Q: Como produtos removidos do catalogo devem ser tratados? -> A: Produtos podem ser inativados, nao excluidos definitivamente.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar produto no catalogo (Priority: P1)

Um usuario ADMIN cadastra um novo produto no catalogo informando imagem, nome,
unidade de medida e valor por unidade de medida, para que o produto fique pronto
para ser usado futuramente em pedidos, estoque e producao.

**Why this priority**: O catalogo e a base para pedidos, estoque e producao; sem
produtos cadastrados, os demais fluxos nao conseguem referenciar itens
padronizados.

**Independent Test**: Um ADMIN consegue abrir o modulo de catalogo, cadastrar um
produto completo e ver o produto salvo na listagem com todos os dados essenciais.

**Acceptance Scenarios**:

1. **Given** um ADMIN autenticado no sistema, **When** ele informa imagem, nome,
   unidade de medida e valor valido, **Then** o produto e salvo e aparece no
   catalogo.
2. **Given** um ADMIN preenchendo o cadastro, **When** algum campo obrigatorio
   estiver ausente ou invalido, **Then** o sistema impede o salvamento e informa
   claramente o que precisa ser corrigido.

---

### User Story 2 - Consultar catalogo em aparelhos moveis (Priority: P2)

Um usuario ADMIN ou Colaborador consulta o catalogo em um aparelho movel para
encontrar rapidamente produtos existentes e conferir imagem, nome, unidade de
medida e valor por unidade.

**Why this priority**: A equipe pode operar pelo celular; a consulta precisa ser
rapida e confortavel para apoiar atendimento, separacao e conferencias.

**Independent Test**: Em uma tela estreita, o usuario consegue navegar pela
listagem, identificar produtos e abrir ou visualizar seus dados sem cortes,
sobreposicoes ou controles pequenos demais.

**Acceptance Scenarios**:

1. **Given** um usuario autenticado acessando pelo celular, **When** ele abre o
   catalogo, **Then** a listagem se adapta ao tamanho da tela e mantem os dados
   legiveis.
2. **Given** um catalogo com varios produtos, **When** o usuario procura um item
   visualmente na listagem, **Then** imagem, nome, unidade e valor estao
   disponiveis sem exigir zoom manual.

---

### User Story 3 - Manter dados basicos do produto (Priority: P3)

Um ADMIN atualiza dados basicos de um produto ja cadastrado quando houver mudanca
de imagem, nome, unidade de medida ou valor por unidade, mantendo o catalogo
confiavel para uso futuro.

**Why this priority**: Produtos podem mudar de preco, unidade ou apresentacao; o
catalogo precisa permitir correcao antes de integrar pedidos, estoque e
producao.

**Independent Test**: Um ADMIN edita um produto existente, salva as alteracoes e
ve a listagem refletir os novos dados sem duplicar o produto.

**Acceptance Scenarios**:

1. **Given** um produto existente, **When** um ADMIN altera seus dados e salva,
   **Then** o catalogo mostra o produto atualizado.
2. **Given** um Colaborador autenticado, **When** ele acessa um produto, **Then**
   ele consegue consultar os dados, mas nao consegue alterar informacoes do
   catalogo.
3. **Given** um produto que nao deve mais ser usado em novos fluxos, **When** um
   ADMIN o inativa, **Then** ele deixa de aparecer como opcao ativa para uso
   futuro, mas seu historico permanece preservado.

### Edge Cases

- Produto sem imagem, nome, unidade de medida ou valor valido nao pode ser
  cadastrado como produto ativo.
- Valor por unidade deve aceitar valores monetarios positivos e rejeitar zero,
  valores negativos ou formatos invalidos.
- Nomes iguais ou muito parecidos devem ser visiveis de forma que o usuario
  consiga diferenciar produtos antes de usa-los em pedidos futuros.
- Imagens muito grandes, ausentes ou invalidas devem gerar orientacao clara para
  o usuario corrigir o cadastro.
- Em telas pequenas, botoes, campos, textos e imagens nao podem se sobrepor nem
  exigir zoom manual para uso normal.
- Produtos inativos devem permanecer preservados para historico e auditoria, mas
  nao devem ser apresentados como produtos disponiveis para novos vinculos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST oferecer um modulo de catalogo acessivel a usuarios
  autenticados.
- **FR-002**: O sistema MUST permitir que usuarios ADMIN cadastrem produtos com
  imagem, nome do produto, unidade de medida e valor por unidade de medida.
- **FR-002c**: O sistema MUST permitir que a imagem do produto seja adicionada
  por upload direto no cadastro e na edicao do produto.
- **FR-002a**: O sistema MUST oferecer uma lista controlada de unidades de
  medida comuns para o cadastro de produtos.
- **FR-002b**: O sistema MUST permitir que usuarios ADMIN adicionem novas
  unidades de medida quando uma unidade operacional da empresa ainda nao existir
  na lista.
- **FR-003**: O sistema MUST bloquear o cadastro de produto ativo quando imagem,
  nome, unidade de medida ou valor valido estiver ausente.
- **FR-004**: O sistema MUST permitir que usuarios ADMIN editem os dados basicos
  de um produto existente sem criar duplicatas acidentais.
- **FR-004a**: O sistema MUST permitir que usuarios ADMIN inativem produtos que
  nao devem mais ser usados em novos fluxos.
- **FR-004b**: O sistema MUST preservar produtos inativos para historico,
  auditoria e futuros vinculos ja existentes, sem exclusao definitiva pelo fluxo
  normal do catalogo.
- **FR-005**: O sistema MUST permitir que usuarios ADMIN e Colaborador consultem
  a listagem de produtos.
- **FR-006**: O sistema MUST impedir que usuarios Colaborador criem ou editem
  produtos do catalogo ou unidades de medida.
- **FR-007**: O sistema MUST exibir, na listagem ou detalhe do produto, imagem,
  nome, unidade de medida e valor por unidade de medida.
- **FR-008**: O sistema MUST apresentar mensagens claras quando o usuario tentar
  salvar dados obrigatorios ausentes ou invalidos.
- **FR-009**: O sistema MUST manter os produtos estruturados para vinculacao
  futura com pedidos, estoque e producao.
- **FR-010**: A interface MUST ser simples, intuitiva e totalmente responsiva em
  aparelhos moveis.
- **FR-011**: Em aparelhos moveis, o sistema MUST permitir cadastro e consulta
  do produto sem zoom manual, sem sobreposicao visual e com controles acionaveis
  confortavelmente por toque.
- **FR-AUTH**: ADMIN pode criar, editar e consultar produtos; Colaborador pode
  consultar produtos, mas nao pode criar nem editar produtos.
- **FR-WHATSAPP**: Esta feature nao altera conversas, mensagens, webhooks ou
  envio de WhatsApp.
- **FR-PRODUCTION**: Esta feature prepara produtos para vinculacao futura com
  producao, mas nao altera estados de kanban nem sequenciamento produtivo.
- **FR-STOCK**: Esta feature prepara produtos para vinculacao futura com estoque,
  mas nao movimenta estoque, reserva, entrega ou cancelamento.

### Key Entities *(include if feature involves data)*

- **User/Profile**: Usuario autenticado com papel ADMIN ou Colaborador, usado
  para determinar permissoes no catalogo.
- **Product**: Item comercial da Arenitos Moller com imagem, nome, unidade de
  medida, valor por unidade de medida e status ativo/inativo; sera referenciado
  futuramente por pedidos, estoque e producao.
- **Product Image**: Representacao visual obrigatoria do produto no catalogo,
  adicionada por upload direto e usada para facilitar identificacao por
  usuarios.
- **Unit of Measure**: Unidade controlada associada ao preco do produto, como
  unidade, metro, metro quadrado, metro cubico, peca ou outra unidade
  operacional usada pela empresa; novas unidades podem ser criadas por ADMIN.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um ADMIN consegue cadastrar um produto completo em ate 2 minutos
  sem suporte externo.
- **SC-002**: 100% dos produtos ativos exibem imagem, nome, unidade de medida e
  valor por unidade de medida.
- **SC-003**: Em uma tela de celular comum, usuarios conseguem consultar o
  catalogo sem zoom manual e sem perda de informacao essencial.
- **SC-004**: Colaboradores conseguem visualizar produtos, mas nao conseguem
  criar nem editar registros do catalogo.
- **SC-005**: Ao tentar salvar um produto invalido, o usuario recebe uma
  orientacao clara sobre todos os campos que precisam de correcao.
- **SC-006**: Produtos inativados deixam de estar disponiveis para novos usos,
  mas continuam preservados para consulta historica.
- **SC-CRM**: O modulo de catalogo cria a base de produtos necessaria para
  futuros fluxos de pedidos, estoque e producao sem sair do app autenticado.
- **SC-SECURITY**: Usuarios nao autenticados nao acessam o catalogo, e
  Colaboradores nao executam acoes administrativas do catalogo.

## Assumptions

- O cadastro e manutencao do catalogo sao atividades administrativas, por isso
  ficam restritos a usuarios ADMIN.
- Usuarios Colaborador precisam consultar produtos para apoiar atendimento e
  operacao, mas nao devem alterar dados mestres do catalogo.
- Produtos cadastrados nesta feature ainda nao movimentam estoque nem aparecem
  automaticamente em pedidos ou producao ate que essas integracoes sejam
  especificadas.
- A imagem do produto e obrigatoria para produtos ativos porque ajuda a equipe a
  identificar visualmente os itens em telas pequenas.
- O usuario nao precisara informar URL manual para a imagem do produto.
- O fluxo normal do catalogo nao fara exclusao definitiva de produtos.
