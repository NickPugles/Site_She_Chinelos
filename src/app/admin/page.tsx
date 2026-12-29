import Link from "next/link";
import { obterDashboard } from "@/lib/admin";
import { sessaoAdminPagina } from "@/lib/auth/sessao";
import { formatarPreco } from "@/lib/catalogo";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await sessaoAdminPagina())) return null;
  const d = await obterDashboard();

  const cartoes = [
    { rotulo: "Faturamento confirmado", valor: formatarPreco(d.faturamentoConfirmado), nota: "Somente pagamentos aprovados no gateway" },
    { rotulo: "Pedidos registrados", valor: String(d.pedidosTotal), nota: `${d.pedidosAguardando} aguardando configuração do pagamento` },
    { rotulo: "Pedidos confirmados", valor: String(d.pedidosConfirmados), nota: "Com status financeiro/operacional avançado" },
    { rotulo: "Produtos ativos", valor: String(d.produtosAtivos), nota: `${d.variantesSemEstoque} variante(s) sem estoque` },
    { rotulo: "Novos clientes (30 dias)", valor: String(d.novosClientes30d), nota: "Cadastros reais no período" },
  ];

  return (
    <div className="space-y-8">
      <section>
        <h2 className="font-display text-2xl font-bold text-rosa-escuro">Visão geral</h2>
        {!d.gatewayConfigurado && (
          <p className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900 ring-1 ring-amber-200">
            Gateway de pagamento não configurado: nenhum faturamento é simulado. Configure a integração real para aprovar pagamentos e atualizar o faturamento.
          </p>
        )}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cartoes.map((c) => (
            <div key={c.rotulo} className="rounded-2xl border border-rosa-borda/70 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold tracking-wide text-texto-suave uppercase">{c.rotulo}</p>
              <p className="mt-2 font-display text-3xl font-bold text-rosa-escuro">{c.valor}</p>
              <p className="mt-1 text-xs text-neutral-500">{c.nota}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-rosa-escuro">Produtos mais pedidos</h3>
            <Link href="/admin/pedidos" className="text-xs font-semibold text-rosa-escuro underline">Ver pedidos</Link>
          </div>
          {d.topProdutos.length === 0 ? (
            <p className="mt-4 text-sm text-texto-suave">Ainda não há itens em pedidos registrados.</p>
          ) : (
            <table className="mt-4 w-full text-left text-sm">
              <thead className="text-xs text-texto-suave uppercase">
                <tr><th className="py-2">Produto</th><th className="py-2 text-end">Unidades</th><th className="py-2 text-end">Receita</th></tr>
              </thead>
              <tbody>
                {d.topProdutos.map((p) => (
                  <tr key={p.produtoId} className="border-t border-rosa-borda/60">
                    <td className="py-2">{p.nome}</td>
                    <td className="py-2 text-end">{p.qtd}</td>
                    <td className="py-2 text-end font-semibold">{formatarPreco(p.receita)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-rosa-escuro">Alertas de estoque mínimo</h3>
            <Link href="/admin/estoque" className="text-xs font-semibold text-rosa-escuro underline">Gerenciar estoque</Link>
          </div>
          {d.alertasEstoque.length === 0 ? (
            <p className="mt-4 text-sm text-texto-suave">Nenhuma variante abaixo do nível mínimo.</p>
          ) : (
            <ul className="mt-4 max-h-72 space-y-2 overflow-auto text-sm">
              {d.alertasEstoque.slice(0, 10).map((a) => (
                <li key={a.varianteId} className="flex items-center justify-between gap-3 rounded-xl bg-rosa-claro/50 px-3 py-2">
                  <span>{a.produtoNome} · {a.cor} · tam. {a.tamanho}</span>
                  <span className="shrink-0 font-bold text-rosa-escuro">{a.estoque} / mín. {a.estoqueMinimo}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
