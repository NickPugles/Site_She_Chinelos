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

  for (const pedido of [...pedidos].sort((a, b) => a.numero.localeCompare(b.numero))) {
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
