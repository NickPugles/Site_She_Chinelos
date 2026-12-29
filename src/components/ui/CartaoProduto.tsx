"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatarPreco, parcelamento, type Produto } from "@/lib/catalogo";
import { useFavoritos } from "@/lib/favoritos-context";
import { cn } from "@/lib/utils";
import { useToast } from "./Toast";

type Props = {
  produto: Produto;
  favoritoInicial?: boolean;
};

export function CartaoProduto({ produto, favoritoInicial = false }: Props) {
  const { mostrar } = useToast();
  const { ids, alternar } = useFavoritos();
  const favorito = favoritoInicial || ids.includes(produto.id);
  const [visualizar, setVisualizar] = useState(false);
  const desconto = produto.precoAntigo
    ? Math.round(((produto.precoAntigo - produto.preco) / produto.precoAntigo) * 100)
    : null;

  function alternarFavorito() {
    alternar(produto.id);
    mostrar(favorito ? "Removido dos favoritos." : "Adicionado aos favoritos.");
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-rosa-borda/60 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-areia">
        <Image
          src={produto.imagem}
          alt={produto.nome}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />

        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {desconto && <span className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">-{desconto}%</span>}
          {produto.lancamento && <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-rosa-escuro shadow-sm">Lançamento</span>}
          {produto.maisVendido && !produto.lancamento && <span className="rounded-full bg-rosa-escuro px-2.5 py-1 text-[11px] font-bold text-white">Mais vendido</span>}
        </div>

        <button
          type="button"
          onClick={alternarFavorito}
          aria-label={favorito ? `Remover ${produto.nome} dos favoritos` : `Adicionar ${produto.nome} aos favoritos`}
          aria-pressed={favorito}
          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-rosa-escuro shadow-sm transition hover:scale-110"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={favorito ? "currentColor" : "none"} aria-hidden="true"><path d="M12 20s-7-4.4-9.2-9A5.2 5.2 0 0 1 12 6.7 5.2 5.2 0 0 1 21.2 11c-2.2 4.6-9.2 9-9.2 9Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>
        </button>

        <button
          type="button"
          onClick={() => setVisualizar(true)}
          className="absolute inset-x-3 bottom-3 translate-y-14 rounded-full bg-white/95 py-2.5 text-xs font-bold tracking-wide text-rosa-escuro uppercase opacity-0 shadow-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
        >
          Visualização rápida
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-texto-suave">
          <span>{produto.categoria} · {produto.colecao}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-neutral-700">★ {produto.avaliacao.toFixed(1).replace(".", ",")} <span className="font-normal text-neutral-400">({produto.totalAvaliacoes})</span></span>
        </div>

        <h3 className="mt-2 font-display text-lg font-bold text-neutral-800">
          <Link href={`/produto/${produto.slug}`} className="transition hover:text-rosa-escuro">
            {produto.nome}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-neutral-400">SKU: {produto.sku}</p>
        <p className="mt-2 text-sm text-texto-suave">{produto.descricaoCurta}</p>

        <div className="mt-auto pt-4">
          {produto.precoAntigo && <p className="text-xs text-neutral-400 line-through">{formatarPreco(produto.precoAntigo)}</p>}
          <p className="text-xl font-bold text-rosa-escuro">{formatarPreco(produto.preco)}</p>
          <p className="text-xs text-texto-suave">{parcelamento(produto.preco)}</p>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5" aria-label={`${produto.cores.length} cores disponíveis`}>
              {produto.cores.slice(0, 4).map((c) => (
                <span key={c.nome} title={c.nome} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
              ))}
            </div>
            <Link href={`/produto/${produto.slug}`} className="rounded-full bg-rosa-escuro px-4 py-2 text-xs font-semibold text-white transition hover:bg-rosa">
              Ver detalhes
            </Link>
          </div>
        </div>
      </div>

      {visualizar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setVisualizar(false)}>
          <div className="relative grid w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setVisualizar(false)} aria-label="Fechar" className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow">×</button>
            <div className="relative aspect-square bg-areia">
              <Image src={produto.imagem} alt={produto.nome} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
            </div>
            <div className="flex flex-col justify-center p-6">
              <p className="text-xs font-semibold tracking-wider text-rosa-escuro uppercase">{produto.categoria} · {produto.colecao}</p>
              <h3 className="mt-2 font-display text-2xl font-bold text-neutral-800">{produto.nome}</h3>
              <p className="mt-2 text-sm text-texto-suave">{produto.descricaoLonga}</p>
              <p className="mt-4 text-2xl font-bold text-rosa-escuro">{formatarPreco(produto.preco)}</p>
              <p className="text-xs text-texto-suave">{parcelamento(produto.preco)}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {produto.cores.map((c) => (
                  <span key={c.nome} className="inline-flex items-center gap-1 rounded-full border border-rosa-borda px-2 py-1 text-xs">
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} /> {c.nome}
                  </span>
                ))}
              </div>
              <Link href={`/produto/${produto.slug}`} className={cn("mt-6 block rounded-full bg-rosa-escuro py-3 text-center text-sm font-semibold text-white transition hover:bg-rosa")}>
                Escolher cor e tamanho
              </Link>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
