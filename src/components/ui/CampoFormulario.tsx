import type { CampoCheckout, DadosCheckout } from "@/lib/checkout";
import { cn } from "@/lib/utils";

type CampoFormularioProps = CampoCheckout & {
  valores: DadosCheckout;
  erros: Record<string, string>;
  aoAlterar: (id: string, valor: string) => void;
  aoSair?: (id: string) => void;
};

export function CampoFormulario({
  id,
  rotulo,
  tipo = "text",
  placeholder,
  autoComplete,
  maxLength,
  maiusculas,
  classe,
  inputMode,
  valores,
  erros,
  aoAlterar,
  aoSair,
}: CampoFormularioProps) {
  const erro = erros[id];

  return (
    <div className={classe}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-neutral-700">
        {rotulo}
      </label>
      <input
        id={id}
        name={id}
        type={tipo}
        inputMode={inputMode}
        value={valores[id] ?? ""}
        onChange={(evento) => aoAlterar(id, evento.target.value)}
        onBlur={aoSair ? () => aoSair(id) : undefined}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-invalid={Boolean(erro)}
        className={cn(
          "w-full rounded-xl border bg-white px-4 py-2.5 text-sm outline-none transition focus:ring-2",
          erro ? "border-red-400 focus:ring-red-100" : "border-rosa-borda focus:border-rosa focus:ring-rosa/10",
          maiusculas && "uppercase",
        )}
      />
      {erro && <p className="mt-1 text-xs text-red-600">{erro}</p>}
    </div>
  );
}
