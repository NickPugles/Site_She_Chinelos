import type { Tamanho } from "./catalogo";

export const CHAVE_ARMAZENAMENTO = "carrinhoItens";
export const FRETE = 14.9;
export const FRETE_GRATIS_ACIMA = 99;

export type ItemCarrinho = {
  id: string;
  slug: string;
  nome: string;
  preco: number;
  imagem: string;
  tamanho: Tamanho | null;
  cor: string;
  corHex: string;
  sku: string;
  qtd: number;
};

export type NovoItem = Omit<ItemCarrinho, "qtd"> & { qtd?: number };

export function chaveDoItem(id: string, tamanho: Tamanho | null, cor: string): string {
  return `${id}-${tamanho ?? "unico"}-${cor || "padrao"}`.toLowerCase();
}

export function lerItens(): ItemCarrinho[] {
  if (typeof window === "undefined") return [];

  try {
    const bruto = window.localStorage.getItem(CHAVE_ARMAZENAMENTO);
    if (!bruto) return [];

    const dados: unknown = JSON.parse(bruto);
    if (!Array.isArray(dados)) return [];

    return dados
      .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
      .map((item) => {
        const id = typeof item.id === "string" ? item.id : "";
        const nome = typeof item.nome === "string" ? item.nome : "";
        const preco = typeof item.preco === "number" ? item.preco : NaN;
        if (!id || !nome || !Number.isFinite(preco)) return null;
        const qtdBruta = typeof item.qtd === "number" ? item.qtd : 1;
        return {
          id,
          nome,
          preco,
          imagem: typeof item.imagem === "string" ? item.imagem : "",
          tamanho: typeof item.tamanho === "number" ? (item.tamanho as Tamanho) : null,
          cor: typeof item.cor === "string" ? item.cor : "",
          corHex: typeof item.corHex === "string" ? item.corHex : "#ddd",
          sku: typeof item.sku === "string" ? item.sku : "",
          slug: typeof item.slug === "string" ? item.slug : "",
          qtd: Math.max(1, Math.min(99, Math.floor(qtdBruta))),
        } satisfies ItemCarrinho;
      })
      .filter((item): item is ItemCarrinho => item !== null);
  } catch {
    return [];
  }
}

export function gravarItens(itens: ItemCarrinho[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(itens));
  } catch {
    /* storage bloqueado: segue em memória */
  }
}

export function calcularFrete(subtotal: number): number {
  return subtotal >= FRETE_GRATIS_ACIMA ? 0 : FRETE;
}

export function progressoFreteGratis(subtotal: number): number {
  return Math.min(100, (subtotal / FRETE_GRATIS_ACIMA) * 100);
}
