# Baileys Gateway

Baileys nao e uma API hospedada. Ele e uma biblioteca Node/TypeScript que mantem uma conexao WebSocket com WhatsApp Web e um estado de autenticacao persistente. Por isso, o CRM na Vercel nao deve executar Baileys diretamente em uma function serverless.

Este gateway substitui a Evolution API por um servico HTTP proprio baseado em Baileys. Ele expoe os endpoints que o CRM ja espera:

- `GET /instance/connect/:instance`
- `GET /instance/connectionState/:instance`
- `DELETE /instance/logout/:instance`
- `POST /message/sendText/:instance`
- `POST /message/sendMedia/:instance`
- `POST /chat/findMessages/:instance`

## Desenvolvimento local

```powershell
cd services\baileys-gateway
Copy-Item .env.example .env
npm install
npm start
```

No `.env` do CRM:

```txt
BAILEYS_API_URL=http://localhost:8082
BAILEYS_API_KEY=<mesmo valor de BAILEYS_API_KEY do gateway>
BAILEYS_INSTANCE=arenitos-moller
```

## Docker

```powershell
.\scripts\setup-baileys-local.ps1
```

O compose publica o gateway em:

```txt
http://localhost:8082
```

## Producao

Para entregar ao cliente sem depender do seu PC, rode este gateway no computador/servidor do cliente ou em uma VPS. Depois exponha com Cloudflare Tunnel ou proxy HTTPS:

```txt
https://baileys.arenitomoller.com -> http://localhost:8082
```

Na Vercel, configure:

```txt
BAILEYS_API_URL=https://baileys.arenitomoller.com
BAILEYS_API_KEY=<chave do gateway>
BAILEYS_INSTANCE=arenitos-moller
WHATSAPP_WEBHOOK_SECRET=<segredo compartilhado>
```

## Observacoes

- O auth state fica no volume Docker `baileys_auth`.
- O historico recente fica no volume Docker `baileys_data`.
- Para producao critica, implemente auth state em banco/Redis. A documentacao do Baileys alerta que o helper multi-file e mais indicado para exemplo/prototipo do que para alto volume.
