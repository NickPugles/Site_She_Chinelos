import postgres from "postgres";

for (const arquivo of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(arquivo);
  } catch {
    /* arquivo ausente: usa o que já estiver no ambiente */
  }
}

const [email, papel = "admin"] = process.argv.slice(2);
const PAPEIS = ["cliente", "gerente", "admin"];

if (!email || !email.includes("@") || !PAPEIS.includes(papel)) {
  console.error("Uso: npm run admin:promover -- <e-mail-cadastrado> [cliente|gerente|admin]");
  process.exit(1);
}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL não definida.");
  process.exit(1);
}

const sql = postgres(url, { max: 1 });
try {
  const [usuario] = await sql`
    select id, email, papel from usuarios where lower(email) = ${email.trim().toLowerCase()} limit 1
  `;
  if (!usuario) {
    console.error("Usuário não encontrado. Peça para a pessoa criar a conta em /conta/cadastrar antes.");
    process.exitCode = 1;
  } else {
    await sql.begin(async (tx) => {
      await tx`update usuarios set papel = ${papel}, atualizado_em = now() where id = ${usuario.id}`;
      await tx`
        insert into logs_admin (neon_user_id, acao, entidade, entidade_id, detalhes)
        values (${`cli:${process.env.USERNAME || "sistema"}`}, 'usuario.papel', 'usuarios', ${String(usuario.id)}, ${tx.json({ de: usuario.papel, para: papel })}::jsonb)
      `;
    });
    console.log(`Papel de ${usuario.email}: ${usuario.papel} -> ${papel}`);
  }
} finally {
  await sql.end();
}
