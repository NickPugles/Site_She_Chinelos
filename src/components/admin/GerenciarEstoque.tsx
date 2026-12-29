"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AlertaEstoque, Movimentacao, VarianteAdmin } from "@/lib/admin";
import { cn } from "@/lib/utils";

type Props = {
  variantes: VarianteAdmin[];
  movimentacoes: Movimentacao[];
  alertas: AlertaEstoque[];
};

export function GerenciarEstoque({ variantes: iniciais, movimentacoes: historicoInicial, alertas: alertasIniciais }: Props) {
  const router = useRouter();
  const [variantes, setVariantes] = useState(iniciais);
  const [movimentacoes, setMovimentacoes] = useState(historicoInicial);
  const [alertas, setAlertas] = useState(alertasIniciais);
  const [busca, setBusca] = useState("");
  const [varianteId, setVarianteId] = useState<number>(iniciais[0]?.id ?? 0);
  const [tipo, setTipo] = useState<"entrada" | "saida" | "ajuste">("entrada");
  const [quantidade, setQuantidade] = useState("1");
  const [motivo, setMotivo] = useState("");
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function recarregar(termo = busca) {
    const resp = await fetch(`/api/admin/estoque?busca=${encodeURIComponent(termo)}`);
    if (!resp.ok) return;
    const dados = (await resp.json()) as { variantes: VarianteAdmin[]; movimentacoes: Movimentacao[]; alertas: AlertaEstoque[] };
    setVariantes(dados.variantes);
    setMovimentacoes(dados.movimentacoes);
    setAlertas(dados.alertas);
    if (!dados.variantes.some((v) => v.id === varianteId)) setVarianteId(dados.variantes[0]?.id ?? 0);
    router.refresh();
  }

  async function movimentar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setMensagem(null);
    const resp = await fetch("/api/admin/estoque", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ varianteId, tipo, quantidade: Number(quantidade), motivo }),
    });
    const dados = (await resp.json()) as { ok?: boolean; erro?: string };
    setEnviando(false);
    if (!resp.ok || !dados.ok) {
      setMensagem({ tipo: "erro", texto: dados.erro ?? "Erro ao registrar movimentação." });
      return;
    }
    setMensagem({ tipo: "ok", texto: "Movimentação registrada e estoque atualizado." });
    setMotivo("");
    await recarregar();
  }

  async function salvarMinimo(v: VarianteAdmin) {
    const valor = window.prompt(`Estoque mínimo para ${v.produtoNome} (${v.cor}, ${v.tamanho}):`, String(v.estoqueMinimo));
    if (valor === null) return;
    const minimo = Number(valor);
    const resp = await fetch("/api/admin/estoque", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ varianteId: v.id, minimo }),
    });
    if (resp.ok) await recarregar();
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-bold text-rosa-escuro">Registrar movimentação de estoque</h2>
        <p className="mt-1 text-xs text-texto-suave">Toda entrada, saída ou ajuste fica registrado no histórico com responsável e data.</p>
        {mensagem && (
          <p role="status" className={cn("mt-4 rounded-xl px-4 py-3 text-sm", mensagem.tipo === "erro" ? "bg-red-50 text-red-700" : "bg-rosa-claro text-rosa-escuro")}>
            {mensagem.texto}
          </p>
        )}
        <form onSubmit={movimentar} className="mt-5 grid gap-4 sm:grid-cols-12">
          <label className="sm:col-span-12">
            <span className="mb-1 block text-xs font-semibold">Variante</span>
            <select value={varianteId} onChange={(e) => setVarianteId(Number(e.target.value))}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm">
              {variantes.map((v) => (
                <option key={v.id} value={v.id}>{v.produtoNome} · {v.cor} · tam. {v.tamanho} · estoque {v.estoque} · {v.sku}</option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">Tipo</span>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm">
              <option value="entrada">Entrada</option>
              <option value="saida">Saída</option>
              <option value="ajuste">Ajuste (define o total)</option>
            </select>
          </label>
          <label className="sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">Quantidade</span>
            <input type="number" min={0} max={10000} required value={quantidade} onChange={(e) => setQuantidade(e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="sm:col-span-4">
            <span className="mb-1 block text-xs font-semibold">Motivo</span>
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: reposição de fornecedor"
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <div className="flex items-end sm:col-span-2">
            <button type="submit" disabled={enviando || variantes.length === 0}
              className="w-full rounded-full bg-rosa-escuro px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-50">
              {enviando ? "Salvando" : "Registrar"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-rosa-escuro">Alertas de estoque mínimo ({alertas.length})</h2>
        </div>
        {alertas.length === 0 ? (
          <p className="mt-3 text-sm text-texto-suave">Todas as variantes estão acima do mínimo.</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {alertas.slice(0, 12).map((a) => (
              <li key={a.varianteId} className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
                <span>{a.produtoNome} · {a.cor} · {a.tamanho}</span>
                <strong>{a.estoque} / mín. {a.estoqueMinimo}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-rosa-escuro">Variantes ({variantes.length})</h2>
          <form onSubmit={(e) => { e.preventDefault(); recarregar(); }} className="flex gap-2">
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar produto, cor ou SKU..."
              className="rounded-full border border-rosa-borda bg-creme px-4 py-2 text-sm outline-none focus:border-rosa" />
            <button type="submit" className="rounded-full border border-rosa-escuro px-4 text-sm font-semibold text-rosa-escuro">Buscar</button>
          </form>
        </div>
        <div className="mt-4 max-h-96 overflow-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="sticky top-0 bg-white text-xs text-texto-suave uppercase">
              <tr><th className="py-2">Produto / SKU</th><th className="py-2">Cor / Tam.</th><th className="py-2 text-end">Estoque</th><th className="py-2 text-end">Mínimo</th><th className="py-2 text-end">Ação</th></tr>
            </thead>
            <tbody>
              {variantes.map((v) => (
                <tr key={v.id} className="border-t border-rosa-borda/60">
                  <td className="py-2"><span className="font-medium">{v.produtoNome}</span><span className="block text-xs text-neutral-400">{v.sku}</span></td>
                  <td className="py-2">{v.cor} · {v.tamanho}</td>
                  <td className={cn("py-2 text-end font-bold", v.estoque <= v.estoqueMinimo ? "text-amber-700" : "text-neutral-800")}>{v.estoque}</td>
                  <td className="py-2 text-end">{v.estoqueMinimo}</td>
                  <td className="py-2 text-end">
                    <button type="button" onClick={() => salvarMinimo(v)} className="text-xs font-semibold text-rosa-escuro underline">Definir mínimo</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-bold text-rosa-escuro">Histórico de movimentações</h2>
        <div className="mt-4 max-h-96 overflow-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="sticky top-0 bg-white text-xs text-texto-suave uppercase">
              <tr><th className="py-2">Data</th><th className="py-2">Variante</th><th className="py-2">Tipo</th><th className="py-2 text-end">Qtd.</th><th className="py-2 text-end">Antes → Depois</th><th className="py-2">Motivo</th></tr>
            </thead>
            <tbody>
              {movimentacoes.map((m) => (
                <tr key={m.id} className="border-t border-rosa-borda/60">
                  <td className="py-2 text-xs text-neutral-500">{new Date(m.criadoEm).toLocaleString("pt-BR")}</td>
                  <td className="py-2">{m.produtoNome} · {m.cor} · {m.tamanho}</td>
                  <td className="py-2 capitalize">{m.tipo}</td>
                  <td className="py-2 text-end">{m.quantidade}</td>
                  <td className="py-2 text-end">{m.estoqueAnterior} → {m.estoquePosterior}</td>
                  <td className="py-2 text-xs text-neutral-600">{m.motivo || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
