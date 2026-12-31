import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatarPreco } from "@/lib/catalogo";
import { NUMERO_PEDIDO } from "@/lib/checkout";
import { buscarResumoPedido } from "@/lib/pedidos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Resumo do pedido",
  robots: { index: false, follow: false },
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
      <nav className="mb-4 text-sm text-neutral-500">
        <Link href="/" className="hover:text-rosa">Início</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span>Pedido {pedido.numero}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-rosa-escuro">Pedido {pedido.numero}</h1>
          <p className="mt-1 text-neutral-500">Registrado em {data}.</p>
        </div>
        <span className="rounded-full bg-rosa-claro px-4 py-1.5 text-sm font-semibold text-rosa-escuro">{pedido.status}</span>
      </div>

      <section className="rounded-[18px] bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-bold text-rosa-escuro">Itens</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {pedido.itens.map((item, i) => (
            <li key={i} className="flex justify-between gap-3 border-b border-rosa-borda/60 pb-2">
              <span>
                {item.qtd}× {item.nome}
                <span className="mt-0.5 block text-xs text-texto-suave">
                  {item.cor || "Padrão"} · Tam. {item.tamanho ?? "Único"}
                </span>
              </span>
              <span className="shrink-0 font-semibold">{formatarPreco(item.preco * item.qtd)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-neutral-500">Subtotal</span><span>{formatarPreco(pedido.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-neutral-500">Frete</span><span>{pedido.frete === 0 ? "Grátis" : formatarPreco(pedido.frete)}</span></div>
        </div>

        <div className="my-3 border-t border-rosa-borda" />
        <div className="flex items-center justify-between">
          <span className="text-base font-bold">Total</span>
          <span className="text-2xl font-bold text-rosa-escuro">{formatarPreco(pedido.total)}</span>
        </div>

        <p className="mt-4 text-sm text-neutral-600">
          Forma escolhida: <strong>{pedido.pagamento}</strong>
        </p>
        <p className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900 ring-1 ring-amber-200">
          Nenhum pagamento foi processado ou aprovado automaticamente. A confirmação financeira depende da configuração do gateway real; o acompanhamento atualizado fica disponível na área do cliente.
        </p>
      </section>

      <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
        <Link href="/conta" className="text-rosa-escuro underline underline-offset-4">Acompanhar na minha conta</Link>
        <Link href="/produtos" className="text-rosa-escuro underline underline-offset-4">Continuar comprando</Link>
      </div>
    </main>
  );
}
