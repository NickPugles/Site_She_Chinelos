import { config } from "dotenv";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./contract.d.js";
import contractJson from "./contract.json" with { type: "json" };

config({ path: ".env.local" });
config({ path: ".env" });

export const contract = contractFromJson<Contract>(contractJson);

const url =
  process.env["DATABASE_URL_UNPOOLED"] || process.env["DATABASE_URL"];

if (!url) {
  throw new Error(
    "DATABASE_URL não configurada. Defina a URL do Postgres (veja .env.example) antes de rodar seed, verificação ou consultas Prisma.",
  );
}

export const db = postgres({
  contract,
  url,
});
