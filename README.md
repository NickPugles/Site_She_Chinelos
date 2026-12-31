# She Chinelos 👡

Loja virtual de chinelos personalizados, agora construída com **Next.js 16**, **TypeScript**, **App Router** e **Tailwind CSS v4**.

A **She Chinelos** é uma loja fictícia de chinelos personalizados "de acordo com cada gosto". O site apresenta uma vitrine completa de e-commerce: carrossel de imagens na página inicial, catálogo de produtos, página de detalhe com seleção de tamanho (33 ao 41), carrinho de compras funcional e finalização de pedido.

## Funcionalidades

- 🎠 Carrossel automático de imagens (fade, setas e indicadores)
- 🛍️ Vitrine com 8 produtos, selos de "Novo" e "Promoção"
- 📏 Seleção de tamanho (33 a 41) em cada produto
- 🛒 Carrinho funcional: adicionar, alterar quantidade, remover itens
- 💾 Carrinho salvo no `localStorage` (persiste entre visitas)
- 🚚 Barra de progresso para frete grátis (acima de R$ 99,00)
- ✅ Checkout com validação de formulário, preenchimento de endereço via ViaCEP e número de pedido
- 🔒 Pedido gravado no PostgreSQL com estoque baixado por variante; pagamento e entrega ficam pendentes até configurar gateway e transportadora (não há aprovação simulada)
- 🗄️ Usuários, catálogo e pedidos confirmados gravados no PostgreSQL via `DATABASE_URL` (cada produto e cada pedido associados ao comprador)
- 🔎 Página `/pedido/[numero]` lida do banco, com os valores recalculados no servidor
- 🧭 Navbar fixa com link ativo por seção e botão "voltar ao topo"

## Como executar

```bash
npm install
npm run dev
```

