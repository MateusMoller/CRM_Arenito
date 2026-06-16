# Research: Modulo de Clientes CRM

## Decision: manter clientes em rota autenticada unica com detalhe dedicado

**Rationale**: A listagem `/customers` resolve busca e criacao rapida, enquanto
`/customers/$id` concentra endereco, resumo comercial, historico de pedidos,
frete estimado, chat e novo pedido. Esse desenho corresponde ao uso operacional
do CRM durante atendimento.

**Alternatives considered**:
- Criar uma tela separada so para frete: rejeitado porque frete e contexto do
  cliente, nao um modulo independente neste escopo.
- Colocar historico completo na listagem: rejeitado porque deixaria a lista
  densa demais para uso mobile.

## Decision: endereco estruturado no cliente

**Rationale**: Campos separados de logradouro/localidade, numero, complemento,
bairro, cidade, UF e CEP permitem busca por cidade/bairro, exibicao legivel e
referencia clara para frete estimado.

**Alternatives considered**:
- Campo unico de endereco: simples, mas limita busca e validação operacional.
- Entidade separada de multiplos enderecos: util no futuro, mas excede o
  escopo atual de cadastro essencial.

## Decision: frete estimado como dados comerciais do cliente

**Rationale**: A spec pede preco estimado de frete ligado ao cliente. Como nao
ha regra automatica de calculo, o valor deve ser registrado e atualizado pela
equipe, com observacao e data de atualizacao para contexto comercial.

**Alternatives considered**:
- Calculo automatico por distancia: rejeitado porque exige regras logisticas e
  integracoes nao especificadas.
- Frete somente por pedido: rejeitado porque o objetivo e apoiar orcamentos no
  perfil do cliente antes da venda.

## Decision: historico de compras derivado de pedidos existentes

**Rationale**: Pedidos ja possuem `customer_id`, status, total e itens. Reusar
esses vinculos preserva integridade e evita duplicar dados de historico.

**Alternatives considered**:
- Copiar resumo de cada pedido para tabela de cliente: rejeitado por risco de
  divergencia.
- Criar evento manual de historico: pode ser util depois, mas nao e necessario
  para historico de compras pedido/item.

## Decision: ADMIN e Colaborador podem manter clientes

**Rationale**: A spec define que ambos podem cadastrar, editar e consultar
clientes para operacao diaria. Acoes sensiveis futuras, como exclusao ou
mesclagem de duplicados, devem ficar fora do fluxo atual ou restritas a ADMIN.

**Alternatives considered**:
- Somente ADMIN editar cliente: rejeitado porque atrapalha atendimento diario.
- Permitir exclusao comum: rejeitado porque historico de pedidos deve ser
  preservado.
