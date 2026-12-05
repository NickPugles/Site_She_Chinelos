import { criarPedido } from "@/lib/pedidos";

// Um carrinho cheio de itens válidos cabe fácil em 2 KB; o teto só corta
// requisições infladas mandadas direto no endpoint.
const LIMITE_DO_CORPO = 20_000;

export async function POST(request: Request) {
  const texto = await request.text();

  if (texto.length > LIMITE_DO_CORPO) {
    return Response.json({ erro: "Pedido grande demais." }, { status: 413 });
  }

  let payload: unknown;

  try {
    payload = JSON.parse(texto);
  } catch {
    return Response.json({ erro: "Envie o pedido como JSON." }, { status: 400 });
  }

  try {
    const resultado = await criarPedido(payload);

    if (!resultado.ok) {
      return Response.json({ erros: resultado.erros }, { status: 422 });
    }

    return Response.json(
      { numero: resultado.numero, total: resultado.total },
      { status: 201 },
    );
  } catch (erro) {
    console.error("[/api/pedidos] falha ao gravar o pedido:", erro);

    return Response.json(
      {
        erro:
          "Não foi possível registrar o pedido agora. Tente novamente em instantes.",
      },
      { status: 503 },
    );
  }
}
