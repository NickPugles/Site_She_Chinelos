export const TAMANHOS = [33, 34, 35, 36, 37, 38, 39, 40, 41] as const;

export type Tamanho = (typeof TAMANHOS)[number];

export type Categoria = "Feminino" | "Infantil";

export type CorProduto = {
  nome: string;
  hex: string;
};

export type Produto = {
  id: string;
  usuarioId: number | null;
  sku: string;
  slug: string;
  nome: string;
  preco: number;
  precoAntigo: number | null;
  imagem: string;
  galeria: string[];
  tag: string | null;
  categoria: Categoria;
  colecao: string;
  avaliacao: number;
  totalAvaliacoes: number;
  maisVendido: boolean;
  lancamento: boolean;
  oferta: boolean;
  descricaoCurta: string;
  descricaoLonga: string;
  materiais: string;
  cores: CorProduto[];
};

export type VarianteProduto = {
  id: number;
  produtoId: string;
  cor: string;
  codigoCor: string;
  tamanho: number;
  sku: string;
  estoque: number;
  preco: number | null;
};

export type ProdutoInicial = {
  id: string;
  sku: string;
  slug: string;
  nome: string;
  precoCentavos: number;
  precoAntigoCentavos: number | null;
  imagem: string;
  galeria: string[];
  tag: string | null;
  categoria: Categoria;
  colecao: string;
  avaliacaoDecimas: number;
  totalAvaliacoes: number;
  maisVendido: boolean;
  lancamento: boolean;
  oferta: boolean;
  descricaoCurta: string;
  descricaoLonga: string;
  materiais: string;
  cores: CorProduto[];
};

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatarPreco(valor: number): string {
  return formatadorMoeda.format(valor);
}

export function parcelamento(valor: number, parcelas = 3): string {
  return `${parcelas}x de ${formatarPreco(valor / parcelas)} sem juros`;
}

export function calcularDesconto(preco: number, precoAntigo: number | null): number | null {
  if (!precoAntigo || precoAntigo <= preco) return null;
  return Math.round(((precoAntigo - preco) / precoAntigo) * 100);
}
