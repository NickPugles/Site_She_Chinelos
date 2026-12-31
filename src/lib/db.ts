import postgres, { type Sql } from "postgres";

type GlobalComBanco = typeof globalThis & { sheChinelosBanco?: Sql };

const global = globalThis as GlobalComBanco;

export function bancoDeDados(): Sql {
  if (global.sheChinelosBanco) return global.sheChinelosBanco;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL não configurada. Rode `cp .env.example .env` e suba o banco com `docker compose up -d postgres`.",
    );
  }

  // `next dev` reavalia os módulos a cada hot reload: sem guardar a instância
  // em globalThis cada reload deixaria um pool órfão aberto no PostgreSQL.
  global.sheChinelosBanco = postgres(url, {
    max: 5,
    idle_timeout: 30,
    connect_timeout: 10,
  });

  return global.sheChinelosBanco;
}
