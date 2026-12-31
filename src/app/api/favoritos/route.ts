import { obterSessao } from "@/lib/auth/sessao";
import { salvarFavoritos } from "@/lib/conta";

export async function GET() {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ autenticado: false, ids: [] });
  const { bancoDeDados } = await import("@/lib/db");
  const linhas = await bancoDeDados()<{ produto_id: string }[]>`
    select produto_id from favoritos where neon_user_id = ${sessao.neonUserId}
  `;
  return Response.json({ autenticado: true, ids: linhas.map((l) => l.produto_id) });
}

export async function POST(request: Request) {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Entre na sua conta para sincronizar favoritos." }, { status: 401 });

  const texto = await request.text();
  if (texto.length > 10_000) return Response.json({ erro: "Lista grande demais." }, { status: 413 });

  let ids: unknown;
  try {
    ids = (JSON.parse(texto) as { ids?: unknown }).ids;
  } catch {
    return Response.json({ erro: "Envie a lista em JSON." }, { status: 400 });
  }

  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
    return Response.json({ erro: "Lista de favoritos inválida." }, { status: 400 });
  }

  try {
    await salvarFavoritos(sessao, ids);
    return Response.json({ ok: true });
  } catch (erro) {
    console.error("[/api/favoritos] falha:", erro);
    return Response.json({ erro: "Não foi possível salvar os favoritos." }, { status: 500 });
  }
}
