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
- ✅ Checkout com validação de formulário e número de pedido
- 🗄️ Pedido confirmado gravado no PostgreSQL via `DATABASE_URL`
- 🔎 Página `/pedido/[numero]` lida do banco, com os valores recalculados no servidor
- 🧭 Navbar fixa com link ativo por seção e botão "voltar ao topo"

## Como executar

```bash
npm install
npm run dev
```

e acesse [http://localhost:3000](http://localhost:3000).

Outros scripts:

```bash
npm run build      # build de produção
npm run start      # serve o build de produção
npm run lint       # ESLint (flat config)
npm run typecheck  # tsc --noEmit
npm run db:migrate # aplica src/db/schema.sql no banco de DATABASE_URL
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
> volume já sobe com as tabelas `pedidos` e `pedido_itens`. Para um banco que já
> existe (ou um Postgres fora do compose), rode `npm run db:migrate`.

## Rotas

| Rota              | Descrição                                                       |
| ----------------- | --------------------------------------------------------------- |
| `/`               | Página inicial: carrossel, vitrine de produtos e "Sobre Nós"    |
| `/produto/[id]`   | Detalhe do produto (`/produto/p1` … `/produto/p8`)               |
| `/carrinho`       | Carrinho de compras com ajuste de quantidade e resumo do pedido |
| `/checkout`       | Finalização da compra com validação e número do pedido           |
| `/pedido/[numero]`| Resumo de um pedido confirmado, lido do PostgreSQL                |
| `/api/pedidos`    | `POST` grava o pedido no banco e devolve número + total           |
| `/api/pedidos/[numero]` | `GET` devolve o resumo, sem nome, endereço ou contato       |

## Estrutura do projeto

```
├── public/imagens/            # Fotos dos produtos servidas pelo next/image
├── scripts/migrar.mjs         # Aplica src/db/schema.sql (npm run db:migrate)
├── src/app/
│   ├── layout.tsx             # Metadata, providers, navbar, rodapé
│   ├── globals.css            # Tailwind v4 + tokens do tema (@theme)
│   ├── page.tsx               # /
│   ├── produto/[id]/page.tsx  # /produto/[id] (rota estática)
│   ├── carrinho/page.tsx      # /carrinho
│   ├── checkout/page.tsx      # /checkout
│   ├── pedido/[numero]/page.tsx # /pedido/[numero] (dinâmica, lê o banco)
│   ├── api/pedidos/route.ts   # POST cria pedido
│   ├── api/pedidos/[numero]/route.ts # GET lê o resumo
│   └── not-found.tsx
├── src/components/
│   ├── layout/                # Navbar, Footer, BotaoTopo
│   └── ui/                    # Componentes reutilizáveis (carrossel, cards,
│                              # tabela do carrinho, formulário, toast, ...)
├── src/db/schema.sql          # Tabelas pedidos e pedido_itens (idempotente)
└── src/lib/                   # catalogo.ts, carrinho.ts, carrinho-context.tsx,
                               # checkout.ts, db.ts, pedidos.ts, utils.ts
```

## Onde ficam os dados

- **Produtos e tamanhos**: `src/lib/catalogo.ts` (fonte única de verdade, usada pelo servidor e pelo cliente).
- **Carrinho**: `src/lib/carrinho.ts` (persistência em `localStorage`, chave `carrinhoItens`, regras de frete) e `src/lib/carrinho-context.tsx` (Context + `useSyncExternalStore`, seguro para SSR).
- **Validação do checkout**: `src/lib/checkout.ts`.
- **Pedidos**: PostgreSQL. O esquema está em `src/db/schema.sql`, o client em
  `src/lib/db.ts` (lê `DATABASE_URL`) e toda consulta em `src/lib/pedidos.ts`.
  Os nomes e preços gravados vêm do catálogo, não do navegador; valores monetários
  são `integer` em centavos.

## Tecnologias

- [Next.js 16](https://nextjs.org) (App Router, Turbopack)
- [React 19](https://react.dev)
- [TypeScript 5](https://www.typescriptlang.org)
- [Tailwind CSS v4](https://tailwindcss.com)
- [ESLint 9](https://eslint.org) com flat config (`eslint-config-next`)
- [PostgreSQL 17](https://www.postgresql.org) com [Postgres.js](https://github.com/porsager/postgres)
