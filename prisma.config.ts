import { config } from "dotenv";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";

// .env.local (puxado pelo Neon) tem prioridade sobre .env, igual ao Next.js.
config({ path: ".env.local" });
config({ path: ".env" });

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./src/prisma/contract.prisma",
    migrations: {
      dir: "./migrations",
    },
    db: {
      // Migrações e comandos de CLI usam a conexão direta (sem pooler) no Neon.
      connection: (process.env["DATABASE_URL_UNPOOLED"] ||
        process.env["DATABASE_URL"])!,
    },
  }),
  skills: {
    check: false,
  },
});
