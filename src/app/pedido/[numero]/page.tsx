import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatarPreco } from "@/lib/catalogo";
import { NUMERO_PEDIDO } from "@/lib/checkout";
import { buscarResumoPedido } from "@/lib/pedidos";

export const metadata: Metadata = {
  title: "Detalhes do pedido",
  description: "Confira os itens do seu pedido confirmado na She Chinelos.",
};

export default async function Page(props: PageProps<"/pedido/[numero]">) {
  const { numero } = await props.params;

  if (!NUMERO_PEDIDO.test(numero)) notFound();

  const pedido = await buscarResumoPedido(numero);

  if (!pedido) notFound();

  const data = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(pedido.criadoEm);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="mb-1 text-3xl font-bold text-rosa-escuro">
        Pedido {pedido.numero}
      </h1>
      <p className="mb-6 text-neutral-500">Confirmado em {data}.</p>

      <section className="rounded-[14px] bg-white p-6 shadow-card">
        <h2 className="mb-3 font-bold">Itens</h2>

        <ul className="mb-4 space-y-1 text-sm">
          {pedido.itens.map((item) => (
            <li key={`${item.nome}-${item.tamanho ?? "unico"}`} className="flex justify-between gap-2">
              <span>
                {item.qtd}x {item.nome}{" "}
                <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs">
                  Tam. {item.tamanho ?? "Único"}
                </span>
              </span>
              <span className="font-semibold">
                {formatarPreco(item.preco * item.qtd)}
              </span>
            </li>
          ))}
        </ul>

        <hr className="mb-1 border-neutral-200" />

        <div className="mb-1 flex justify-between">
          <span className="text-neutral-500">Subtotal</span>
          <span>{formatarPreco(pedido.subtotal)}</span>
        </div>

        <div className="mb-1 flex justify-between">
          <span className="text-neutral-500">Frete</span>
          <span>{pedido.frete === 0 ? "Grátis 🎉" : formatarPreco(pedido.frete)}</span>
        </div>

        <hr className="my-2 border-neutral-200" />

        <div className="mb-4 flex items-center justify-between">
          <span className="text-lg font-bold">Total</span>
          <span className="text-2xl font-bold text-rosa">
            {formatarPreco(pedido.total)}
          </span>
        </div>

        <p className="text-sm text-neutral-500">
          Pagamento: <strong>{pedido.pagamento}</strong>
        </p>
      </section>

      <Link
        href="/#produtos"
        className="mt-6 inline-block transition-colors hover:text-rosa"
      >
        &larr; Voltar à loja
      </Link>
    </main>
  );
}
