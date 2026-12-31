import {
  atualizarEstoqueMinimo,
  listarAlertasEstoque,
  listarMovimentacoes,
  listarVariantesAdmin,
  registrarMovimentacao,
} from "@/lib/admin";
import { sessaoAdminApi } from "@/lib/auth/sessao";

export async function GET(request: Request) {
  if (!(await sessaoAdminApi())) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  const filtro = new URL(request.url).searchParams.get("busca") ?? "";
  const [variantes, movimentacoes, alertas] = await Promise.all([
    listarVariantesAdmin(filtro),
    listarMovimentacoes(),
    listarAlertasEstoque(),
  ]);
  return Response.json({ variantes, movimentacoes, alertas });
}

export async function POST(request: Request) {
  const sessao = await sessaoAdminApi();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  const texto = await request.text();
  if (texto.length > 4_000) return Response.json({ erro: "Requisição grande demais." }, { status: 413 });
  let corpo: unknown;
  try {
    corpo = JSON.parse(texto);
  } catch {
    return Response.json({ erro: "JSON inválido." }, { status: 400 });
  }
  const resultado = await registrarMovimentacao(sessao, corpo);
  return Response.json(resultado, { status: resultado.ok ? 201 : 422 });
}

export async function PATCH(request: Request) {
  const sessao = await sessaoAdminApi();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  let corpo: { varianteId?: unknown; minimo?: unknown };
  try {
    corpo = JSON.parse(await request.text());
  } catch {
    return Response.json({ erro: "JSON inválido." }, { status: 400 });
  }
  const ok = await atualizarEstoqueMinimo(sessao, Number(corpo.varianteId), Number(corpo.minimo));
  return Response.json({ ok }, { status: ok ? 200 : 422 });
}
