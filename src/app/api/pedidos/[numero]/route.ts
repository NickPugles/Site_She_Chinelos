import { NUMERO_PEDIDO } from "@/lib/checkout";
import { buscarResumoPedido } from "@/lib/pedidos";

// Devolve só o que confirma a compra. Nome, e-mail, telefone e endereço ficam
// no banco: o número do pedido é publicável, esses dados não.
export async function GET(
  _request: Request,
  contexto: RouteContext<"/api/pedidos/[numero]">,
) {
  const { numero } = await contexto.params;

  if (!NUMERO_PEDIDO.test(numero)) {
    return Response.json({ erro: "Número de pedido inválido." }, { status: 400 });
  }

  try {
    const pedido = await buscarResumoPedido(numero);

    if (!pedido) {
      return Response.json({ erro: "Pedido não encontrado." }, { status: 404 });
    }

    return Response.json(pedido);
  } catch (erro) {
    console.error("[/api/pedidos/[numero]] falha ao ler o pedido:", erro);

    return Response.json(
      { erro: "Não foi possível consultar o pedido agora." },
      { status: 503 },
    );
  }
}
