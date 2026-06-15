# Data Model: Preparacao para Hospedagem na Vercel

Esta feature nao adiciona novas tabelas de negocio. Os dados abaixo representam
artefatos de configuracao e validacao necessarios para publicar o prototipo com
seguranca.

## Entity: Deployment Environment

**Purpose**: Representa o ambiente usado para disponibilizar o prototipo.

**Fields**:
- `name`: Local, Preview ou Production.
- `url`: URL publica gerada ou dominio associado.
- `branch`: branch ou origem do deploy.
- `status`: Pending, Ready, Failed ou Rolled Back.
- `audience`: publico pretendido, como equipe interna ou cliente.

**Validation Rules**:
- Um ambiente compartilhado com o cliente deve estar em `Ready`.
- A URL enviada ao cliente deve ser a URL validada no checklist.
- Preview e preferido para demonstracao inicial; Production so deve ser usada
  quando explicitamente aprovada.

## Entity: Environment Variable

**Purpose**: Define configuracoes externas necessarias para o prototipo.

**Fields**:
- `name`: nome da variavel.
- `environment`: ambiente em que a variavel se aplica.
- `required`: se bloqueia ou nao a demonstracao.
- `visibility`: publicavel no cliente ou segredo restrito.
- `source`: origem autorizada do valor.

**Validation Rules**:
- Variaveis obrigatorias devem existir no ambiente antes do deploy validado.
- Chaves privadas, senhas e service-role keys nao podem ser expostas ao cliente.
- Mudancas em variaveis exigem novo deployment antes de nova validacao.

## Entity: Demo User

**Purpose**: Usuario autorizado para cliente ou equipe acessar o prototipo.

**Fields**:
- `email`: identificador de login.
- `role`: ADMIN ou Colaborador.
- `purpose`: cliente, demonstracao interna ou validacao tecnica.
- `active`: se o acesso esta liberado.

**Validation Rules**:
- O cliente deve receber apenas usuarios necessarios para a demonstracao.
- Usuarios de demonstracao devem respeitar as mesmas regras de acesso do app.
- Acesso deve poder ser revisado ou revogado depois da avaliacao.

## Entity: Readiness Check

**Purpose**: Resultado de uma verificacao antes de compartilhar a URL.

**Fields**:
- `name`: nome da verificacao.
- `category`: build, ambiente, seguranca, CRM, responsividade ou recuperacao.
- `status`: Pass, Fail ou Blocked.
- `evidence`: comando, URL, tela ou observacao usada para comprovar.
- `blocking`: se impede o envio ao cliente.

**Validation Rules**:
- Nenhum item bloqueante pode estar em Fail ou Blocked antes do envio da URL.
- Falhas de seguranca, autenticacao, build e carregamento dos modulos principais
  bloqueiam compartilhamento.
- Avisos nao bloqueantes devem ser documentados para acompanhamento.

## Entity: Shareable Prototype

**Purpose**: Versao especifica do prototipo aprovada para envio ao cliente.

**Fields**:
- `url`: URL final compartilhada.
- `validated_at`: momento da validacao.
- `validated_by`: responsavel pela validacao.
- `deployment_status`: status do deploy usado.
- `known_limitations`: limitacoes aceitas para a demonstracao.

**Validation Rules**:
- Deve apontar para deployment validado.
- Deve ter checklist completo com zero falhas criticas.
- Deve informar limitacoes conhecidas que podem aparecer ao cliente.
