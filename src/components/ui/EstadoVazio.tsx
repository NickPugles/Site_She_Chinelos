import Link from "next/link";

type EstadoVazioProps = {
  titulo: string;
  descricao: string;
  textoBotao?: string;
};

export function EstadoVazio({
  titulo,
  descricao,
  textoBotao = "Ver produtos",
}: EstadoVazioProps) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-rosa-borda/70 bg-white px-6 py-16 text-center shadow-card">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-rosa-claro text-3xl" aria-hidden="true">
        ✦
      </div>
      <h1 className="mb-3 font-display text-3xl font-bold text-rosa-escuro">{titulo}</h1>
      <p className="mb-7 text-texto-suave">{descricao}</p>
      <Link
        href="/produtos"
        className="inline-block rounded-full bg-rosa-escuro px-8 py-3 font-semibold text-white transition hover:bg-rosa"
      >
        {textoBotao}
      </Link>
    </div>
  );
}
