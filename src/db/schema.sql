-- Camada de persistência da She Chinelos: usuários, catálogo, variantes,
-- favoritos, newsletter e pedidos confirmados.
--
-- Idempotente: pode ser aplicado mais de uma vez sem estragar dados
-- (docker-entrypoint-initdb.d no compose e `npm run db:migrate`).
--
-- Valores monetários ficam em centavos (integer). `numeric` volta como string
-- pelo driver e somar reais em float dá 94.69999⬦; inteiro evita os dois.

CREATE TABLE IF NOT EXISTS usuarios (
  id                bigserial   PRIMARY KEY,
  nome              text        NOT NULL,
  cpf               text        NOT NULL DEFAULT '',
  email             text        NOT NULL UNIQUE,
  telefone          text        NOT NULL,
  cep               text        NOT NULL,
  rua               text        NOT NULL,
  numero_endereco   text        NOT NULL,
  complemento       text        NOT NULL DEFAULT '',
  bairro            text        NOT NULL,
  cidade            text        NOT NULL,
  uf                text        NOT NULL CHECK (char_length(uf) = 2),
  criado_em         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS usuarios_criado_em_idx ON usuarios (criado_em DESC);

CREATE TABLE IF NOT EXISTS produtos (
  id                    text        PRIMARY KEY,
  usuario_id            bigint      REFERENCES usuarios (id) ON DELETE SET NULL,
  sku                   text        NOT NULL UNIQUE,
  slug                  text        NOT NULL UNIQUE,
  nome                  text        NOT NULL,
  preco_centavos        integer     NOT NULL CHECK (preco_centavos >= 0),
  preco_antigo_centavos integer     CHECK (preco_antigo_centavos >= 0),
  imagem                text        NOT NULL,
  galeria               text[]      NOT NULL DEFAULT '{}',
  tag                   text,
  categoria             text        NOT NULL DEFAULT 'Feminino' CHECK (categoria IN ('Feminino', 'Infantil')),
  colecao               text        NOT NULL DEFAULT 'Essenciais',
  avaliacao_decimas     integer     NOT NULL DEFAULT 48 CHECK (avaliacao_decimas BETWEEN 0 AND 50),
  total_avaliacoes      integer     NOT NULL DEFAULT 0 CHECK (total_avaliacoes >= 0),
  mais_vendido          boolean     NOT NULL DEFAULT false,
  lancamento            boolean     NOT NULL DEFAULT false,
  oferta                boolean     NOT NULL DEFAULT false,
  descricao_curta       text        NOT NULL,
  descricao_longa       text        NOT NULL,
  materiais             text        NOT NULL DEFAULT '',
  cores                 jsonb       NOT NULL DEFAULT '[]'::jsonb,
  criado_em             timestamptz NOT NULL DEFAULT now()
);

-- Em bancos criados antes das colunas de catálogo avançado, ADD COLUMN cobre a
-- atualização do volume existente sem apagar produtos nem associações.
ALTER TABLE produtos
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS galeria text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS categoria text NOT NULL DEFAULT 'Feminino',
  ADD COLUMN IF NOT EXISTS colecao text NOT NULL DEFAULT 'Essenciais',
  ADD COLUMN IF NOT EXISTS avaliacao_decimas integer NOT NULL DEFAULT 48,
  ADD COLUMN IF NOT EXISTS total_avaliacoes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mais_vendido boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS lancamento boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS oferta boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS materiais text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cores jsonb NOT NULL DEFAULT '[]'::jsonb;

UPDATE produtos SET sku = 'SC-' || upper(id) WHERE sku IS NULL;
ALTER TABLE produtos ALTER COLUMN sku SET NOT NULL;

-- Slug amigável para URLs de SEO (/produto/chinelo-feminino-floral).
UPDATE produtos SET slug = trim(both '-' from regexp_replace(translate(lower(nome), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '[^a-z0-9]+', '-', 'g'))
WHERE slug IS NULL;
ALTER TABLE produtos ALTER COLUMN slug SET NOT NULL;

-- Constraints em bancos onde `produtos` já existia antes destas colunas.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produtos_sku_key' AND conrelid = 'produtos'::regclass) THEN
    DROP INDEX IF EXISTS produtos_sku_key;
    ALTER TABLE produtos ADD CONSTRAINT produtos_sku_key UNIQUE (sku);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produtos_slug_key' AND conrelid = 'produtos'::regclass) THEN
    DROP INDEX IF EXISTS produtos_slug_key;
    ALTER TABLE produtos ADD CONSTRAINT produtos_slug_key UNIQUE (slug);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produtos_categoria_check' AND conrelid = 'produtos'::regclass) THEN
    ALTER TABLE produtos ADD CONSTRAINT produtos_categoria_check CHECK (categoria IN ('Feminino', 'Infantil'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produtos_avaliacao_decimas_check' AND conrelid = 'produtos'::regclass) THEN
    ALTER TABLE produtos ADD CONSTRAINT produtos_avaliacao_decimas_check CHECK (avaliacao_decimas BETWEEN 0 AND 50);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produtos_total_avaliacoes_check' AND conrelid = 'produtos'::regclass) THEN
    ALTER TABLE produtos ADD CONSTRAINT produtos_total_avaliacoes_check CHECK (total_avaliacoes >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produtos_galeria_elem_not_null_da72f7dd' AND conrelid = 'produtos'::regclass) THEN
    ALTER TABLE produtos ADD CONSTRAINT produtos_galeria_elem_not_null_da72f7dd CHECK (array_position(galeria, NULL) IS NULL);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS produtos_usuario_id_idx ON produtos (usuario_id);
CREATE INDEX IF NOT EXISTS produtos_categoria_idx ON produtos (categoria);

CREATE TABLE IF NOT EXISTS produto_variantes (
  id              bigserial PRIMARY KEY,
  produto_id      text      NOT NULL REFERENCES produtos (id) ON DELETE CASCADE,
  cor             text      NOT NULL,
  codigo_cor      text      NOT NULL,
  tamanho         smallint  NOT NULL,
  sku             text      NOT NULL UNIQUE,
  estoque         integer   NOT NULL DEFAULT 0 CHECK (estoque >= 0),
  preco_centavos  integer   CHECK (preco_centavos >= 0),
  UNIQUE (produto_id, cor, tamanho)
);

CREATE INDEX IF NOT EXISTS produto_variantes_produto_id_idx ON produto_variantes (produto_id);

CREATE TABLE IF NOT EXISTS favoritos (
  id            bigserial   PRIMARY KEY,
  neon_user_id  text        NOT NULL,
  produto_id    text        NOT NULL REFERENCES produtos (id) ON DELETE CASCADE,
  criado_em     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (neon_user_id, produto_id)
);

CREATE INDEX IF NOT EXISTS favoritos_neon_user_id_idx ON favoritos (neon_user_id);

CREATE TABLE IF NOT EXISTS newsletter_inscricoes (
  id          bigserial   PRIMARY KEY,
  email       text        NOT NULL UNIQUE,
  criado_em   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pedidos (
  id                bigserial   PRIMARY KEY,
  numero            text        NOT NULL UNIQUE,
  usuario_id        bigint      REFERENCES usuarios (id) ON DELETE SET NULL,
  nome              text        NOT NULL,
  cpf               text        NOT NULL DEFAULT '',
  email             text        NOT NULL,
  telefone          text        NOT NULL,
  cep               text        NOT NULL,
  rua               text        NOT NULL,
  numero_endereco   text        NOT NULL,
  complemento       text        NOT NULL DEFAULT '',
  bairro            text        NOT NULL,
  cidade            text        NOT NULL,
  uf                text        NOT NULL CHECK (char_length(uf) = 2),
  pagamento         text        NOT NULL,
  subtotal_centavos integer     NOT NULL CHECK (subtotal_centavos >= 0),
  frete_centavos    integer     NOT NULL CHECK (frete_centavos >= 0),
  total_centavos    integer     NOT NULL CHECK (total_centavos >= 0),
  criado_em         timestamptz NOT NULL DEFAULT now()
);

-- Em bancos criados antes da tabela de usuários, `CREATE TABLE IF NOT EXISTS`
-- não acrescenta a coluna; o ALTER cobre a atualização do volume existente.
ALTER TABLE pedidos
  ADD COLUMN IF NOT EXISTS usuario_id bigint REFERENCES usuarios (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS pedidos_criado_em_idx ON pedidos (criado_em DESC);
CREATE INDEX IF NOT EXISTS pedidos_usuario_id_idx ON pedidos (usuario_id);

CREATE TABLE IF NOT EXISTS pedido_itens (
  id              bigserial PRIMARY KEY,
  pedido_id       bigint    NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  produto_id      text      NOT NULL,
  nome            text      NOT NULL,
  cor             text      NOT NULL DEFAULT '',
  sku             text      NOT NULL DEFAULT '',
  tamanho         smallint,
  preco_centavos  integer   NOT NULL CHECK (preco_centavos >= 0),
  qtd             integer   NOT NULL CHECK (qtd > 0)
);

ALTER TABLE pedido_itens
  ADD COLUMN IF NOT EXISTS cor text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS sku text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS pedido_itens_pedido_id_idx ON pedido_itens (pedido_id);

-- Catálogo inicial (mesmos dados de src/db/catalogo-inicial.json). Roda tanto no
-- initdb do compose quanto no `npm run db:migrate`, sem sobrescrever usuario_id.
INSERT INTO produtos (
  id, sku, slug, nome, preco_centavos, preco_antigo_centavos,
  imagem, galeria, tag, categoria, colecao,
  avaliacao_decimas, total_avaliacoes, mais_vendido, lancamento, oferta,
  descricao_curta, descricao_longa, materiais, cores
) VALUES
  ('p1', 'SC-P1', 'chinelo-feminino-floral', 'Chinelo Feminino Floral', 3990, NULL,
   '/imagens/chinelo-1.jpg', ARRAY['/imagens/chinelo-1.jpg','/imagens/chinelo-2.jpg'],
   'Novo', 'Feminino', 'Primavera', 49, 128, true, true, false,
   'Vários tamanhos e cores',
   'Chinelo personalizado com estampa floral, feito sob medida para o seu estilo. Conforto e qualidade para o seu dia a dia.',
   'Palmilha em EVA acolchoado, tira em PVC macio com estampa floral de alta definição e solado antiderrapante.',
   '[{"nome":"Rosa Floral","hex":"#e87aa8"},{"nome":"Lavanda","hex":"#b39ddb"},{"nome":"Branco Perolado","hex":"#f4efe9"}]'::jsonb),
  ('p2', 'SC-P2', 'chinelo-personalizado-premium', 'Chinelo Personalizado Premium', 4990, NULL,
   '/imagens/chinelo-2.jpg', ARRAY['/imagens/chinelo-2.jpg','/imagens/chinelo-1.jpg'],
   'Mais vendido', 'Feminino', 'Personalizados', 50, 214, true, false, false,
   'Estampa personalizada',
   'Chinelo com estampa personalizada de alta definição. Escolha seu tamanho e leve conforto premium com o toque exclusivo She Chinelos.',
   'Base anatômica em EVA de alta densidade, tira personalizável com impressão UV e acabamento acetinado.',
   '[{"nome":"Bege Areia","hex":"#e8d5b7"},{"nome":"Rosé","hex":"#d98fae"},{"nome":"Preto Elegante","hex":"#3b3540"}]'::jsonb),
  ('p3', 'SC-P3', 'chinelo-casual-confort', 'Chinelo Casual Confort', 3490, 4490,
   '/imagens/chinelo-1.jpg', ARRAY['/imagens/chinelo-1.jpg','/imagens/chinelo-2.jpg'],
   'Promoção', 'Feminino', 'Essenciais', 47, 96, false, false, true,
   'Solado macio antiderrapante',
   'Ideal para o uso casual de todos os dias, com solado macio antiderrapante que garante segurança e bem-estar a cada passo.',
   'Palmilha massageadora em EVA, tira flexível e solado com textura antiderrapante.',
   '[{"nome":"Menta Suave","hex":"#b8e0cf"},{"nome":"Areia","hex":"#e6d9c3"}]'::jsonb),
  ('p4', 'SC-P4', 'chinelo-edicao-especial', 'Chinelo Edição Especial', 5490, NULL,
   '/imagens/chinelo-2.jpg', ARRAY['/imagens/chinelo-2.jpg','/imagens/chinelo-1.jpg'],
   NULL, 'Feminino', 'Autorais', 48, 63, false, true, false,
   'Design exclusivo She Chinelos',
   'Design exclusivo da coleção She Chinelos, produzido em material premium com acabamento reforçado. Uma edição para quem busca exclusividade.',
   'EVA premium de alta resistência, detalhes metálicos na tira e palmilha com revestimento suave ao toque.',
   '[{"nome":"Vinho","hex":"#9c4a6b"},{"nome":"Dourado Champagne","hex":"#d9b36c"}]'::jsonb),
  ('p5', 'SC-P5', 'chinelo-infantil-divertido', 'Chinelo Infantil Divertido', 2990, NULL,
   '/imagens/chinelo-2.jpg', ARRAY['/imagens/chinelo-2.jpg','/imagens/chinelo-1.jpg'],
   NULL, 'Infantil', 'Kids', 49, 87, false, true, false,
   'Tamanhos infantis',
   'Conforto e diversão para os pequenos! Estampas alegres, material leve e resistente, perfeito para brincar com segurança.',
   'EVA leve e flexível sem bordas cortantes, tira macia e solado com aderência para brincadeiras.',
   '[{"nome":"Azul Céu","hex":"#8ecae6"},{"nome":"Coral","hex":"#ff9b85"},{"nome":"Amarelo Sol","hex":"#ffd166"}]'::jsonb),
  ('p6', 'SC-P6', 'kit-casal-matching', 'Kit Casal Matching', 7990, NULL,
   '/imagens/chinelo-1.jpg', ARRAY['/imagens/chinelo-1.jpg','/imagens/chinelo-2.jpg'],
   'Novo', 'Feminino', 'Casal', 48, 74, true, true, false,
   '2 pares personalizados',
   'Dois pares com estampas combinando para você e seu amor. Personalização inclusa nos dois pares do kit.',
   'Dois pares em EVA acolchoado com estampas coordenadas e tiras reforçadas.',
   '[{"nome":"Rosa & Areia","hex":"#e87aa8"},{"nome":"Azul & Areia","hex":"#8ecae6"}]'::jsonb),
  ('p7', 'SC-P7', 'chinelo-praia-verao', 'Chinelo Praia Verão', 3290, NULL,
   '/imagens/chinelo-1.jpg', ARRAY['/imagens/chinelo-1.jpg','/imagens/chinelo-2.jpg'],
   NULL, 'Feminino', 'Verão', 46, 105, false, false, true,
   'Resistente à água',
   'Companheiro ideal para praia e piscina: material resistente à água, secagem rápida e solado que não marca areia.',
   'EVA impermeável de secagem rápida, palmilha com canais de drenagem e solado antiderrapante.',
   '[{"nome":"Turquesa","hex":"#62c2c0"},{"nome":"Coral","hex":"#ff9b85"}]'::jsonb),
  ('p8', 'SC-P8', 'chinelo-classico-basico', 'Chinelo Clássico Básico', 2290, 2790,
   '/imagens/chinelo-2.jpg', ARRAY['/imagens/chinelo-2.jpg','/imagens/chinelo-1.jpg'],
   'Promoção', 'Infantil', 'Essenciais', 47, 152, false, false, true,
   'O conforto de sempre',
   'O clássico que nunca sai de moda: modelo básico, leve e confortável, com aquele preço que cabe no bolso.',
   'EVA macio, tira simples reforçada e solado leve com boa aderência.',
   '[{"nome":"Branco","hex":"#f4f0eb"},{"nome":"Rosa Claro","hex":"#f7c6dc"}]'::jsonb)
-- Não sobrescreve alterações feitas no painel administrativo em migrações seguintes.
ON CONFLICT (id) DO NOTHING;

-- Variantes por cor e numeração. `ON CONFLICT DO NOTHING` preserva ajustes
-- manuais de estoque em execuções seguintes do initdb / db:migrate.
-- Algumas combinações nascem sem estoque para exercitar o bloqueio de compra.
INSERT INTO produto_variantes (produto_id, cor, codigo_cor, tamanho, sku, estoque)
SELECT
  p.id,
  cor->>'nome',
  cor->>'hex',
  t.tamanho,
  p.sku || '-' || lower(regexp_replace(translate(cor->>'nome', 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '[^a-z0-9]+', '', 'g')) || '-' || t.tamanho,
  CASE
    WHEN (p.id = 'p1' AND cor->>'nome' = 'Rosa Floral' AND t.tamanho = 41) THEN 0
    WHEN (p.id = 'p2' AND cor->>'nome' = 'Bege Areia' AND t.tamanho = 33) THEN 0
    WHEN (p.id = 'p5' AND cor->>'nome' = 'Azul Céu' AND t.tamanho = 38) THEN 0
    WHEN (p.id = 'p6' AND cor->>'nome' = 'Rosa & Areia' AND t.tamanho = 41) THEN 0
    ELSE greatest(0, 16 - (t.tamanho - 33) * 2 - (cor.ordinal::int - 1) * 3 - CASE WHEN p.oferta THEN 2 ELSE 0 END)
  END
FROM produtos p
CROSS JOIN LATERAL jsonb_array_elements(p.cores) WITH ORDINALITY AS cor(cor, ordinal)
CROSS JOIN generate_series(33, CASE WHEN p.categoria = 'Infantil' THEN 38 ELSE 41 END) AS t(tamanho)
ON CONFLICT (produto_id, cor, tamanho) DO NOTHING;
-- Adaptações seguras para bancos já existentes.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cpf text NOT NULL DEFAULT '';
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS cpf text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS pedidos_cpf_idx ON pedidos (cpf);

-- ============================================================================
-- Extensão do domínio: identidade Neon Auth, endereços, catálogo normalizado,
-- estoque por variante com histórico, carrinhos, pagamentos, entregas, cupons,
-- avaliações e auditoria administrativa. Idempotente e sem apagar dados.
-- ============================================================================

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS neon_user_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS papel text NOT NULL DEFAULT 'cliente' CHECK (papel IN ('cliente', 'admin', 'gerente')),
  ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS atualizado_em timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS usuarios_neon_user_id_idx ON usuarios (neon_user_id);
CREATE INDEX IF NOT EXISTS usuarios_papel_idx ON usuarios (papel);

CREATE TABLE IF NOT EXISTS clientes (
  usuario_id      bigint      PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
  nascimento      date,
  aceite_lgpd_em  timestamptz,
  observacoes     text        NOT NULL DEFAULT '',
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS enderecos (
  id              bigserial   PRIMARY KEY,
  usuario_id      bigint      NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  rotulo          text        NOT NULL DEFAULT 'Entrega',
  destinatario    text        NOT NULL DEFAULT '',
  cep             text        NOT NULL,
  rua             text        NOT NULL,
  numero          text        NOT NULL,
  complemento     text        NOT NULL DEFAULT '',
  bairro          text        NOT NULL,
  cidade          text        NOT NULL,
  uf              text        NOT NULL CHECK (char_length(uf) = 2),
  principal       boolean     NOT NULL DEFAULT false,
  criado_em       timestamptz NOT NULL DEFAULT now(),
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS enderecos_usuario_id_idx ON enderecos (usuario_id);

CREATE TABLE IF NOT EXISTS categorias (
  id          bigserial   PRIMARY KEY,
  nome        text        NOT NULL UNIQUE,
  slug        text        NOT NULL UNIQUE,
  descricao   text        NOT NULL DEFAULT ''
);

INSERT INTO categorias (nome, slug, descricao) VALUES
  ('Feminino', 'feminino', 'Chinelos femininos personalizados para todos os dias.'),
  ('Infantil', 'infantil', 'Modelos leves, coloridos e confortáveis para os pequenos.')
ON CONFLICT (nome) DO NOTHING;

ALTER TABLE produtos ADD COLUMN IF NOT EXISTS categoria_id bigint REFERENCES categorias (id) ON DELETE SET NULL;
UPDATE produtos p SET categoria_id = c.id FROM categorias c WHERE c.nome = p.categoria AND p.categoria_id IS NULL;

CREATE TABLE IF NOT EXISTS cores (
  nome    text  PRIMARY KEY,
  hex     text  NOT NULL,
  codigo  text  NOT NULL DEFAULT ''
);

INSERT INTO cores (nome, hex)
SELECT DISTINCT cor->>'nome', cor->>'hex'
FROM produtos, jsonb_array_elements(cores) AS cor
WHERE cor->>'nome' IS NOT NULL AND cor->>'hex' IS NOT NULL
ON CONFLICT (nome) DO UPDATE SET hex = excluded.hex;

CREATE TABLE IF NOT EXISTS numeracoes (
  tamanho smallint PRIMARY KEY,
  faixa   text     NOT NULL CHECK (faixa IN ('Feminino', 'Infantil', 'Ambos'))
);

INSERT INTO numeracoes (tamanho, faixa) VALUES
  (33, 'Ambos'), (34, 'Ambos'), (35, 'Ambos'), (36, 'Ambos'),
  (37, 'Ambos'), (38, 'Ambos'), (39, 'Feminino'), (40, 'Feminino'), (41, 'Feminino')
ON CONFLICT (tamanho) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produto_variantes_cor_fkey' AND conrelid = 'produto_variantes'::regclass) THEN
    ALTER TABLE produto_variantes ADD CONSTRAINT produto_variantes_cor_fkey FOREIGN KEY (cor) REFERENCES cores (nome) ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'produto_variantes_tamanho_fkey' AND conrelid = 'produto_variantes'::regclass) THEN
    ALTER TABLE produto_variantes ADD CONSTRAINT produto_variantes_tamanho_fkey FOREIGN KEY (tamanho) REFERENCES numeracoes (tamanho);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS imagens_produtos (
  id          bigserial   PRIMARY KEY,
  produto_id  text        NOT NULL REFERENCES produtos (id) ON DELETE CASCADE,
  url         text        NOT NULL,
  alt         text        NOT NULL DEFAULT '',
  ordem       integer     NOT NULL DEFAULT 0,
  criado_em   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (produto_id, url)
);

INSERT INTO imagens_produtos (produto_id, url, ordem)
SELECT p.id, img.imagem, img.ordem::int - 1
FROM produtos p
CROSS JOIN LATERAL unnest(galeria) WITH ORDINALITY AS img(imagem, ordem)
ON CONFLICT (produto_id, url) DO NOTHING;

-- `produto_variantes.estoque` continua sendo a fonte única da quantidade;
-- `estoque` guarda apenas o nível mínimo e reservas por variante.
CREATE TABLE IF NOT EXISTS estoque (
  variante_id     bigint      PRIMARY KEY REFERENCES produto_variantes (id) ON DELETE CASCADE,
  estoque_minimo  integer     NOT NULL DEFAULT 3 CHECK (estoque_minimo >= 0),
  reservado       integer     NOT NULL DEFAULT 0 CHECK (reservado >= 0),
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);

INSERT INTO estoque (variante_id) SELECT id FROM produto_variantes ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS movimentacoes_estoque (
  id                bigserial   PRIMARY KEY,
  variante_id       bigint      NOT NULL REFERENCES produto_variantes (id) ON DELETE CASCADE,
  tipo              text        NOT NULL CHECK (tipo IN ('entrada', 'saida', 'ajuste', 'venda', 'devolucao')),
  quantidade        integer     NOT NULL,
  estoque_anterior  integer     NOT NULL,
  estoque_posterior integer     NOT NULL CHECK (estoque_posterior >= 0),
  motivo            text        NOT NULL DEFAULT '',
  pedido_id         bigint      REFERENCES pedidos (id) ON DELETE SET NULL,
  responsavel       text        NOT NULL DEFAULT 'sistema',
  criado_em         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS movimentacoes_variante_idx ON movimentacoes_estoque (variante_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS movimentacoes_criado_idx ON movimentacoes_estoque (criado_em DESC);

CREATE TABLE IF NOT EXISTS carrinhos (
  id            bigserial   PRIMARY KEY,
  neon_user_id  text        NOT NULL UNIQUE,
  criado_em     timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS carrinho_itens (
  id              bigserial PRIMARY KEY,
  carrinho_id     bigint    NOT NULL REFERENCES carrinhos (id) ON DELETE CASCADE,
  produto_id      text      NOT NULL REFERENCES produtos (id) ON DELETE CASCADE,
  cor             text      NOT NULL,
  tamanho         smallint  NOT NULL,
  qtd             integer   NOT NULL CHECK (qtd > 0),
  preco_centavos  integer   NOT NULL CHECK (preco_centavos >= 0),
  UNIQUE (carrinho_id, produto_id, cor, tamanho)
);

CREATE TABLE IF NOT EXISTS cupons (
  id                    bigserial   PRIMARY KEY,
  codigo                text        NOT NULL UNIQUE,
  tipo                  text        NOT NULL CHECK (tipo IN ('percentual', 'valor_fixo', 'frete_gratis')),
  valor                 integer     NOT NULL CHECK (valor >= 0),
  valor_minimo_centavos integer     NOT NULL DEFAULT 0 CHECK (valor_minimo_centavos >= 0),
  validade              timestamptz,
  usos_maximos          integer,
  usos_atuais           integer     NOT NULL DEFAULT 0,
  ativo                 boolean     NOT NULL DEFAULT true,
  criado_em             timestamptz NOT NULL DEFAULT now()
);

-- Cupom de demonstração: sem dados reais de vendas ou pagamentos.
INSERT INTO cupons (codigo, tipo, valor, valor_minimo_centavos, ativo)
VALUES ('DEMO10', 'percentual', 10, 0, true)
ON CONFLICT (codigo) DO NOTHING;

ALTER TABLE produtos
  ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS atualizado_em timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS produtos_ativo_idx ON produtos (ativo);

ALTER TABLE pedidos
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Aguardando configuração do pagamento',
  ADD COLUMN IF NOT EXISTS cupom_id bigint REFERENCES cupons (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS desconto_centavos integer NOT NULL DEFAULT 0 CHECK (desconto_centavos >= 0),
  ADD COLUMN IF NOT EXISTS neon_user_id text,
  ADD COLUMN IF NOT EXISTS atualizado_em timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS pedidos_status_idx ON pedidos (status);
CREATE INDEX IF NOT EXISTS pedidos_neon_user_id_idx ON pedidos (neon_user_id);

CREATE TABLE IF NOT EXISTS pagamentos (
  id              bigserial   PRIMARY KEY,
  pedido_id       bigint      NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  forma           text        NOT NULL,
  status          text        NOT NULL DEFAULT 'pendente_gateway',
  gateway         text        NOT NULL DEFAULT 'nao_configurado',
  valor_centavos  integer     NOT NULL CHECK (valor_centavos >= 0),
  identificador   text        NOT NULL DEFAULT '',
  detalhes        jsonb       NOT NULL DEFAULT '{}'::jsonb,
  criado_em       timestamptz NOT NULL DEFAULT now(),
  atualizado_em   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pagamentos_pedido_id_idx ON pagamentos (pedido_id);

CREATE TABLE IF NOT EXISTS entregas (
  id                bigserial   PRIMARY KEY,
  pedido_id         bigint      NOT NULL UNIQUE REFERENCES pedidos (id) ON DELETE CASCADE,
  status            text        NOT NULL DEFAULT 'aguardando_pagamento',
  transportadora    text        NOT NULL DEFAULT 'pendente_de_configuracao',
  codigo_rastreio   text        NOT NULL DEFAULT '',
  previsao_entrega  date,
  historico         jsonb       NOT NULL DEFAULT '[]'::jsonb,
  atualizado_em     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS entregas_status_idx ON entregas (status);

CREATE TABLE IF NOT EXISTS avaliacoes (
  id            bigserial   PRIMARY KEY,
  produto_id    text        NOT NULL REFERENCES produtos (id) ON DELETE CASCADE,
  neon_user_id  text,
  autor         text        NOT NULL,
  nota          smallint    NOT NULL CHECK (nota BETWEEN 1 AND 5),
  titulo        text        NOT NULL DEFAULT '',
  comentario    text        NOT NULL,
  demonstracao  boolean     NOT NULL DEFAULT false,
  aprovado      boolean     NOT NULL DEFAULT true,
  criado_em     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS avaliacoes_produto_id_idx ON avaliacoes (produto_id);

INSERT INTO avaliacoes (produto_id, autor, nota, titulo, comentario, demonstracao)
SELECT v.*, true FROM (VALUES
  ('p1', 'Avaliação de demonstração · Mariana', 5, 'Conforto e delicadeza', 'Texto ilustrativo de demonstração. Avaliações reais aparecerão após compras verificadas.'),
  ('p2', 'Avaliação de demonstração · Camila', 5, 'Personalização linda', 'Texto ilustrativo de demonstração. Avaliações reais aparecerão após compras verificadas.'),
  ('p5', 'Avaliação de demonstração · Responsável', 4, 'Leve para os pequenos', 'Texto ilustrativo de demonstração. Avaliações reais aparecerão após compras verificadas.')
) AS v(produto_id, autor, nota, titulo, comentario)
WHERE NOT EXISTS (SELECT 1 FROM avaliacoes WHERE demonstracao = true);

CREATE TABLE IF NOT EXISTS logs_admin (
  id            bigserial   PRIMARY KEY,
  neon_user_id  text        NOT NULL,
  acao          text        NOT NULL,
  entidade      text        NOT NULL,
  entidade_id   text        NOT NULL DEFAULT '',
  detalhes      jsonb       NOT NULL DEFAULT '{}'::jsonb,
  ip            text        NOT NULL DEFAULT '',
  criado_em     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS logs_admin_criado_idx ON logs_admin (criado_em DESC);

-- Reparação idempotente de colunas jsonb gravadas como string JSON (codificação dupla).
UPDATE produtos
SET cores = (cores #>> '{}')::jsonb
WHERE jsonb_typeof(cores) = 'string';

UPDATE logs_admin
SET detalhes = (detalhes #>> '{}')::jsonb
WHERE jsonb_typeof(detalhes) = 'string';

UPDATE entregas
SET historico = (historico #>> '{}')::jsonb
WHERE jsonb_typeof(historico) = 'string';

UPDATE entregas
SET historico = (
  SELECT coalesce(jsonb_agg(
    CASE WHEN jsonb_typeof(elem) = 'string' THEN (elem #>> '{}')::jsonb ELSE elem END
  ), '[]'::jsonb)
  FROM jsonb_array_elements(
    CASE WHEN jsonb_typeof(historico) = 'array' THEN historico ELSE '[]'::jsonb END
  ) AS elem
);

