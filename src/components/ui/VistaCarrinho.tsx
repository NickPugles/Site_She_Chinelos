"use client";

import Link from "next/link";
import { calcularFrete } from "@/lib/carrinho";
import { useCarrinho } from "@/lib/carrinho-context";
import { EstadoVazio } from "./EstadoVazio";
import { ResumoCarrinho } from "./ResumoCarrinho";
import { TabelaCarrinho } from "./TabelaCarrinho";

export function VistaCarrinho() {
  const { itens } = useCarrinho();
  const subtotal = itens.reduce((soma, item) => soma + item.preco * item.qtd, 0);
  const frete = calcularFrete(subtotal);

  if (itens.length === 0) {
    return (
      <EstadoVazio
        titulo="Seu carrinho está vazio"
        descricao="Que tal conhecer nossos chinelos personalizados? Cada par é feito para acompanhar o seu estilo."
      />
    );
  }

  return (
    <>
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-rosa-escuro uppercase">Sua seleção</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-neutral-800">Meu carrinho</h1>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TabelaCarrinho />
          <Link href="/produtos" className="mt-4 inline-block text-sm font-medium text-texto-suave transition hover:text-rosa-escuro">
            ← Continuar comprando
          </Link>
        </div>

        <div className="lg:sticky lg:top-36">
          <ResumoCarrinho subtotal={subtotal} frete={frete} comBarraFrete>
            <Link
              href="/checkout"
              className="block w-full rounded-full bg-rosa-escuro py-3.5 text-center text-base font-semibold text-white transition hover:bg-rosa"
            >
              Finalizar compra →
            </Link>
            <p className="mt-3 text-center text-xs text-texto-suave">
              Frete calculado de forma simplificada. Integração com transportadora pendente de configuração.
            </p>
          </ResumoCarrinho>
        </div>
      </div>
    </>
  );
}
