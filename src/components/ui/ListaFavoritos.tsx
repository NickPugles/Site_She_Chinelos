"use client";

import Link from "next/link";
import { CartaoProduto } from "@/components/ui/CartaoProduto";
import { useFavoritos } from "@/lib/favoritos-context";
import type { Produto } from "@/lib/catalogo";
import { useMemo } from "react";

export function ListaFavoritos({ produtos }: { produtos: Produto[] }) {
  const { ids, estaCarregando } = useFavoritos();
  const Selecionados = useMemo(
    () => produtos.filter((p) => ids.includes(p.id)),
    [produtos, ids],
  );

  if (estaCarregando) {
    return <p className="py-10 text-center text-sm text-texto-suave">Carregando favoritos...</p>;
  }

  if (Selecionados.length === 0) {
    return (
      <div className="rounded-2xl border border-rosa-borda bg-white p-12 text-center shadow-card">
        <p className="font-display text-xl font-bold text-rosa-escuro">Sua lista de favoritos está vazia</p>
        <p className="mt-2 text-sm text-texto-suave">Toque no coração dos modelos que você amar para guardá-los aqui.</p>
        <Link href="/produtos" className="mt-5 inline-block rounded-full bg-rosa-escuro px-7 py-3 text-sm font-semibold text-white transition hover:bg-rosa">
          Explorar catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
      {Selecionados.map((p) => (
        <CartaoProduto key={p.id} produto={p} favoritoInicial />
      ))}
    </div>
  );
}
