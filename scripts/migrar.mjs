import postgres from "postgres";

// Node não lê .env/.env.local sozinho quando roda um script fora do Next.
// A ordem espelha o Next.js: .env.local (Neon) tem prioridade sobre .env.
for (const arquivo of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(arquivo);
  } catch {
    /* arquivo ausente: usa o que já estiver no ambiente */
  }
}

// DDL e seed de longa duração usam a conexão direta (sem pooler) no Neon;
// o tráfego da aplicação continua usando DATABASE_URL (pooled) em src/lib/db.ts.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!url) {
  console.error(
    "DATABASE_URL não definida. Copie .env.example para .env (ou use o docker-compose).",
  );
  process.exit(1);
}

const esquema = new URL("../src/db/schema.sql", import.meta.url);
const sql = postgres(url, { max: 1 });

try {
  await sql.file(esquema);
  console.log("Esquema de usuários, produtos e pedidos aplicado.");
} catch (erro) {
  console.error("Falha ao aplicar o esquema:", erro.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
