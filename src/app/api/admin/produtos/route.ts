import { alternarStatusProduto, listarProdutosAdmin, salvarProdutoAdmin } from "@/lib/admin";
import { sessaoAdminApi } from "@/lib/auth/sessao";

const LIMITE = 40_000;

export async function GET() {
  if (!(await sessaoAdminApi())) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  return Response.json({ produtos: await listarProdutosAdmin() });
}

async function lerCorpo(request: Request): Promise<unknown | null> {
  const texto = await request.text();
  if (texto.length > LIMITE) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const sessao = await sessaoAdminApi();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  const corpo = await lerCorpo(request);
  if (!corpo) return Response.json({ erro: "JSON inválido ou grande demais." }, { status: 400 });
  const resultado = await salvarProdutoAdmin(sessao, corpo, false);
  if (!resultado.ok) return Response.json({ erro: "Revise os campos.", erros: resultado.erros }, { status: 422 });
  return Response.json({ ok: true, id: resultado.id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const sessao = await sessaoAdminApi();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  const corpo = await lerCorpo(request);
  if (!corpo || typeof corpo !== "object" || !("id" in corpo)) {
    return Response.json({ erro: "Informe o ID do produto." }, { status: 400 });
  }
  const c = corpo as Record<string, unknown>;
  if (typeof c.ativo === "boolean" && Object.keys(c).length <= 3) {
    const ok = await alternarStatusProduto(sessao, String(c.id), c.ativo);
    return Response.json({ ok }, { status: ok ? 200 : 404 });
  }
  const resultado = await salvarProdutoAdmin(sessao, corpo, true);
  if (!resultado.ok) return Response.json({ erro: "Revise os campos.", erros: resultado.erros }, { status: 422 });
  return Response.json({ ok: true, id: resultado.id });
}
