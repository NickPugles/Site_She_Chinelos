"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatarPreco } from "@/lib/catalogo";
import { chaveDoItem, type ItemCarrinho } from "@/lib/carrinho";
import { useCarrinho } from "@/lib/carrinho-context";
import { useToast } from "./Toast";

export function TabelaCarrinho() {
  const { itens } = useCarrinho();

  return (
    <div className="overflow-hidden rounded-2xl border border-rosa-borda/70 bg-white">
      <div className="hidden grid-cols-[1.6fr_0.7fr_0.8fr_0.6fr_40px] gap-4 border-b border-rosa-borda/70 px-5 py-3 text-xs font-semibold tracking-wide text-texto-suave uppercase md:grid">
        <span>Produto</span>
        <span>Preço</span>
        <span className="text-center">Quantidade</span>
        <span className="text-right">Subtotal</span>
        <span />
      </div>
      <div className="divide-y divide-rosa-borda/60">
        {itens.map((item) => (
          <LinhaCarrinho key={chaveDoItem(item.id, item.tamanho, item.cor)} item={item} />
        ))}
      </div>
    </div>
  );
}

function LinhaCarrinho({ item }: { item: ItemCarrinho }) {
  const { definirQuantidade, alterarQuantidade, remover } = useCarrinho();
  const { mostrar } = useToast();
  const [quantidade, setQuantidade] = useState(String(item.qtd));
  const [quantidadeAnterior, setQuantidadeAnterior] = useState(item.qtd);
  const chave = chaveDoItem(item.id, item.tamanho, item.cor);

  if (quantidadeAnterior !== item.qtd) {
    setQuantidadeAnterior(item.qtd);
    setQuantidade(String(item.qtd));
  }

  function confirmarQuantidade() {
    const digits = Number.parseInt(quantidade, 10);
    if (!Number.isFinite(digits) || digits < 1) {
      setQuantidade(String(item.qtd));
      return;
    }
    if (digits !== item.qtd) definirQuantidade(chave, digits);
  }

  return (
    <div className="grid gap-4 px-4 py-5 md:grid-cols-[1.6fr_0.7fr_0.8fr_0.6fr_40px] md:items-center md:px-5">
      <div className="flex items-start gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-areia">
          {item.imagem ? (
            <Image src={item.imagem} alt={item.nome} fill sizes="96px" className="object-cover" />
          ) : null}
        </div>
        <div className="min-w-0">
          <Link href={`/produto/${item.slug || item.id}`} className="font-semibold text-neutral-800 transition hover:text-rosa-escuro">
            {item.nome}
          </Link>
          <p className="mt-1 text-sm text-texto-suave">
            Cor: {item.cor || "Padrão"} <span className="mx-1 text-rosa-borda">|</span> Tam. {item.tamanho ?? "Único"}
          </p>
          {item.sku && <p className="mt-1 text-xs text-neutral-400">SKU: {item.sku}</p>}
          <p className="mt-2 text-sm font-medium text-neutral-700 md:hidden">{formatarPreco(item.preco)}</p>
        </div>
      </div>

      <div className="hidden text-sm text-neutral-700 md:block">{formatarPreco(item.preco)}</div>

      <div className="flex items-center md:justify-center">
        <div className="inline-flex items-center rounded-full border border-rosa-borda bg-white">
          <button type="button" onClick={() => alterarQuantidade(chave, -1)} aria-label="Diminuir quantidade" className="h-9 w-9 rounded-full text-rosa-escuro transition hover:bg-rosa-claro">−</button>
          <input
            type="number"
            min={1}
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            onBlur={confirmarQuantidade}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            aria-label={`Quantidade de ${item.nome}`}
            className="w-12 bg-transparent text-center text-sm font-semibold outline-none"
          />
          <button type="button" onClick={() => alterarQuantidade(chave, 1)} aria-label="Aumentar quantidade" className="h-9 w-9 rounded-full text-rosa-escuro transition hover:bg-rosa-claro">+</button>
        </div>
      </div>

      <div className="flex items-center justify-between md:block md:text-right">
        <span className="text-sm text-texto-suave md:hidden">Subtotal</span>
        <span className="font-semibold text-neutral-800">{formatarPreco(item.preco * item.qtd)}</span>
      </div>

      <div className="flex justify-end md:justify-center">
        <button
          type="button"
          onClick={() => {
            remover(chave);
            mostrar("Item removido do carrinho.");
          }}
          aria-label={`Remover ${item.nome} do carrinho`}
          className="rounded-full p-2 text-neutral-400 transition hover:bg-rosa-claro hover:text-rosa-escuro"
          title="Remover"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7Zm3-3h6l1 3H8l1-3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg>
        </button>
      </div>
    </div>
  );
}