e acesse [http://localhost:3000](http://localhost:3000). Os scripts `dev` e `start` escutam em `0.0.0.0:3000`, permitindo acesso pela rede local (por exemplo `http://192.168.0.155:3000`). Se o firewall do Windows bloquear o acesso de outros dispositivos, libere a porta TCP 3000 para o Node.js ou mude a rede Wi-Fi de “Pública” para “Privada” (essa alteração exige privilégios de administrador do sistema).

Ao abrir `/admin` diretamente pela URL, o painel exibe o **login do administrador** (independente do login de cliente). Após autenticar com uma conta de papel `admin`/`gerente`, a página de pedidos oferece filtro por status (`Todos os pedidos`, `Pedidos a fazer`, `Pedidos em andamento`, `Pedidos concluídos`), pesquisa por nome do cliente, visualização completa do pedido e alteração de status diretamente na tabela.

Outros scripts:

```bash
npm run build      # build de produção
npm run start      # serve o build de produção
npm run lint       # ESLint (flat config)
npm run typecheck  # tsc --noEmit
npm run db:migrate # aplica src/db/schema.sql no banco de DATABASE_URL
npm run admin:promover -- seu@email.com admin # promove um usuário cadastrado no painel

# Prisma ORM 8 (camada de contrato, migrações e dados de exemplo)
npm run prisma:emit        # contract emit -> contract.json + contract.d.ts
npm run prisma:format      # formata src/prisma/contract.prisma
npm run migration:plan     # planeja uma migration em migrations/app
npm run db:migrate:prisma  # aplica as migrations do Prisma
npm run db:sign            # registra o contrato num banco já existente
npm run db:verify          # confere assinatura e schema do banco
npm run db:schema          # mostra o schema lido do banco
npm run seed               # cria 5 pedidos fictícios (idempotente)
npm run verificar:prisma   # consulta os pedidos do seed e valida os totais
```

## Docker

```bash
cp .env.example .env        # opcional: os defaults já funcionam
docker compose up --build   # sobe app (localhost:3000) + PostgreSQL (localhost:5432)
```

O `Dockerfile` é multi-stage (`deps` → `build` → `runtime`), usa `output: "standalone"`
do Next.js e roda como usuário não-root. O PostgreSQL persiste os dados no volume
nomeado `dados-postgres`. As variáveis de ambiente estão documentadas no
[.env.example](.env.example).

> Numa instalação nova o esquema é criado sozinho: o `docker-compose.yml` monta
> `src/db/schema.sql` em `/docker-entrypoint-initdb.d`, então o primeiro boot do
> volume já sobe com as tabelas `usuarios`, `produtos`, `pedidos` e `pedido_itens`.
> Para popular os 8 produtos iniciais ou atualizar um volume/banco que já existe,
> rode `npm run db:migrate` (idempotente).

## Prisma ORM 8

O projeto também mantém um contrato Prisma 8 para as **mesmas tabelas**
(`usuarios`, `produtos`, `pedidos` e `pedido_itens`). A aplicação continua
usando `src/lib/db.ts` (Postgres.js) em produção; o Prisma entra como camada de
contrato, migração versionada, seed e verificação.

```bash
# Depois de editar src/prisma/contract.prisma:
npm run prisma:format
npm run prisma:emit
npm run migration:plan -- --name descricao_da_mudanca
npm run db:migrate:prisma
npm run db:verify

# Dados de exemplo e checagem por query (DATABASE_URL apontando para o banco):
npm run seed
npm run verificar:prisma
```

Na primeira vez, `migration plan` parte de um banco vazio e escreve a migration
inicial em `migrations/app/`. Num banco que já tem as tabelas criadas pelo
`src/db/schema.sql`, use `npm run db:sign` (uma vez) para registrar o contrato
atual em vez de aplicar a migration inicial; depois disso `db verify` passa a
valer para esse banco.

O Prisma 8 não tem `prisma migrate dev`, `prisma db seed`, `prisma studio` nem
`@prisma/client`: os equivalentes aqui são `migration plan` + `db migrate`,
`npm run seed` e o cliente gerado em `src/prisma/db.ts` a partir de
`contract.json`/`contract.d.ts` (ambos versionados).

Durante `prisma:emit`, avisos `PN_EXACT_NAME_BODY_COMPARISON` são esperados: as
constraints `map:` e os `@@check` foram copiados do esquema SQL existente, e o
Prisma compara o texto dessas expressões byte a byte.

A CI (`.github/workflows/docker.yml`) também cobre essa camada: depois de
confirmar que os dados sobrevivem a recriar os containers, ela emite o contrato,
confere que `contract.json`/`contract.d.ts` estão atualizados, assina e verifica
o banco do compose, roda o seed duas vezes (para provar idempotência) e executa a
verificação por query.

As URLs de conexão ficam em `.env` (veja `.env.example`); o mesmo `DATABASE_URL`
serve para a aplicação, a CLI e o seed. Ao rodar os comandos fora do compose,
use `localhost` em vez do nome do serviço `postgres`.

## Neon (Postgres + Neon Auth)

O projeto está ligado a um projeto Neon via `neon.ts`, `.neon` e variáveis em
`.env.local` (puxadas por `neon deploy`; nunca commite esse arquivo):

- **Postgres (Lakebase)**: o tráfego da aplicação usa `DATABASE_URL` (pooled) em
  `src/lib/db.ts`; migrações, seed e CLI usam `DATABASE_URL_UNPOOLED` (direct),
  que é a recomendação do Neon para DDL e conexões de longa duração. Scripts fora
  do Next carregam `.env.local` antes de `.env`, na mesma ordem de prioridade do
  Next.js.
- **Neon Auth**: `src/lib/auth/server.ts` cria o cliente de servidor com
  `NEON_AUTH_BASE_URL` e `NEON_AUTH_COOKIE_SECRET`, e
  `src/app/api/auth/[...path]/route.ts` expõe o proxy same-origin
  (`/api/auth/get-session`, `/api/auth/sign-up/email`, `/api/auth/sign-in/email`,
  `/api/auth/sign-out`). Gere o segredo com `openssl rand -base64 32` (32+ chars).

Para aplicar o esquema e popular o banco do Neon:
`npm run db:migrate && npm run seed && npm run verificar:prisma`.

## Rotas

| Rota              | Descrição                                                       |
| ----------------- | --------------------------------------------------------------- |
| `/`               | Página inicial: carrossel, vitrine de produtos e "Sobre Nós"    |
| `/produto/[slug]` | Detalhe do produto por slug SEO (`/produto/chinelo-feminino-floral`); IDs antigos (`/produto/p1`) redirecionam permanentemente |
| `/api/cep`        | `GET ?cep=00000000` consulta ViaCEP para preencher o endereço    |
| `/carrinho`       | Carrinho de compras com ajuste de quantidade e resumo do pedido |
| `/checkout`       | Finalização da compra com validação e número do pedido           |
| `/pedido/[numero]`| Resumo de um pedido confirmado, lido do PostgreSQL                |
| `/api/pedidos`    | `POST` grava o pedido no banco e devolve número + total           |
| `/api/pedidos/[numero]` | `GET` devolve o resumo, sem nome, endereço ou contato       |
| `/api/auth/[...path]` | Proxy do Neon Auth (`get-session`, `sign-up/email`, `sign-in/email`, `sign-out`) |

## Estrutura do projeto

```
├── migrations/app/            # Migrations versionadas pelo Prisma 8
├── prisma.config.ts           # Contrato, banco e diretório de migrations do Prisma
├── public/imagens/            # Fotos dos produtos servidas pelo next/image
├── scripts/migrar.mjs         # Aplica src/db/schema.sql (npm run db:migrate)
├── src/app/
│   ├── layout.tsx             # Metadata, providers, navbar, rodapé
│   ├── globals.css            # Tailwind v4 + tokens do tema (@theme)
│   ├── page.tsx               # /
│   ├── produto/[id]/page.tsx  # /produto/[id] (lê o catálogo do banco)
│   ├── carrinho/page.tsx      # /carrinho
│   ├── checkout/page.tsx      # /checkout
│   ├── pedido/[numero]/page.tsx # /pedido/[numero] (dinâmica, lê o banco)
│   ├── api/pedidos/route.ts   # POST cria pedido
│   ├── api/pedidos/[numero]/route.ts # GET lê o resumo
│   ├── api/auth/[...path]/route.ts # Proxy do Neon Auth
│   └── not-found.tsx
├── src/components/
│   ├── layout/                # Navbar, Footer, BotaoTopo
│   └── ui/                    # Componentes reutilizáveis (carrossel, cards,
│                              # tabela do carrinho, formulário, toast, ...)
├── src/lib/auth/server.ts     # Cliente de servidor do Neon Auth
├── src/db/schema.sql          # Tabelas usuarios, produtos, pedidos e pedido_itens (idempotente)
├── src/db/catalogo-inicial.json # Semente dos 8 produtos (centavos)
├── src/prisma/                # contract.prisma, contract.json, contract.d.ts,
│                              # db.ts, seed.ts, verificar.ts
└── src/lib/                   # catalogo.ts, carrinho.ts, carrinho-context.tsx,
                               # checkout.ts, db.ts, pedidos.ts, produtos.ts,
                               # usuarios.ts, utils.ts
```

## Onde ficam os dados

- **Produtos e tamanhos**: tabela `produtos` no PostgreSQL, lida por
  `src/lib/produtos.ts`; a semente dos 8 produtos fica em
  `src/db/catalogo-inicial.json` e é aplicada por `npm run db:migrate`.
  `src/lib/catalogo.ts` mantém os tipos, `TAMANHOS` e `formatarPreco`.
- **Usuários**: tabela `usuarios` (dados do comprador, e-mail único). O checkout
  cria ou atualiza o usuário por e-mail e liga `pedidos.usuario_id` ao comprador;
  `produtos.usuario_id` associa cada produto ao comprador que o adquiriu primeiro
  (`ON DELETE SET NULL`).
- **Carrinho**: `src/lib/carrinho.ts` (persistência em `localStorage`, chave `carrinhoItens`, regras de frete) e `src/lib/carrinho-context.tsx` (Context + `useSyncExternalStore`, seguro para SSR).
- **Validação do checkout**: `src/lib/checkout.ts`.
- **Pedidos**: PostgreSQL. O esquema está em `src/db/schema.sql`, o client em
  `src/lib/db.ts` (lê `DATABASE_URL`) e toda consulta em `src/lib/pedidos.ts`.
  Os nomes e preços gravados vêm de `produtos`, não do navegador; valores monetários
  são `integer` em centavos. O mesmo modelo está descrito em
  `src/prisma/contract.prisma` para as ferramentas do Prisma 8; o seed também
  usa a semente de produtos e cria os compradores.

## Tecnologias

- [Next.js 16](https://nextjs.org) (App Router, Turbopack)
- [React 19](https://react.dev)
- [TypeScript 5](https://www.typescriptlang.org)
- [Tailwind CSS v4](https://tailwindcss.com)
- [ESLint 9](https://eslint.org) com flat config (`eslint-config-next`)
- [PostgreSQL 17](https://www.postgresql.org) com [Postgres.js](https://github.com/porsager/postgres)
- [Prisma ORM 8](https://www.prisma.io) (contrato, migrations, seed e verificação)

## Integrações externas pendentes

Nenhuma é simulada: até serem configuradas, o checkout registra o pedido com `pagamentos.status = pendente_gateway` e `entregas.status = aguardando_pagamento`.

- **Gateway de pagamento (PIX/cartão)**: definir `PAGAMENTO_GATEWAY` + `PAGAMENTO_API_KEY` e conectar o retorno/webhook para confirmar pagamentos.
- **Transportadora / cálculo de frete e rastreio**: hoje há uma tabela fixa (R$ 14,90 ou grátis acima de R$ 99,00); definir `FRETE_API_URL` + `FRETE_API_KEY` para cotação real por CEP.
- **Fotos dedicadas e storage de imagens**: as 8 galerias usam as duas fotos locais disponíveis em `public/imagens/`; substitua por fotos próprias ou por URL HTTPS de um bucket.
- **Analytics**: `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_META_PIXEL_ID` e `NEXT_PUBLIC_SITE_URL` (domínio de produção).
