import { FRETE_GRATIS_ACIMA, progressoFreteGratis } from "@/lib/carrinho";
import { formatarPreco } from "@/lib/catalogo";

type BarraFreteProps = {
  subtotal: number;
  frete: number;
};

export function BarraFrete({ subtotal, frete }: BarraFreteProps) {
  return (
    <div className="mb-5 rounded-xl bg-rosa-claro/60 p-4">
      <p className="mb-2 text-sm text-neutral-700">
        {frete === 0 ? (
          <span className="font-medium text-rosa-escuro">Você ganhou frete grátis!</span>
        ) : (
          <>
            Faltam <span className="font-semibold text-rosa-escuro">{formatarPreco(FRETE_GRATIS_ACIMA - subtotal)}</span> para ganhar frete grátis.
          </>
        )}
      </p>

      <div
        role="progressbar"
        aria-label="Progresso para frete grátis"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progressoFreteGratis(subtotal))}
        className="h-2 overflow-hidden rounded-full bg-white"
      >
        <div
          className="h-full rounded-full bg-rosa transition-[width] duration-300"
          style={{ width: `${progressoFreteGratis(subtotal)}%` }}
        />
      </div>
    </div>
  );
}
