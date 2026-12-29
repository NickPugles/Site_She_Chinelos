import "dotenv/config";
import { db } from "./db";

const NUMEROS_SEED = [
  "SC000001",
  "SC000002",
  "SC000003",
  "SC000004",
  "SC000005",
] as const;

async function verificar(): Promise<void> {
  const pedidos = await db.orm.public.Pedido.where((p) =>
    p.numero.in([...NUMEROS_SEED]),
  ).all();

  if (pedidos.length !== NUMEROS_SEED.length) {
    throw new Error(
      `Esperados ${NUMEROS_SEED.length} pedidos do seed; encontrados ${pedidos.length}.`,
    );
  }

  const itens = await db.orm.public.PedidoItem.all();
  const usuarios = await db.orm.public.Usuario.all();
  const produtos = await db.orm.public.Produto.all();

  if (produtos.length === 0) {
    throw new Error("Nenhum produto encontrado no banco.");
  }

  const usuariosPorId = new Map(usuarios.map((u) => [u.id, u]));
  const produtosPorId = new Map(produtos.map((p) => [p.id, p]));

  for (const pedido of [...pedidos].sort((a, b) => a.numero.localeCompare(b.numero))) {
    if (pedido.usuarioId === null || !usuariosPorId.has(pedido.usuarioId)) {
      throw new Error(
        `${pedido.numero} não está associado a um comprador válido.`,
      );
    }

    const itensDoPedido = itens.filter((item) => item.pedidoId === pedido.id);

    if (itensDoPedido.length === 0) {
      throw new Error(`${pedido.numero} não tem itens gravados.`);
    }

    const somaItens = itensDoPedido.reduce(
      (soma, item) => soma + item.precoCentavos * item.qtd,
      0,
    );

    if (somaItens !== pedido.subtotalCentavos) {
      throw new Error(
        `${pedido.numero}: subtotal gravado (${pedido.subtotalCentavos}) != soma dos itens (${somaItens}).`,
      );
    }

    for (const item of itensDoPedido) {
      const produto = produtosPorId.get(item.produtoId);
      if (!produto || produto.usuarioId === null) {
        throw new Error(
          `${pedido.numero}: produto ${item.produtoId} não está associado a um comprador.`,
        );
      }
    }

    if (
      pedido.totalCentavos !== pedido.subtotalCentavos + pedido.freteCentavos
    ) {
      throw new Error(`${pedido.numero}: total gravado é inconsistente.`);
    }

    console.log(
      `${pedido.numero}: ${itensDoPedido.length} item(ns), total ${(pedido.totalCentavos / 100).toFixed(2)}.`,
    );
  }

  console.log("Verificação por query concluída: os pedidos do seed estão íntegros.");
}

verificar()
  .catch((erro: unknown) => {
    console.error(
      "Verificação falhou:",
      erro instanceof Error ? erro.message : String(erro),
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
