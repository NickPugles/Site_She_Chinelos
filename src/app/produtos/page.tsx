import type { Metadata } from "next";
import Link from "next/link";
import { CatalogoInterativo } from "@/components/ui/CatalogoInterativo";
import {
  listarColecoes,
  listarCoresDisponiveis,
  listarProdutosFiltrados,
  listarTamanhosPorProduto,
} from "@/lib/produtos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catálogo de chinelos personalizados | She Chinelos",
  description:
    "Explore chinelos femininos e infantis personalizados. Filtre por coleção, cor, numeração, faixa de preço, ofertas e lançamentos.",
};

function texto(valor: string | string[] | undefined): string {
  return typeof valor === "string" ? valor : "";
}

export default async function Page(props: PageProps<"/produtos">) {
  const params = await props.searchParams;
  const busca = texto(params.busca);
  const categoria = texto(params.categoria);
  const colecao = texto(params.colecao);
  const cor = texto(params.cor);
  const ordem = texto(params.ordem);
  const tamanho = Number(texto(params.tamanho)) || undefined;
  const precoMax = Number(texto(params.precoMax)) || undefined;

  const filtros = {
    busca,
    categoria: categoria === "Feminino" || categoria === "Infantil" ? categoria : undefined,
    colecao,
    cor,
    tamanho,
    precoMax,
    ordem,
    promocao: texto(params.promocao) === "1",
    lancamentos: texto(params.lancamentos) === "1",
    maisVendidos: texto(params.maisVendidos) === "1",
  };

  const [produtos, colecoes, cores, tamanhosPorProduto] = await Promise.all([
    listarProdutosFiltrados(filtros),
    listarColecoes(),
    listarCoresDisponiveis(),
    listarTamanhosPorProduto(),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <nav aria-label="breadcrumb" className="mb-4 text-sm text-neutral-500">
        <Link href="/" className="hover:text-rosa">Início</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="font-medium text-neutral-700">Catálogo</span>
      </nav>

      <div className="mb-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Coleção She Chinelos</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-rosa-escuro sm:text-4xl">
          Chinelos para cada momento
        </h1>
        <p className="mt-2 max-w-2xl text-neutral-600">
          Modelos femininos e infantis com personalização inclusa, conforto e estoque atualizado por cor e tamanho.
        </p>
      </div>

      <CatalogoInterativo
        produtos={produtos}
        colecoes={colecoes}
        cores={cores}
        tamanhosPorProduto={tamanhosPorProduto}
        filtrosIniciais={filtros}
      />
    </main>
  );
}
