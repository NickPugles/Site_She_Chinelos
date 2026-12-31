import type { MetadataRoute } from "next";
import { listarProdutos } from "@/lib/produtos";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const BASE = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let produtos: Awaited<ReturnType<typeof listarProdutos>> = [];
  try {
    produtos = await listarProdutos();
  } catch (erro) {
    console.error("[sitemap] falha ao consultar catálogo:", erro);
  }

  return [
    { url: BASE, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/produtos`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    ...produtos.map((p) => ({
      url: `${BASE}/produto/${p.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
