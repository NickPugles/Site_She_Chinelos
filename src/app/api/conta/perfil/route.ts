import { obterSessao } from "@/lib/auth/sessao";
import { atualizarPerfil } from "@/lib/conta";
import { bancoDeDados } from "@/lib/db";
import { sincronizarUsuarioDaSessao } from "@/lib/usuarios";

export async function POST(request: Request) {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Sessão não encontrada." }, { status: 401 });

  const texto = await request.text();
  if (texto.length > 4_000) return Response.json({ erro: "Requisição grande demais." }, { status: 413 });

  let corpo: { cpf?: unknown; aceiteLgpd?: unknown; nome?: unknown };
  try {
    corpo = JSON.parse(texto) as typeof corpo;
  } catch {
    return Response.json({ erro: "JSON inválido." }, { status: 400 });
  }

  const nome = typeof corpo.nome === "string" ? corpo.nome.trim() : "";
  const cpf = typeof corpo.cpf === "string" ? corpo.cpf.trim() : "";
  const usuarioId = await sincronizarUsuarioDaSessao(sessao);
  const sql = bancoDeDados();
  if (nome.length >= 2) {
    await sql`update usuarios set nome = ${nome.slice(0, 120)}, atualizado_em = now() where id = ${usuarioId}`;
  }
  if (cpf) {
    await sql`update usuarios set cpf = ${cpf}, atualizado_em = now() where id = ${usuarioId}`;
  }
  if (corpo.aceiteLgpd === true) {
    await sql`
      insert into clientes (usuario_id, aceite_lgpd_em) values (${usuarioId}, now())
      on conflict (usuario_id) do update set aceite_lgpd_em = coalesce(clientes.aceite_lgpd_em, now()), atualizado_em = now()
    `;
  }
  return Response.json({ ok: true });
}

export async function PATCH(request: Request) {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Entre na sua conta para atualizar seus dados." }, { status: 401 });

  const texto = await request.text();
  if (texto.length > 8_000) return Response.json({ erro: "Requisição grande demais." }, { status: 413 });

  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return Response.json({ erro: "Envie os dados em JSON." }, { status: 400 });
  }

  if (typeof dados !== "object" || dados === null) {
    return Response.json({ erro: "Dados inválidos." }, { status: 400 });
  }
  const campos = dados as Record<string, unknown>;
  const perfil: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(campos)) {
    if (typeof valor === "string") perfil[chave] = valor;
  }

  const resultado = await atualizarPerfil(sessao, perfil);
  if (!resultado.ok) {
    return Response.json({ erro: "Revise os campos informados.", erros: resultado.erros }, { status: 422 });
  }
  return Response.json({ ok: true });
}
