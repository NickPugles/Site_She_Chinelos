"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Produto, Tamanho, VarianteProduto } from "@/lib/catalogo";
import { parcelamento } from "@/lib/catalogo";
import { useCarrinho } from "@/lib/carrinho-context";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

type Props = {
  produto: Produto;
  variantes: VarianteProduto[];
};

export function ComprarProduto({ produto, variantes }: Props) {
  const router = useRouter();
  const { adicionar } = useCarrinho();
  const { mostrar } = useToast();
  const cores = produto.cores.length > 0 ? produto.cores : [{ nome: "Padrão", hex: "#e8d5dc" }];
  const [cor, setCor] = useState(cores[0].nome);
  const [tamanho, setTamanho] = useState<number | null>(null);
  const [qtd, setQtd] = useState(1);
  const [aviso, setAviso] = useState<string | null>(null);

  const corSelecionada = cores.find((c) => c.nome === cor) ?? cores[0];

  const estoquePorTamanho = useMemo(() => {
    const mapa = new Map<number, number>();
    for (const v of variantes) {
      if (v.cor === cor) mapa.set(v.tamanho, v.estoque);
    }
    return mapa;
  }, [variantes, cor]);

  const tamanhosDisponiveis = useMemo(() => {
    const todos = [...new Set(variantes.filter((v) => v.cor === cor).map((v) => v.tamanho))].sort((a,b)=>a-b);
    return todos;
  }, [variantes, cor]);

  const varianteSelecionada = variantes.find((v) => v.cor === cor && v.tamanho === tamanho) ?? null;
  const estoqueSelecionado = varianteSelecionada?.estoque ?? 0;
  const semEstoque = tamanho !== null && estoqueSelecionado <= 0;

  function selecionarCor(nome: string) {
    setCor(nome);
    setTamanho(null);
    setAviso(null);
  }

  function selecionarTamanho(t: number) {
    setTamanho(t);
    setAviso(null);
    setQtd(1);
  }

  function montarItem() {
    if (!tamanho) {
      setAviso("Selecione um tamanho antes de continuar.");
      return null;
    }
    if (!varianteSelecionada || varianteSelecionada.estoque <= 0) {
      setAviso("Esta combinação de cor e tamanho está sem estoque.");
      return null;
    }
    if (qtd > varianteSelecionada.estoque) {
      setAviso(`Temos apenas ${varianteSelecionada.estoque} unidade(s) disponíveis.`);
      return null;
    }
    return {
      id: produto.id,
      slug: produto.slug,
      nome: produto.nome,
      preco: produto.preco,
      imagem: produto.imagem,
      tamanho: tamanho as Tamanho,
      cor: corSelecionada.nome,
      corHex: corSelecionada.hex,
      sku: varianteSelecionada.sku,
      qtd,
    };
  }

  function adicionarAoCarrinho() {
    const item = montarItem();
    if (!item) return;
    adicionar(item);
    mostrar("Produto adicionado ao carrinho!");
  }

  function comprarAgora() {
    const item = montarItem();
    if (!item) return;
    adicionar(item);
    router.push("/carrinho");
  }

  return (
    <div className="mt-6 space-y-6">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold tracking-wide text-neutral-800 uppercase">Cor</h2>
          <span className="text-sm text-texto-suave">{corSelecionada.nome}</span>
        </div>
        <div className="flex flex-wrap gap-3">
          {cores.map((c) => {
            const ativa = c.nome === cor;
            return (
              <button
                key={c.nome}
                type="button"
                onClick={() => selecionarCor(c.nome)}
                aria-label={`Cor ${c.nome}`}
                aria-pressed={ativa}
                className={cn(
                  "relative h-10 w-10 rounded-full border-2 transition",
                  ativa ? "border-rosa-escuro ring-2 ring-rosa/25 ring-offset-2" : "border-rosa-borda hover:border-rosa",
                )}
                style={{ backgroundColor: c.hex }}
                title={c.nome}
              >
                {ativa && (
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold" style={{ color: c.hex.toLowerCase() === "#f4efe9" || c.hex.toLowerCase() === "#f4f0eb" || c.hex.toLowerCase() === "#ffffff" ? "#7a3d5c" : "#fff" }}>✓</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold tracking-wide text-neutral-800 uppercase">Tamanho</h2>
          <a href="#guia-tamanhos" className="text-sm text-rosa-escuro underline decoration-rosa-borda underline-offset-4 hover:decoration-rosa">Guia de tamanhos</a>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Selecione o tamanho">
          {tamanhosDisponiveis.map((t) => {
            const estoque = estoquePorTamanho.get(t) ?? 0;
            const indisponivel = estoque <= 0;
            const ativo = tamanho === t;
            return (
              <button
                key={t}
                type="button"
                disabled={indisponivel}
                onClick={() => selecionarTamanho(t)}
                aria-pressed={ativo}
                aria-label={`Tamanho ${t}${indisponivel ? ", sem estoque" : ""}`}
                className={cn(
                  "min-w-12 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition",
                  ativo && "border-rosa-escuro bg-rosa-escuro text-white",
                  !ativo && !indisponivel && "border-rosa-borda bg-white text-neutral-700 hover:border-rosa hover:text-rosa-escuro",
                  indisponivel && "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through",
                )}
              >
                {t}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-sm text-texto-suave" aria-live="polite">
          {tamanho === null
            ? "Selecione uma cor e um tamanho para ver a disponibilidade."
            : semEstoque
              ? "Esta variação está sem estoque no momento."
              : estoqueSelecionado <= 5
                ? `Últimas ${estoqueSelecionado} unidade(s) em estoque.`
                : "Em estoque e pronto para personalizar."}
        </p>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-bold tracking-wide text-neutral-800 uppercase">Quantidade</h2>
        <div className="inline-flex items-center rounded-full border border-rosa-borda bg-white">
          <button type="button" onClick={() => setQtd((q) => Math.max(1, q - 1))} aria-label="Diminuir quantidade" className="h-11 w-11 rounded-full text-lg text-rosa-escuro transition hover:bg-rosa-claro">−</button>
          <input
            type="number"
            min={1}
            max={Math.max(1, estoqueSelecionado || 99)}
            value={qtd}
            onChange={(e) => setQtd(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
            className="w-14 bg-transparent text-center text-sm font-semibold outline-none"
            aria-label="Quantidade"
          />
          <button type="button" onClick={() => setQtd((q) => Math.min(99, q + 1))} aria-label="Aumentar quantidade" className="h-11 w-11 rounded-full text-lg text-rosa-escuro transition hover:bg-rosa-claro">+</button>
        </div>
      </div>

      {aviso && (
        <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          {aviso}
        </p>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={comprarAgora}
          disabled={semEstoque}
          className="w-full rounded-full bg-rosa-escuro px-6 py-3.5 text-base font-semibold text-white transition hover:bg-rosa disabled:cursor-not-allowed disabled:opacity-50"
        >
          Comprar agora
        </button>
        <button
          type="button"
          onClick={adicionarAoCarrinho}
          disabled={semEstoque}
          className="w-full rounded-full border border-rosa-escuro bg-white px-6 py-3.5 text-base font-semibold text-rosa-escuro transition hover:bg-rosa-claro disabled:cursor-not-allowed disabled:opacity-50"
        >
          Adicionar ao carrinho
        </button>
      </div>

      <div className="rounded-2xl bg-rosa-claro/60 p-4 text-sm text-neutral-700 ring-1 ring-rosa-borda/70">
        <p className="font-semibold text-rosa-escuro">{parcelamento(produto.preco)}</p>
        <p className="mt-1 text-texto-suave">Pagamento confirmado somente após configuração do gateway. Você poderá revisar tudo antes de finalizar.</p>
      </div>
    </div>
  );
}
