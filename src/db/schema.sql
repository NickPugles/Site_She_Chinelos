-- Camada de persistência da She Chinelos: pedidos confirmados no checkout.
--
-- Idempotente: pode ser aplicado mais de uma vez sem estragar dados
-- (docker-entrypoint-initdb.d no compose e `npm run db:migrate`).
--
-- Valores monetários ficam em centavos (integer). `numeric` volta como string
-- pelo driver e somar reais em float dá 94.69999…; inteiro evita os dois.

CREATE TABLE IF NOT EXISTS pedidos (
  id                bigserial   PRIMARY KEY,
  numero            text        NOT NULL UNIQUE,
  nome              text        NOT NULL,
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

CREATE INDEX IF NOT EXISTS pedidos_criado_em_idx ON pedidos (criado_em DESC);

CREATE TABLE IF NOT EXISTS pedido_itens (
  id              bigserial PRIMARY KEY,
  pedido_id       bigint    NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  produto_id      text      NOT NULL,
  nome            text      NOT NULL,
  tamanho         smallint,
  preco_centavos  integer   NOT NULL CHECK (preco_centavos >= 0),
  qtd             integer   NOT NULL CHECK (qtd > 0)
);

CREATE INDEX IF NOT EXISTS pedido_itens_pedido_id_idx ON pedido_itens (pedido_id);
