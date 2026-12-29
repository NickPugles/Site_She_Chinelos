import type { ReactNode } from "react";
import { formatarPreco } from "@/lib/catalogo";
import { BarraFrete } from "./BarraFrete";

type ResumoCarrinhoProps = {
  subtotal: number;
  frete: number;
  desconto?: number;
  titulo?: string;
  comBarraFrete?: boolean;
  children?: ReactNode;
};

export function ResumoCarrinho({
  subtotal,
  frete,
  desconto = 0,
  titulo = "Resumo do pedido",
  comBarraFrete = false,
  children,
}: ResumoCarrinhoProps) {
  return (
    <div className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
      <h2 className="mb-4 font-display text-2xl font-bold text-neutral-800">{titulo}</h2>

      {comBarraFrete && <BarraFrete subtotal={subtotal} frete={frete} />}

      <div className="space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-texto-suave">Subtotal</span>
          <span className="font-medium text-neutral-800">{formatarPreco(subtotal)}</span>
        </div>
        {desconto > 0 && (
          <div className="flex justify-between gap-4 text-rosa-escuro">
            <span>Desconto</span>
            <span className="font-semibold">− {formatarPreco(desconto)}</span>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <span className="text-texto-suave">Frete</span>
          <span className="font-medium text-neutral-800">{frete === 0 ? "Grátis" : formatarPreco(frete)}</span>
        </div>
      </div>

      <div className="my-4 border-t border-rosa-borda/70" />

      <div className="mb-5 flex items-end justify-between gap-4">
        <span className="text-base font-semibold text-neutral-800">Total</span>
        <span className="text-2xl font-bold text-rosa-escuro">{formatarPreco(Math.max(0, subtotal - desconto + frete))}</span>
      </div>

      {children}
    </div>
  );
}
