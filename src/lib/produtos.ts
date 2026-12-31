import "server-only";

import { cache } from "react";
import { bancoDeDados } from "./db";
import type { Categoria, CorProduto, Produto, VarianteProduto } from "./catalogo";

type LinhaProduto = {
  id: string;
  usuario_id: number | string | null;
  sku: string;
  slug: string;
  nome: string;
  preco_centavos: number;
  preco_antigo_centavos: number | null;
  imagem: string;
  galeria: string[] | null;
  tag: string | null;
  categoria: string;
  colecao: string;
  avaliacao_decimas: number;
  total_avaliacoes: number;
  mais_vendido: boolean;
  lancamento: boolean;
  oferta: boolean;
  descricao_curta: string;
  descricao_longa: string;
  materiais: string;
  cores: unknown;
};

type LinhaVariante = {
  id: number | string;
  produto_id: string;
  cor: string;
  codigo_cor: string;
  tamanho: number;
  sku: string;
  estoque: number;
  preco_centavos: number | null;
};

function mapearProduto(linha: LinhaProduto): Produto {
  const cores = Array.isArray(linha.cores)
    ? (linha.cores as CorProduto[]).filter(
        (c) => c && typeof c.nome === "string" && typeof c.hex === "string",
      )
    : [];

  return {
    id: linha.id,
    usuarioId: linha.usuario_id === null ? null : Number(linha.usuario_id),
    sku: linha.sku,
    slug: linha.slug,
    nome: linha.nome,
    preco: linha.preco_centavos / 100,
    precoAntigo:
      linha.preco_antigo_centavos === null ? null : linha.preco_antigo_centavos / 100,
    imagem: linha.imagem,
    galeria:
      linha.galeria && linha.galeria.length > 0 ? linha.galeria : [linha.imagem],
    tag: linha.tag,
    categoria: (linha.categoria === "Infantil" ? "Infantil" : "Feminino") as Categoria,
    colecao: linha.colecao,
    avaliacao: linha.avaliacao_decimas / 10,
    totalAvaliacoes: linha.total_avaliacoes,
    maisVendido: linha.mais_vendido,
    lancamento: linha.lancamento,
    oferta: linha.oferta,
    descricaoCurta: linha.descricao_curta,
    descricaoLonga: linha.descricao_longa,
    materiais: linha.materiais || "",
    cores,
  };
}

function mapearVariante(linha: LinhaVariante): VarianteProduto {
  return {
    id: Number(linha.id),
    produtoId: linha.produto_id,
    cor: linha.cor,
    codigoCor: linha.codigo_cor,
    tamanho: Number(linha.tamanho),
    sku: linha.sku,
    estoque: Number(linha.estoque),
    preco: linha.preco_centavos === null ? null : linha.preco_centavos / 100,
  };
}

const colunasProduto = `
  id, usuario_id, sku, slug, nome, preco_centavos, preco_antigo_centavos,
  imagem, galeria, tag, categoria, colecao, avaliacao_decimas, total_avaliacoes,
  mais_vendido, lancamento, oferta, descricao_curta, descricao_longa, materiais, cores
`;

export const listarProdutos = cache(async (): Promise<Produto[]> => {
  const sql = bancoDeDados();
  const linhas = await sql<LinhaProduto[]>`
    select ${sql.unsafe(colunasProduto)}
    from produtos
    where ativo = true
    order by mais_vendido desc, lancamento desc, id
  `;
  return linhas.map(mapearProduto);
});

export async function buscarProduto(idOuSlug: string): Promise<Produto | null> {
  const sql = bancoDeDados();
  const [linha] = await sql<LinhaProduto[]>`
    select ${sql.unsafe(colunasProduto)}
    from produtos
    where (id = ${idOuSlug} or slug = ${idOuSlug}) and ativo = true
    limit 1
  `;
  return linha ? mapearProduto(linha) : null;
}

export async function listarVariantes(produtoId: string): Promise<VarianteProduto[]> {
  const sql = bancoDeDados();
  const linhas = await sql<LinhaVariante[]>`
    select id, produto_id, cor, codigo_cor, tamanho, sku, estoque, preco_centavos
    from produto_variantes
    where produto_id = ${produtoId}
    order by cor, tamanho
  `;
  return linhas.map(mapearVariante);
}

