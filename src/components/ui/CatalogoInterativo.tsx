"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { CorProduto, Produto } from "@/lib/catalogo";
import { formatarPreco } from "@/lib/catalogo";
import { cn } from "@/lib/utils";
import { CartaoProduto } from "./CartaoProduto";

type Props = {
  produtos: Produto[];
  colecoes: string[];
  cores: CorProduto[];
  tamanhosPorProduto: Record<string, number[]>;
  filtrosIniciais: {
    busca?: string;
    categoria?: string;
    colecao?: string;
    cor?: string;
    tamanho?: number;
    precoMin?: number;
    precoMax?: number;
    ordem?: string;
    promocao?: boolean;
    lancamentos?: boolean;
    maisVendidos?: boolean;
  };
};

const ORDENS = [
  { valor: "relevancia", rotulo: "Mais relevantes" },
  { valor: "menor-preco", rotulo: "Menor preço" },
  { valor: "maior-preco", rotulo: "Maior preço" },
  { valor: "lancamentos", rotulo: "Lançamentos" },
  { valor: "mais-vendidos", rotulo: "Mais vendidos" },
] as const;

export function CatalogoInterativo({ produtos, colecoes, cores, tamanhosPorProduto, filtrosIniciais }: Props) {
  const router = useRouter();
  const [busca, setBusca] = useState(filtrosIniciais.busca ?? "");
  const [categoria, setCategoria] = useState(filtrosIniciais.categoria ?? "");
  const [colecao, setColecao] = useState(filtrosIniciais.colecao ?? "");
  const [cor, setCor] = useState(filtrosIniciais.cor ?? "");
  const [tamanho, setTamanho] = useState(filtrosIniciais.tamanho ? String(filtrosIniciais.tamanho) : "");
  const [precoMax, setPrecoMax] = useState(filtrosIniciais.precoMax ? String(filtrosIniciais.precoMax) : "");
  const [ordem, setOrdem] = useState(filtrosIniciais.ordem ?? "relevancia");
  const [somenteOfertas, setSomenteOfertas] = useState(Boolean(filtrosIniciais.promocao));
  const [somenteLancamentos, setSomenteLancamentos] = useState(Boolean(filtrosIniciais.lancamentos));
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    let lista = produtos.filter((p) => {
      if (termo && !`${p.nome} ${p.descricaoCurta} ${p.colecao} ${p.categoria} ${p.sku}`.toLowerCase().includes(termo)) return false;
      if (categoria && p.categoria !== categoria) return false;
      if (colecao && p.colecao !== colecao) return false;
      if (cor && !p.cores.some((c) => c.nome === cor)) return false;
      if (tamanho && !(tamanhosPorProduto[p.id] ?? []).includes(Number(tamanho))) return false;
      if (precoMax && p.preco > Number(precoMax)) return false;
      if (somenteOfertas && !p.oferta && p.precoAntigo === null) return false;
      if (somenteLancamentos && !p.lancamento) return false;
      return true;
    });

    switch (ordem) {
      case "menor-preco": lista = [...lista].sort((a, b) => a.preco - b.preco); break;
      case "maior-preco": lista = [...lista].sort((a, b) => b.preco - a.preco); break;
      case "lancamentos": lista = [...lista].sort((a, b) => Number(b.lancamento) - Number(a.lancamento)); break;
      case "mais-vendidos": lista = [...lista].sort((a, b) => Number(b.maisVendido) - Number(a.maisVendido) || b.totalAvaliacoes - a.totalAvaliacoes); break;
      default: lista = [...lista].sort((a, b) => Number(b.maisVendido) - Number(a.maisVendido) || Number(b.lancamento) - Number(a.lancamento));
    }
    return lista;
  }, [produtos, busca, categoria, colecao, cor, tamanho, precoMax, ordem, somenteOfertas, somenteLancamentos, tamanhosPorProduto]);

  function limpar() {
    setBusca(""); setCategoria(""); setColecao(""); setCor(""); setTamanho("");
    setPrecoMax(""); setOrdem("relevancia"); setSomenteOfertas(false); setSomenteLancamentos(false);
    router.replace("/produtos");
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[264px_1fr]">
      <aside className={cn("rounded-2xl border border-rosa-borda/70 bg-white p-5 shadow-card lg:sticky lg:top-36", filtrosAbertos ? "block" : "hidden lg:block")}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-neutral-800">Filtros</h2>
          <button type="button" onClick={limpar} className="text-xs font-medium text-rosa-escuro underline underline-offset-2">Limpar</button>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-700 uppercase">Categoria</h3>
            <div className="flex flex-wrap gap-2">
              {(["", "Feminino", "Infantil"] as const).map((op) => (
                <button key={op || "todas"} type="button" onClick={() => setCategoria(op)}
                  className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition", categoria === op ? "border-rosa-escuro bg-rosa-escuro text-white" : "border-rosa-borda hover:border-rosa")}>
                  {op || "Todas"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-700 uppercase">Coleções</h3>
            <select value={colecao} onChange={(e) => setColecao(e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2 text-sm outline-none focus:border-rosa">
              <option value="">Todas as coleções</option>
              {colecoes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-700 uppercase">Cores</h3>
            <div className="flex flex-wrap gap-2">
              {cores.map((c) => (
                <button key={c.nome} type="button" onClick={() => setCor(cor === c.nome ? "" : c.nome)}
                  aria-pressed={cor === c.nome}
                  className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition", cor === c.nome ? "border-rosa-escuro bg-rosa-claro text-rosa-escuro" : "border-rosa-borda hover:border-rosa")}>
                  <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                  {c.nome}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-700 uppercase">Numeração</h3>
            <select value={tamanho} onChange={(e) => setTamanho(e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2 text-sm outline-none focus:border-rosa">
              <option value="">Todos os tamanhos</option>
              {[33, 34, 35, 36, 37, 38, 39, 40, 41].map((t) => <option key={t} value={t}>Tam. {t}</option>)}
            </select>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-700 uppercase">Faixa de preço</h3>
            <select value={precoMax} onChange={(e) => setPrecoMax(e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2 text-sm outline-none focus:border-rosa">
              <option value="">Qualquer valor</option>
              <option value="30">Até {formatarPreco(30)}</option>
              <option value="40">Até {formatarPreco(40)}</option>
              <option value="50">Até {formatarPreco(50)}</option>
              <option value="80">Até {formatarPreco(80)}</option>
            </select>
          </div>

          <div className="space-y-2 border-t border-rosa-borda pt-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={somenteOfertas} onChange={(e) => setSomenteOfertas(e.target.checked)} className="accent-rosa-escuro" /> Ofertas especiais
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={somenteLancamentos} onChange={(e) => setSomenteLancamentos(e.target.checked)} className="accent-rosa-escuro" /> Lançamentos
            </label>
          </div>
        </div>
      </aside>

      <div>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setFiltrosAbertos((a) => !a)} className="rounded-full border border-rosa-borda bg-white px-4 py-2 text-sm font-semibold text-rosa-escuro lg:hidden">
            {filtrosAbertos ? "Ocultar filtros" : "Mostrar filtros"}
          </button>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar neste catálogo..."
            className="min-w-[180px] flex-1 rounded-full border border-rosa-borda bg-white px-4 py-2 text-sm outline-none focus:border-rosa"
          />
          <label className="text-sm text-texto-suave">
            <span className="sr-only">Ordenar por</span>
            <select value={ordem} onChange={(e) => setOrdem(e.target.value)} className="rounded-full border border-rosa-borda bg-white px-4 py-2 text-sm font-medium text-neutral-700 outline-none focus:border-rosa">
              {ORDENS.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
            </select>
          </label>
        </div>

        <p className="mb-4 text-sm text-texto-suave">{filtrados.length} produto(s) encontrado(s)</p>

        {filtrados.length === 0 ? (
          <div className="rounded-2xl border border-rosa-borda/70 bg-white p-10 text-center">
            <p className="font-display text-xl font-bold text-rosa-escuro">Nenhum chinelo encontrado</p>
            <p className="mt-2 text-sm text-texto-suave">Tente ajustar os filtros ou limpar a busca.</p>
            <button type="button" onClick={limpar} className="mt-4 rounded-full bg-rosa-escuro px-6 py-2 text-sm font-semibold text-white">Limpar filtros</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtrados.map((p) => <CartaoProduto key={p.id} produto={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
