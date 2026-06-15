# Research: Preparacao para Hospedagem na Vercel

## Decision: Hospedar TanStack Start na Vercel usando suporte Nitro existente

**Rationale**: A documentacao oficial da Vercel indica que TanStack Start
funciona bem na plataforma quando pareado com Nitro. O projeto ja possui Nitro
como dependencia e a configuracao atual do Vite e gerenciada por
`@lovable.dev/vite-tanstack-config`, que ja declara suporte a Nitro em build.

**Alternatives considered**:
- Converter para aplicacao estatica: rejeitado porque o app usa SSR/rotas
  autenticadas e deve preservar comportamento de framework full-stack.
- Migrar para outro framework antes do prototipo: rejeitado por alto risco e
  baixo valor para a demonstracao.

## Decision: Manter Node.js 24.x para o prototipo, com validacao no deploy

**Rationale**: A documentacao oficial da Vercel lista 24.x como versao
disponivel e padrao atual, e o projeto ja fixa Node 24.16.0 em `.node-version`,
`.nvmrc` e `package.json`. O plano deve validar o deploy real em vez de reduzir
a versao sem necessidade.

**Alternatives considered**:
- Voltar para Node 22.x: rejeitado neste plano porque adicionaria mudanca de
  runtime sem evidencia atual de incompatibilidade na Vercel.
- Remover `engines.node`: rejeitado porque deixar o runtime implicito reduz
  previsibilidade entre maquina local e hospedagem.

## Decision: Usar Preview Deployment para validacao e compartilhamento inicial

**Rationale**: A Vercel separa ambientes Local, Preview e Production. Preview e
adequado para testes, QA e colaboracao sem afetar dominio final. Para um
prototipo de cliente, Preview reduz risco e permite validar a URL antes de
promover ou publicar em ambiente de producao.

**Alternatives considered**:
- Publicar direto em Production: rejeitado como primeira etapa porque o objetivo
  e demonstracao, nao lancamento final.
- Compartilhar ambiente local via tunel: rejeitado porque depende da maquina do
  desenvolvedor e nao representa hospedagem real.

## Decision: Variaveis do Supabase devem ser cadastradas por ambiente

**Rationale**: A Vercel aplica variaveis por ambiente e mudancas so afetam novos
deployments. A publicacao precisa declarar ao menos as variaveis publicaveis do
cliente Supabase usadas pelo app, mantendo segredos administrativos fora do
bundle publico.

**Alternatives considered**:
- Commitar `.env`: rejeitado por risco de exposicao e por conflitar com boas
  praticas de ambiente.
- Usar apenas variaveis locais: rejeitado porque a build remota precisa das
  variaveis para funcionar.

## Decision: Validacao deve combinar checks locais, deploy e smoke test

**Rationale**: Build local passando nao garante que a URL publicada funcione com
ambiente remoto, roteamento direto, autenticacao e dados Supabase. O quickstart
deve exigir validacao antes de compartilhar a URL com o cliente.

**Alternatives considered**:
- Confiar apenas no status READY do deploy: rejeitado porque status de deploy
  nao valida login, permissoes ou fluxos de CRM.
- Fazer testes completos de regressao antes do prototipo: rejeitado por custo
  maior que o necessario nesta etapa, mas smoke tests sao obrigatorios.

## References

- Vercel TanStack Start documentation: https://vercel.com/docs/frameworks/full-stack/tanstack-start
- Vercel supported Node.js versions: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
- Vercel environment variables: https://vercel.com/docs/environment-variables
- Vercel environments: https://vercel.com/docs/deployments/environments
