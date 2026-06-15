# Research: Catalogo de Produtos

## Decision: Evoluir `products` existente

**Rationale**: A tabela `products` ja e referenciada por `order_items` e contem
campos de estoque (`stock_qty`, `reserved_qty`) usados por triggers de reserva e
baixa. Evoluir essa tabela com `image_path`, `unit_measure_id` e `active` evita
duplicacao e prepara o vinculo futuro com pedidos, estoque e producao.

**Alternatives considered**:
- Criar `catalog_products`: rejeitado porque duplicaria produto e exigiria
  reconciliacao futura com `order_items`.
- Usar somente a tabela atual sem novos campos: rejeitado porque nao atende
  imagem, unidade controlada e inativacao.

## Decision: Unidades em tabela controlada

**Rationale**: A clarificacao definiu lista controlada com ADMIN podendo criar
novas unidades. Uma tabela `unit_measures` permite nomes/codigos consistentes
(`m2`, `m3`, `un`, `peca`) e evita divergencias em pedidos, estoque e producao.

**Alternatives considered**:
- Campo livre em `products`: rejeitado por alto risco de variacoes de escrita.
- Enum SQL fixo: rejeitado porque ADMIN precisa adicionar novas unidades sem
  migration.

## Decision: Upload direto em Supabase Storage

**Rationale**: A clarificacao definiu upload direto. Supabase Storage e a opcao
natural do stack atual para armazenar imagens. A documentacao atual recomenda
upload padrao para arquivos pequenos e TUS/resumable para arquivos acima de 6MB;
como imagens de catalogo devem ser pequenas, o plano usa upload padrao com
validacao de tamanho/tipo e limite de arquivo.

**Alternatives considered**:
- URL manual: rejeitado pela clarificacao e por risco de links quebrados.
- Imagem inline/base64 no banco: rejeitado por peso no Postgres e pior
  performance.

## Decision: Produtos inativos em vez de exclusao

**Rationale**: A clarificacao definiu inativacao. Isso preserva historico e evita
quebrar relacionamentos futuros com pedidos, estoque e producao.

**Alternatives considered**:
- Exclusao definitiva: rejeitada por risco de perda de historico.
- Exclusao apenas se nunca usado: rejeitada para manter regra simples e segura.

## Decision: ADMIN/Colaborador via perfil persistido

**Rationale**: A constituicao exige roles ADMIN e Colaborador e alerta que a UI
nao pode ser a unica barreira. O plano adiciona `profiles` com `role` persistido
e politicas RLS no banco. Isso evita confiar em `user_metadata`, que nao deve ser
usado para autorizacao porque pode ser controlado pelo usuario.

**Alternatives considered**:
- Role apenas no frontend: rejeitado porque nao protege acesso direto pela Data
  API.
- Role em user metadata: rejeitado por risco de seguranca.

## Decision: RLS em tabelas e Storage

**Rationale**: A documentacao atual do Supabase reforca que RLS oferece defesa em
profundidade e deve proteger tabelas expostas. O changelog tambem sinaliza
mudancas recentes sobre tabelas nao serem expostas automaticamente a Data API,
entao o plano inclui `GRANT` explicito para `authenticated` junto com RLS.
Storage precisa politicas para leitura autenticada e escrita ADMIN no bucket de
imagens.

**Alternatives considered**:
- Politicas amplas `USING (true)` como a migration atual: rejeitado para novos
  recursos administrativos porque nao atende ADMIN/Colaborador.
- Bucket publico irrestrito: rejeitado porque o catalogo e operacional interno.

## Sources

- [Supabase changelog](https://supabase.com/changelog)
- [Supabase Storage standard uploads](https://supabase.com/docs/guides/storage/uploads/standard-uploads)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
