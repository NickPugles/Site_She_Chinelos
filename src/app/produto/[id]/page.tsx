import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { CartaoProduto } from "@/components/ui/CartaoProduto";
import { ComprarProduto } from "@/components/ui/ComprarProduto";
import { GaleriaProduto } from "@/components/ui/GaleriaProduto";
import { formatarPreco } from "@/lib/catalogo";
import { buscarProduto, listarProdutos, listarVariantes } from "@/lib/produtos";

export const dynamic = "force-dynamic";

export async function generateMetadata(
  props: PageProps<"/produto/[id]">,
): Promise<Metadata> {
  const { id } = await props.params;
  const produto = await buscarProduto(id);

  if (!produto) {
    return { title: "Produto não encontrado | She Chinelos" };
  }

  return {
    title: `${produto.nome} | She Chinelos`,
    description: produto.descricaoCurta,
    alternates: { canonical: `/produto/${produto.slug}` },
    openGraph: {
      title: `${produto.nome} | She Chinelos`,
      description: produto.descricaoCurta,
      images: [{ url: produto.galeria[0] ?? produto.imagem, alt: produto.nome }],
    },
  };
}

export default async function Page(props: PageProps<"/produto/[id]">) {
  const { id } = await props.params;
  const produto = await buscarProduto(id);
  if (!produto) notFound();
  if (id !== produto.slug) permanentRedirect(`/produto/${produto.slug}`);

  const [variantes, todos] = await Promise.all([
    listarVariantes(produto.id),
    listarProdutos(),
  ]);
  const relacionados = todos
    .filter((p) => p.id !== produto.id && (p.categoria === produto.categoria || p.colecao === produto.colecao))
    .slice(0, 4);

  const disponiveis = variantes.filter((v) => v.estoque > 0);
  const precoMinimo = disponiveis.length
    ? Math.min(...disponiveis.map((v) => v.preco ?? produto.preco))
    : produto.preco;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: produto.nome,
    sku: produto.sku,
    description: produto.descricaoLonga,
    image: produto.galeria,
    brand: { "@type": "Brand", name: "She Chinelos" },
    offers: {
      "@type": "Offer",
      priceCurrency: "BRL",
      price: precoMinimo.toFixed(2),
      availability: disponiveis.length
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `/produto/${produto.slug}`,
    },
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav aria-label="breadcrumb">
        <ol className="mb-6 flex flex-wrap gap-2 text-sm text-neutral-500">
          <li>
            <Link href="/" className="transition-colors hover:text-rosa">
              Início
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/produtos" className="transition-colors hover:text-rosa">
              Catálogo
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/produtos?categoria=${produto.categoria}`} className="transition-colors hover:text-rosa">
              {produto.categoria}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-neutral-700">
            {produto.nome}
          </li>
        </ol>
      </nav>

      <div className="grid items-start gap-10 md:grid-cols-2">
        <GaleriaProduto imagens={produto.galeria} nome={produto.nome} />

        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-rosa-claro px-3 py-1 text-xs font-semibold tracking-wide text-rosa-escuro uppercase">
              {produto.categoria} · {produto.colecao}
            </span>
            {produto.tag && (
              <span className="rounded-full bg-rosa px-3 py-1 text-xs font-semibold text-white">
                {produto.tag}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-bold text-rosa-escuro sm:text-4xl">
            {produto.nome}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">SKU {produto.sku}</p>

          <p className="mt-4 text-2xl font-bold text-rosa">
            {formatarPreco(produto.preco)}
          </p>
          {produto.precoAntigo !== null && (
            <p className="text-sm text-neutral-500">
              De <s>{formatarPreco(produto.precoAntigo)}</s> · economize{" "}
              {formatarPreco(produto.precoAntigo - produto.preco)}
            </p>
          )}

          <p className="mt-4 leading-relaxed text-neutral-600">
            {produto.descricaoLonga}
          </p>

          <ComprarProduto produto={produto} variantes={variantes} />

          <ul className="mt-6 grid gap-2 rounded-2xl bg-creme p-4 text-sm text-neutral-700">
            <li>✓ Frete grátis acima de R$ 99,00</li>
            <li>✓ Troca fácil em até 30 dias</li>
            <li>✓ Personalização inclusa</li>
            <li>✓ Dados protegidos conforme a LGPD</li>
          </ul>
        </div>
      </div>

      <section className="mt-14 grid gap-6 md:grid-cols-2" aria-label="Informações do produto">
        <div className="rounded-[18px] border border-rosa-borda/70 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-rosa-escuro">Materiais e cuidados</h2>
          <p className="mt-3 leading-relaxed text-neutral-600">
            {produto.materiais || "Base em EVA leve e macio, tiras confortáveis e acabamento personalizado. Limpe com pano úmido e sabão neutro."}
          </p>
        </div>
        <div id="guia-tamanhos" className="rounded-[18px] border border-rosa-borda/70 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-rosa-escuro">Guia de tamanhos</h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            Numeração brasileira (33 a 41 para Feminino, 33 a 38 para Infantil). Entre dois tamanhos? Escolha o maior para mais conforto.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-rosa-escuro">
                <tr>
                  <th className="py-2 pe-4">Tamanho</th>
                  <th className="py-2 pe-4">Comprimento aproximado do pé</th>
                </tr>
              </thead>
              <tbody className="text-neutral-600">
                {[[33, "21,5 cm"], [34, "22,0 cm"], [35, "22,8 cm"], [36, "23,5 cm"], [37, "24,2 cm"], [38, "25,0 cm"], [39, "25,7 cm"], [40, "26,4 cm"], [41, "27,1 cm"]].map(([t, cm]) => (
                  <tr key={t} className="border-t border-rosa-borda/50">
                    <td className="py-1.5 pe-4 font-medium">{t}</td>
                    <td className="py-1.5">{cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {relacionados.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Você também pode gostar</p>
              <h2 className="mt-1 text-2xl font-bold text-rosa-escuro">Combina com seu escolhido</h2>
            </div>
            <Link href="/produtos" className="text-sm font-semibold text-rosa-escuro underline underline-offset-4">
              Ver catálogo
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-6">
            {relacionados.map((p) => (
              <CartaoProduto key={p.id} produto={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
