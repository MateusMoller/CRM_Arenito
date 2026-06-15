# Quickstart: Preparacao para Hospedagem na Vercel

## Prerequisites

- Branch `003-vercel-deploy-prep` checked out.
- Supabase remoto configurado e acessivel.
- Usuario ADMIN de demonstracao criado ou confirmado.
- Conta/projeto Vercel disponivel para receber o deploy.
- Variaveis obrigatorias conhecidas:
  - `SUPABASE_URL`
  - `SUPABASE_PUBLISHABLE_KEY`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` somente se o webhook WhatsApp/server-admin for
    validado no Preview.

## Local Verification

```powershell
npm run check:deploy
```

## Vercel Preparation

1. Confirmar que `.env` nao sera commitado.
2. Confirmar que as variaveis obrigatorias foram cadastradas no ambiente
   Preview.
3. Confirmar que nenhuma chave privada sera usada como variavel publicavel do
   cliente.
4. Confirmar que a conta Vercel esta autenticada e que o projeto esta linkado.
5. Gerar ou acionar o deploy de Preview.
6. Registrar a URL gerada para validacao.

## Pre-Share Validation

1. Abrir a URL publica de Preview em janela anonima.
2. Confirmar que visitante anonimo nao ve dados operacionais.
3. Fazer login com usuario ADMIN de demonstracao.
4. Abrir os modulos:
   - Painel.
   - Clientes.
   - Catalogo.
   - Pedidos/Kanban.
   - Estoque.
   - Chat WhatsApp.
5. Recarregar diretamente uma rota autenticada, como `/customers`.
6. Testar a mesma URL em viewport mobile.
7. Confirmar que nao ha tela branca, erro tecnico visivel ao cliente ou overflow
   horizontal nos modulos demonstrados.
8. Registrar limitacoes conhecidas antes de enviar a URL.

## Share Decision

Enviar a URL ao cliente somente se:

- O deploy esta pronto.
- Login funciona.
- Dados operacionais estao protegidos.
- Modulos principais carregam.
- Mobile esta utilizavel.
- Nao ha falha critica aberta.

## Recovery

- Se o deploy falhar, nao enviar a URL.
- Se uma variavel for corrigida, gerar novo deploy antes de validar de novo.
- Se o Preview atual quebrar depois de validado, gerar novo Preview ou voltar a
  uma URL previamente validada.
