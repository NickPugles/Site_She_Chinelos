"use client";

import Image from "next/image";
import { useSyncExternalStore, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  imagens: string[];
  nome: string;
  url?: string;
};

export function GaleriaProduto({ imagens, nome, url }: Props) {
  const fotos = imagens.length > 0 ? imagens : ["/placeholder.png"];
  const [ativa, setAtiva] = useState(0);
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState(false);
  const link = useSyncExternalStore(
    () => () => {},
    () => window.location.href,
    () => url ?? "",
  );

  function copiarComFallback(texto: string): boolean {
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  async function copiarLink() {
    const endereco = link || window.location.href;
    setErroCopia(false);
    setCopiado(false);

    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(endereco);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = copiarComFallback(endereco);

    if (ok) {
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } else {
      setErroCopia(true);
    }
  }

  const linkWhatsApp = `https://wa.me/?text=${encodeURIComponent(`${nome} — ${link}`)}`;

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-[18px] bg-rosa-claro/40 shadow-card">
        <Image
          key={fotos[ativa]}
          src={fotos[ativa]}
          alt={`${nome} · imagem ${ativa + 1}`}
          fill
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
      </div>

      {fotos.length > 1 && (
        <div className="grid grid-cols-4 gap-3" role="group" aria-label="Fotos do produto">
          {fotos.slice(0, 8).map((foto, i) => (
            <button
              key={`${foto}-${i}`}
              type="button"
              onClick={() => setAtiva(i)}
              aria-label={`Ver imagem ${i + 1} de ${nome}`}
              aria-pressed={ativa === i}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border-2 bg-white transition",
                ativa === i ? "border-rosa-escuro" : "border-rosa-borda/70 hover:border-rosa",
              )}
            >
              <Image src={foto} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-texto-suave">Compartilhar:</span>
          <a
            href={link ? linkWhatsApp : undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-rosa-borda px-3 py-1.5 font-medium text-rosa-escuro transition hover:bg-rosa-claro"
          >
            WhatsApp
          </a>
          <button
            type="button"
            onClick={copiarLink}
            className="rounded-full border border-rosa-borda px-3 py-1.5 font-medium text-rosa-escuro transition hover:bg-rosa-claro"
          >
            {copiado ? "Link copiado!" : "Copiar link"}
          </button>
        </div>
        {erroCopia && (
          <p className="text-texto-suave">
            Copie o link manualmente: <code className="break-all text-rosa-escuro">{link}</code>
          </p>
        )}
      </div>
    </div>
  );
}
