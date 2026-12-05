import postgres from "postgres";

// Node não lê o .env sozinho quando roda um script fora do Next.
try {
  process.loadEnvFile();
} catch {
  /* sem .env: usa as variáveis já exportadas no ambiente */
}

const url = process.env.DATABASE_URL;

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
  console.log("Esquema de pedidos aplicado.");
} catch (erro) {
  console.error("Falha ao aplicar o esquema:", erro.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
