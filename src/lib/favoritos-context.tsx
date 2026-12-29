"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

type FavoritosContexto = {
  ids: string[];
  alternar: (produtoId: string) => void;
  estaCarregando: boolean;
};

const Contexto = createContext<FavoritosContexto>({
  ids: [],
  alternar: () => {},
  estaCarregando: true,
});

const CHAVE = "favoritosShe";

function lerLocal(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const valor = JSON.parse(localStorage.getItem(CHAVE) || "[]");
    return Array.isArray(valor) ? valor.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function gravarLocal(ids: string[]) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(ids));
    window.dispatchEvent(new Event("favoritosAtualizados"));
  } catch {
    /* storage indisponível */
  }
}

export function FavoritosProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [estaCarregando, setEstaCarregando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);

  useEffect(() => {
    let ativo = true;
    Promise.resolve().then(() => {
      if (ativo) setIds(lerLocal());
    });
    fetch("/api/favoritos")
      .then((r) => (r.ok ? r.json() : null))
      .then((dados: { ids?: string[]; autenticado?: boolean } | null) => {
        if (!ativo || !dados) return;
        setAutenticado(Boolean(dados.autenticado));
        if (dados.autenticado && Array.isArray(dados.ids)) {
          setIds(dados.ids);
          gravarLocal(dados.ids);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) setEstaCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const alternar = useCallback(
    (produtoId: string) => {
      setIds((atuais) => {
        const proximo = atuais.includes(produtoId)
          ? atuais.filter((id) => id !== produtoId)
          : [...atuais, produtoId];
        gravarLocal(proximo);
        if (autenticado) {
          fetch("/api/favoritos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: proximo }),
          }).catch(() => {});
        }
        return proximo;
      });
    },
    [autenticado],
  );

  return (
    <Contexto.Provider value={{ ids, alternar, estaCarregando }}>
      {children}
    </Contexto.Provider>
  );
}

export function useFavoritos() {
  return useContext(Contexto);
}
