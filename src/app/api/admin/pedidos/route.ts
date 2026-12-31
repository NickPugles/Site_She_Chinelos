import { atualizarPedidoAdmin, listarPedidosAdmin } from "@/lib/admin";
import { sessaoAdminApi } from "@/lib/auth/sessao";
import { NUMERO_PEDIDO } from "@/lib/checkout";

export async function GET(request: Request) {
  if (!(await sessaoAdminApi())) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const pedidos = await listarPedidosAdmin({
    status: params.get("status") ?? undefined,
    busca: params.get("busca") ?? undefined,
  });
  return Response.json({ pedidos });
}

export async function PATCH(request: Request) {
  const sessao = await sessaoAdminApi();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  const texto = await request.text();
  if (texto.length > 8_000) return Response.json({ erro: "Requisição grande demais." }, { status: 413 });
  let corpo: { numero?: unknown };
  try {
    corpo = JSON.parse(texto);
  } catch {
    return Response.json({ erro: "JSON inválido." }, { status: 400 });
  }
  if (typeof corpo.numero !== "string" || !NUMERO_PEDIDO.test(corpo.numero)) {
    return Response.json({ erro: "Número de pedido inválido." }, { status: 400 });
  }
  const resultado = await atualizarPedidoAdmin(sessao, corpo.numero, corpo);
  return Response.json(resultado, { status: resultado.ok ? 200 : 422 });
}
