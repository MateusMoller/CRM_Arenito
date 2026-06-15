# Contract: Deployment Readiness

Este contrato define o minimo que deve estar verdadeiro antes de compartilhar o
prototipo do CRM Arenito com o cliente.

## Local Readiness

- TypeScript check passa sem erros.
- Lint passa para arquivos alterados ou para o projeto, conforme escopo das
  tarefas.
- Build de producao local passa.
- Arquivos locais com credenciais continuam ignorados pelo Git.
- O app local abre tela de login e modulos principais com as variaveis atuais.

## Hosting Configuration

- O projeto esta conectado a uma conta/projeto Vercel correto.
- O runtime de Node usado pelo deploy e compativel com o runtime declarado pelo
  projeto.
- A estrategia de deploy esta definida como Vercel Preview para esta
  demonstracao; Production esta fora do escopo desta etapa.
- A URL compartilhavel e identificada e registrada no checklist.
- Deve existir um caminho claro para novo deploy ou rollback se a URL validada
  quebrar.

## Environment Contract

Required client/runtime variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Required server-only variable when validating the WhatsApp inbound webhook or
other server-admin flows:

- `SUPABASE_SERVICE_ROLE_KEY`

Forbidden in public/client bundle:

- Supabase service-role key.
- Database password.
- Tokens de deploy.
- Segredos de webhook ou provider WhatsApp.
- Qualquer valor de `.env` que nao seja explicitamente publicavel.

## Access Contract

- Visitantes anonimos nao podem visualizar dados operacionais.
- Usuario Colaborador deve conseguir acessar os fluxos de demonstracao
  permitidos.
- Usuario ADMIN deve preservar acesso administrativo existente e sera o perfil
  entregue ao cliente para avaliacao do prototipo.
- Credenciais de demonstracao permanecem ativas indefinidamente ate nova
  decisao registrada de revogar, rotacionar ou substituir o acesso.

## CRM Smoke Contract

Antes de enviar a URL:

- Painel abre apos login.
- Clientes abre e lista registros.
- Catalogo abre e lista produtos.
- Pedidos/Kanban abre sem quebrar regras existentes.
- Estoque abre sem alterar reservas ou quantidades.
- Chat WhatsApp abre sem alterar mensagens ou webhooks.
- Uma rota autenticada acessada diretamente por URL funciona apos login ou
  bloqueia corretamente quando anonima.

## Mobile Contract

- A URL abre em viewport mobile.
- Navegacao principal permanece acessivel.
- Modulos demonstrados nao apresentam overflow horizontal.
- Formularios e botoes principais permanecem utilizaveis sem zoom manual.

## Share Decision

O prototipo so pode ser enviado ao cliente quando:

- Deploy esta pronto.
- URL publica de Preview foi validada.
- Ambiente tem variaveis obrigatorias.
- Nenhum item bloqueante falhou.
- Limitacoes conhecidas foram anotadas.
