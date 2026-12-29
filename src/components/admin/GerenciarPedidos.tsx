"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ClienteAdmin, PedidoAdmin } from "@/lib/admin";
import { formatarPreco } from "@/lib/catalogo";
import {
  GRUPOS_STATUS_PEDIDO,
  STATUS_ENTREGA,
  STATUS_PAGAMENTO,
  STATUS_PEDIDO,
  STATUS_POR_GRUPO,
  grupoDoStatus,
  normalizarParaBusca,
  rotuloEntrega,
  rotuloPagamento,
} from "@/lib/estados";
import type { GrupoStatusPedido } from "@/lib/estados";
import { cn } from "@/lib/utils";

function DetalhesPedido({ p, onFechar }: { p: PedidoAdmin; onFechar: () => void }) {
  return (
    <section className="rounded-2xl border border-rosa-borda bg-creme p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-rosa-escuro">Pedido {p.numero}</h3>
          <p className="text-xs text-texto-suave">
            Registrado em {new Date(p.criadoEm).toLocaleString("pt-BR")} · Status atual: <strong>{p.status}</strong> ({GRUPOS_STATUS_PEDIDO.find((g) => g.valor === grupoDoStatus(p.status))?.rotulo})
          </p>
        </div>
        <button type="button" onClick={onFechar} className="text-sm font-semibold text-neutral-600 underline">Fechar detalhes</button>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 text-sm ring-1 ring-rosa-borda/70">
          <h4 className="mb-2 text-xs font-bold tracking-wide text-rosa-escuro uppercase">Dados do cliente</h4>
          <dl className="space-y-1 text-neutral-700">
            <div><dt className="inline font-semibold">Nome: </dt><dd className="inline">{p.nome}</dd></div>
            <div><dt className="inline font-semibold">E-mail: </dt><dd className="inline">{p.email}</dd></div>
            <div><dt className="inline font-semibold">CPF: </dt><dd className="inline">{p.cpf || "—"}</dd></div>
            <div><dt className="inline font-semibold">Telefone: </dt><dd className="inline">{p.telefone || "—"}</dd></div>
            <div>
              <dt className="inline font-semibold">Endereço: </dt>
              <dd className="inline">
                {p.rua}, {p.numeroEndereco}{p.complemento ? `, ${p.complemento}` : ""} · {p.bairro} · {p.cidade}/{p.uf} · CEP {p.cep}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl bg-white p-4 text-sm ring-1 ring-rosa-borda/70">
          <h4 className="mb-2 text-xs font-bold tracking-wide text-rosa-escuro uppercase">Pagamento, entrega e valores</h4>
          <dl className="space-y-1 text-neutral-700">
            <div><dt className="inline font-semibold">Pagamento: </dt><dd className="inline">{p.pagamento} · {p.statusPagamento ? rotuloPagamento(p.statusPagamento) : "—"}</dd></div>
            <div><dt className="inline font-semibold">Status do pedido: </dt><dd className="inline">{p.status}</dd></div>
            <div><dt className="inline font-semibold">Entrega: </dt><dd className="inline">{p.statusEntrega ? rotuloEntrega(p.statusEntrega) : "—"}{p.transportadora ? ` · ${p.transportadora}` : ""}</dd></div>
            <div><dt className="inline font-semibold">Rastreio: </dt><dd className="inline">{p.codigoRastreio || "—"}{p.previsaoEntrega ? ` · previsão ${p.previsaoEntrega}` : ""}</dd></div>
            <div><dt className="inline font-semibold">Subtotal: </dt><dd className="inline">{formatarPreco(p.subtotalCentavos / 100)}</dd></div>
            {p.descontoCentavos > 0 && <div><dt className="inline font-semibold">Desconto: </dt><dd className="inline">− {formatarPreco(p.descontoCentavos / 100)}</dd></div>}
            <div><dt className="inline font-semibold">Frete: </dt><dd className="inline">{formatarPreco(p.freteCentavos / 100)}</dd></div>
            <div className="pt-1 text-base"><dt className="inline font-bold text-rosa-escuro">Total: </dt><dd className="inline font-bold text-rosa-escuro">{formatarPreco(p.totalCentavos / 100)}</dd></div>
          </dl>
        </div>
      </div>

      <div className="mt-5 rounded-xl bg-white p-4 text-sm ring-1 ring-rosa-borda/70">
        <h4 className="mb-2 text-xs font-bold tracking-wide text-rosa-escuro uppercase">Itens do pedido</h4>
        <ul className="divide-y divide-rosa-borda/50">
          {p.itens.map((i, idx) => (
            <li key={`${i.sku}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <strong>{i.qtd}x</strong> {i.nome}
                {i.cor ? ` · ${i.cor}` : ""}
                {i.tamanho ? ` · tam. ${i.tamanho}` : ""}
                {i.sku ? ` · ${i.sku}` : ""}
              </span>
              <span className="font-semibold">{formatarPreco((i.precoCentavos * i.qtd) / 100)}</span>
            </li>
          ))}
          {p.itens.length === 0 && <li className="py-2 text-texto-suave">Nenhum item registrado.</li>}
        </ul>
      </div>
    </section>
  );
}

export function GerenciarPedidos({ pedidos: iniciais, clientes }: { pedidos: PedidoAdmin[]; clientes: ClienteAdmin[] }) {
  const router = useRouter();
  const [aba, setAba] = useState<"pedidos" | "clientes">("pedidos");
  const [pedidos, setPedidos] = useState(iniciais);
  const [filtroStatus, setFiltroStatus] = useState<GrupoStatusPedido>("todos");
  const [buscaCliente, setBuscaCliente] = useState("");
  const [detalheNumero, setDetalheNumero] = useState<string | null>(null);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [form, setForm] = useState({ status: "", statusPagamento: "", statusEntrega: "", transportadora: "", codigoRastreio: "", previsaoEntrega: "", nota: "" });
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [statusAlterando, setStatusAlterando] = useState<string | null>(null);

  const contagens = useMemo(() => ({
    todos: pedidos.length,
    a_fazer: pedidos.filter((p) => grupoDoStatus(p.status) === "a_fazer").length,
    em_andamento: pedidos.filter((p) => grupoDoStatus(p.status) === "em_andamento").length,
    concluidos: pedidos.filter((p) => grupoDoStatus(p.status) === "concluidos").length,
  }), [pedidos]);

  const filtrados = useMemo(() => {
    const termo = normalizarParaBusca(buscaCliente.trim());
    return pedidos.filter((p) => {
      if (filtroStatus !== "todos" && grupoDoStatus(p.status) !== filtroStatus) return false;
      if (termo && !normalizarParaBusca(`${p.nome} ${p.email} ${p.numero}`).includes(termo)) return false;
      return true;
    });
  }, [pedidos, filtroStatus, buscaCliente]);

  // Ao pesquisar um único cliente, abre automaticamente o detalhe do pedido.
  const pedidoDetalhado = useMemo(() => {
    const numero = detalheNumero ?? (buscaCliente.trim() && filtrados.length === 1 ? filtrados[0].numero : null);
    return numero ? pedidos.find((p) => p.numero === numero) ?? null : null;
  }, [detalheNumero, buscaCliente, filtrados, pedidos]);

  async function recarregar() {
    const lista = await fetch("/api/admin/pedidos").then((r) => r.json()) as { pedidos: PedidoAdmin[] };
    setPedidos(lista.pedidos);
    router.refresh();
  }

  function abrirEdicao(p: PedidoAdmin) {
    setSelecionado(p.numero);
    setMensagem(null);
    setForm({
      status: p.status,
      statusPagamento: p.statusPagamento ?? "",
      statusEntrega: p.statusEntrega ?? "",
      transportadora: p.transportadora === "pendente_de_configuracao" ? "" : (p.transportadora ?? ""),
      codigoRastreio: p.codigoRastreio ?? "",
      previsaoEntrega: p.previsaoEntrega ?? "",
      nota: "",
    });
  }

  async function atualizarStatusRapido(numero: string, status: string) {
    setStatusAlterando(numero);
    setMensagem(null);
    try {
      const resp = await fetch("/api/admin/pedidos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numero, status }),
      });
      const dados = (await resp.json()) as { ok?: boolean; erro?: string };
      if (!resp.ok || !dados.ok) {
        setMensagem({ tipo: "erro", texto: dados.erro ?? "Não foi possível atualizar o status." });
        return;
      }
      setMensagem({ tipo: "ok", texto: `Status do pedido ${numero} atualizado para "${status}".` });
      await recarregar();
    } catch {
      setMensagem({ tipo: "erro", texto: "Falha de conexão ao atualizar o status." });
    } finally {
      setStatusAlterando(null);
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!selecionado) return;
    setSalvando(true);
    setMensagem(null);
    const resp = await fetch("/api/admin/pedidos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ numero: selecionado, ...form }),
    });
    const dados = (await resp.json()) as { ok?: boolean; erro?: string };
    setSalvando(false);
    if (!resp.ok || !dados.ok) {
      setMensagem({ tipo: "erro", texto: dados.erro ?? "Erro ao atualizar." });
      return;
    }
    setMensagem({ tipo: "ok", texto: "Pedido atualizado e registrado nos logs." });
    await recarregar();
    setSelecionado(null);
  }

  function exportarCsv() {
    const linhas = [
      ["numero", "data", "cliente", "cpf", "telefone", "email", "cidade", "uf", "pagamento", "status", "status_pagamento", "status_entrega", "total_reais"],
      ...filtrados.map((p) => [
        p.numero, new Date(p.criadoEm).toISOString(), p.nome, p.cpf, p.telefone, p.email, p.cidade, p.uf,
        p.pagamento, p.status, p.statusPagamento ?? "", p.statusEntrega ?? "", (p.totalCentavos / 100).toFixed(2),
      ]),
    ];
    const csv = linhas.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "relatorio-pedidos-she-chinelos.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setAba("pedidos")}
          className={cn("rounded-full px-5 py-2 text-sm font-semibold", aba === "pedidos" ? "bg-rosa-escuro text-white" : "bg-white text-neutral-700")}>
          Pedidos ({pedidos.length})
        </button>
        <button type="button" onClick={() => setAba("clientes")}
          className={cn("rounded-full px-5 py-2 text-sm font-semibold", aba === "clientes" ? "bg-rosa-escuro text-white" : "bg-white text-neutral-700")}>
          Clientes ({clientes.length})
        </button>
        {aba === "pedidos" && (
          <button type="button" onClick={exportarCsv} className="ms-auto rounded-full border border-rosa-escuro px-5 py-2 text-sm font-semibold text-rosa-escuro hover:bg-rosa-claro">
            Exportar relatório CSV
          </button>
        )}
      </div>

      {mensagem && (
        <p role="status" className={cn("rounded-xl px-4 py-3 text-sm", mensagem.tipo === "erro" ? "bg-red-50 text-red-700" : "bg-rosa-claro text-rosa-escuro")}>
          {mensagem.texto}
        </p>
      )}

      {aba === "pedidos" && (
        <>
          <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-rosa-escuro">Pedidos registrados</h2>
              <label className="w-full sm:w-80">
                <span className="sr-only">Pesquisar pedidos por nome do cliente</span>
                <input
                  type="search"
                  value={buscaCliente}
                  onChange={(e) => setBuscaCliente(e.target.value)}
                  placeholder="Pesquisar pelo nome do cliente..."
                  aria-label="Pesquisar pedidos por nome do cliente"
                  className="w-full rounded-full border border-rosa-borda bg-creme px-4 py-2 text-sm outline-none focus:border-rosa"
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar pedidos por status">
              {GRUPOS_STATUS_PEDIDO.map((g) => (
                <button
                  key={g.valor}
                  type="button"
                  onClick={() => setFiltroStatus(g.valor)}
                  aria-pressed={filtroStatus === g.valor}
                  className={cn(
                    "rounded-full border px-4 py-2 text-xs font-semibold transition",
                    filtroStatus === g.valor
                      ? "border-rosa-escuro bg-rosa-escuro text-white"
                      : "border-rosa-borda bg-white text-neutral-700 hover:border-rosa",
                  )}
                >
                  {g.rotulo} ({contagens[g.valor]})
                </button>
              ))}
            </div>

            <p className="mt-3 text-xs text-texto-suave">
              {filtroStatus === "todos"
                ? "Todos os status: " + STATUS_PEDIDO.join(" · ")
                : `${GRUPOS_STATUS_PEDIDO.find((g) => g.valor === filtroStatus)?.rotulo}: ${STATUS_POR_GRUPO[filtroStatus as keyof typeof STATUS_POR_GRUPO].join(" · ")}`}
              {" · "}Altere o status diretamente na coluna “Status do pedido”.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead className="text-xs text-texto-suave uppercase">
                  <tr>
                    <th className="py-2">Pedido / Data</th>
                    <th className="py-2">Cliente</th>
                    <th className="py-2">Status do pedido</th>
                    <th className="py-2">Pagamento</th>
                    <th className="py-2">Entrega</th>
                    <th className="py-2 text-end">Total</th>
                    <th className="py-2 text-end">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((p) => (
                    <tr key={p.numero} className="border-t border-rosa-borda/60">
                      <td className="py-3">
                        <span className="font-semibold">{p.numero}</span>
                        <span className="block text-xs text-neutral-400">{new Date(p.criadoEm).toLocaleString("pt-BR")}</span>
                      </td>
                      <td className="py-3">
                        <strong>{p.nome}</strong>
                        <span className="block text-xs text-neutral-400">{p.email} · {p.cidade}/{p.uf}</span>
                      </td>
                      <td className="py-3">
                        <label>
                          <span className="sr-only">Status do pedido {p.numero}</span>
                          <select
                            value={p.status}
                            disabled={statusAlterando === p.numero}
                            onChange={(e) => atualizarStatusRapido(p.numero, e.target.value)}
                            className="max-w-56 rounded-xl border border-rosa-borda bg-creme px-2.5 py-2 text-xs font-semibold text-rosa-escuro outline-none focus:border-rosa disabled:opacity-60"
                          >
                            {STATUS_PEDIDO.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </label>
                        <span className="mt-1 block text-[11px] text-texto-suave">
                          {GRUPOS_STATUS_PEDIDO.find((g) => g.valor === grupoDoStatus(p.status))?.rotulo}
                        </span>
                      </td>
                      <td className="py-3 text-xs">
                        {p.pagamento}
                        <span className="block text-neutral-500">{p.statusPagamento ? rotuloPagamento(p.statusPagamento) : "—"}</span>
                      </td>
                      <td className="py-3 text-xs">{p.statusEntrega ? rotuloEntrega(p.statusEntrega) : "—"}</td>
                      <td className="py-3 text-end font-semibold">{formatarPreco(p.totalCentavos / 100)}</td>
                      <td className="py-3 text-end">
                        <div className="flex flex-col items-end gap-1">
                          <button type="button" onClick={() => setDetalheNumero(p.numero)} className="text-xs font-semibold text-rosa-escuro underline">
                            Detalhes
                          </button>
                          <button type="button" onClick={() => abrirEdicao(p)} className="text-xs font-semibold text-neutral-600 underline">
                            Gerenciar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtrados.length === 0 && <p className="py-6 text-sm text-texto-suave">Nenhum pedido encontrado para este filtro ou cliente.</p>}
            </div>
          </section>

          {pedidoDetalhado && (
            <DetalhesPedido p={pedidoDetalhado} onFechar={() => setDetalheNumero(null)} />
          )}

          {selecionado && (
            <section className="rounded-2xl border border-rosa-borda bg-creme p-6 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-bold text-rosa-escuro">Atualizar pedido {selecionado}</h3>
                <button type="button" onClick={() => setSelecionado(null)} className="text-sm font-semibold text-neutral-600 underline">Fechar</button>
              </div>
              <form onSubmit={salvar} className="mt-5 grid gap-4 sm:grid-cols-12">
                <label className="sm:col-span-6">
                  <span className="mb-1 block text-xs font-semibold">Status do pedido</span>
                  <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-white px-3 py-2.5 text-sm">
                    {STATUS_PEDIDO.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="sm:col-span-6">
                  <span className="mb-1 block text-xs font-semibold">Status do pagamento</span>
                  <select value={form.statusPagamento} onChange={(e) => setForm((f) => ({ ...f, statusPagamento: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-white px-3 py-2.5 text-sm">
                    <option value="">Manter atual</option>
                    {STATUS_PAGAMENTO.map((s) => <option key={s} value={s}>{rotuloPagamento(s)}</option>)}
                  </select>
                </label>
                <label className="sm:col-span-6">
                  <span className="mb-1 block text-xs font-semibold">Status da entrega</span>
                  <select value={form.statusEntrega} onChange={(e) => setForm((f) => ({ ...f, statusEntrega: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-white px-3 py-2.5 text-sm">
                    <option value="">Manter atual</option>
                    {STATUS_ENTREGA.map((s) => <option key={s} value={s}>{rotuloEntrega(s)}</option>)}
                  </select>
                </label>
                <label className="sm:col-span-6">
                  <span className="mb-1 block text-xs font-semibold">Transportadora</span>
                  <input value={form.transportadora} onChange={(e) => setForm((f) => ({ ...f, transportadora: e.target.value }))}
                    placeholder="Somente após contratação real" className="w-full rounded-xl border border-rosa-borda bg-white px-3 py-2.5 text-sm" />
                </label>
                <label className="sm:col-span-4">
                  <span className="mb-1 block text-xs font-semibold">Código de rastreio</span>
                  <input value={form.codigoRastreio} onChange={(e) => setForm((f) => ({ ...f, codigoRastreio: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-white px-3 py-2.5 text-sm" />
                </label>
                <label className="sm:col-span-4">
                  <span className="mb-1 block text-xs font-semibold">Previsão de entrega</span>
                  <input type="date" value={form.previsaoEntrega} onChange={(e) => setForm((f) => ({ ...f, previsaoEntrega: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-white px-3 py-2.5 text-sm" />
                </label>
                <label className="sm:col-span-4">
                  <span className="mb-1 block text-xs font-semibold">Nota no histórico de entrega</span>
                  <input value={form.nota} onChange={(e) => setForm((f) => ({ ...f, nota: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-white px-3 py-2.5 text-sm" />
                </label>
                <p className="sm:col-span-9 text-xs text-amber-900">
                  Confirme pagamentos apenas após validação no gateway real; o histórico de entrega e os logs registram esta ação com seu e-mail.
                </p>
                <div className="flex items-end sm:col-span-3">
                  <button type="submit" disabled={salvando} className="w-full rounded-full bg-rosa-escuro py-2.5 text-sm font-bold text-white disabled:opacity-60">
                    {salvando ? "Salvando..." : "Salvar atualização"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </>
      )}

      {aba === "clientes" && (
        <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
          <h2 className="font-display text-xl font-bold text-rosa-escuro">Clientes cadastrados</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs text-texto-suave uppercase">
                <tr><th className="py-2">Nome / E-mail</th><th className="py-2">CPF</th><th className="py-2">Cidade</th><th className="py-2">Papel</th><th className="py-2 text-end">Pedidos</th><th className="py-2 text-end">Total em pedidos</th></tr>
              </thead>
              <tbody>
                {clientes.map((c) => (
                  <tr key={c.id} className="border-t border-rosa-borda/60">
                    <td className="py-3">{c.nome}<span className="block text-xs text-neutral-400">{c.email}</span></td>
                    <td className="py-3 text-xs">{c.cpf || "—"}</td>
                    <td className="py-3 text-xs">{c.cidade || "—"}/{c.uf || "—"}</td>
                    <td className="py-3 text-xs capitalize">{c.papel}</td>
                    <td className="py-3 text-end">{c.pedidos}</td>
                    <td className="py-3 text-end font-semibold">{formatarPreco(c.totalGasto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