export async function buscarProdutosPorIds(ids: string[]): Promise<Produto[]> {
  if (ids.length === 0) return [];
  const sql = bancoDeDados();
  const linhas = await sql<LinhaProduto[]>`
    select ${sql.unsafe(colunasProduto)}
    from produtos
    where id = any(${ids}) and ativo = true
  `;
  return linhas.map(mapearProduto);
}

export type FiltrosCatalogo = {
  busca?: string;
  categoria?: string;
  colecao?: string;
  cor?: string;
  tamanho?: number;
  precoMin?: number;
  precoMax?: number;
  ordem?: string;
  promocao?: boolean;
  lancamentos?: boolean;
  maisVendidos?: boolean;
};

export async function listarProdutosFiltrados(
  filtros: FiltrosCatalogo,
): Promise<Produto[]> {
  const produtos = await listarProdutos();
  const busca = filtros.busca?.trim().toLowerCase();

  let resultado = produtos.filter((p) => {
    if (busca) {
      const alvo = `${p.nome} ${p.descricaoCurta} ${p.colecao} ${p.categoria} ${p.sku}`.toLowerCase();
      if (!alvo.includes(busca)) return false;
    }
    if (filtros.categoria && p.categoria !== filtros.categoria) return false;
    if (filtros.colecao && p.colecao !== filtros.colecao) return false;
    if (filtros.cor && !p.cores.some((c) => c.nome === filtros.cor)) return false;
    if (typeof filtros.precoMin === "number" && p.preco < filtros.precoMin) return false;
    if (typeof filtros.precoMax === "number" && p.preco > filtros.precoMax) return false;
    if (filtros.promocao && !p.oferta && p.precoAntigo === null) return false;
    if (filtros.lancamentos && !p.lancamento) return false;
    if (filtros.maisVendidos && !p.maisVendido) return false;
    return true;
  });

  // Filtro por tamanho exige consulta de variantes.
  if (typeof filtros.tamanho === "number") {
    const sql = bancoDeDados();
    const ids = await sql<{ produto_id: string }[]>`
      select distinct v.produto_id from produto_variantes v
      join produtos p on p.id = v.produto_id
      where v.tamanho = ${filtros.tamanho} and v.estoque > 0 and p.ativo = true
    `;
    const permitidos = new Set(ids.map((l) => l.produto_id));
    resultado = resultado.filter((p) => permitidos.has(p.id));
  }

  switch (filtros.ordem) {
    case "menor-preco":
      resultado.sort((a, b) => a.preco - b.preco);
      break;
    case "maior-preco":
      resultado.sort((a, b) => b.preco - a.preco);
      break;
    case "lancamentos":
      resultado.sort((a, b) => Number(b.lancamento) - Number(a.lancamento) || a.nome.localeCompare(b.nome));
      break;
    case "mais-vendidos":
      resultado.sort((a, b) => Number(b.maisVendido) - Number(a.maisVendido) || b.totalAvaliacoes - a.totalAvaliacoes);
      break;
    default:
      resultado.sort((a, b) => Number(b.maisVendido) - Number(a.maisVendido) || Number(b.lancamento) - Number(a.lancamento));
  }

  return resultado;
}

export async function listarColecoes(): Promise<string[]> {
  const produtos = await listarProdutos();
  return [...new Set(produtos.map((p) => p.colecao))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export async function listarTamanhosPorProduto(): Promise<Record<string, number[]>> {
  const sql = bancoDeDados();
  const linhas = await sql<{ produto_id: string; tamanho: number }[]>`
    select distinct v.produto_id, v.tamanho
    from produto_variantes v join produtos p on p.id = v.produto_id
    where v.estoque > 0 and p.ativo = true
  `;
  const mapa: Record<string, number[]> = {};
  for (const linha of linhas) {
    (mapa[linha.produto_id] ??= []).push(Number(linha.tamanho));
  }
  for (const lista of Object.values(mapa)) lista.sort((a, b) => a - b);
  return mapa;
}

export async function listarCoresDisponiveis(): Promise<CorProduto[]> {
  const produtos = await listarProdutos();
  const mapa = new Map<string, CorProduto>();
  for (const p of produtos) {
    for (const c of p.cores) {
      if (!mapa.has(c.nome)) mapa.set(c.nome, c);
    }
  }
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
