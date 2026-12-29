import type { Metadata } from "next";
import Link from "next/link";
import { ListaFavoritos } from "@/components/ui/ListaFavoritos";
import { listarProdutos } from "@/lib/produtos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Favoritos | She Chinelos",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const produtos = await listarProdutos();
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <nav className="mb-4 text-sm text-neutral-500">
        <Link href="/" className="hover:text-rosa">Início</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span>Favoritos</span>
      </nav>
      <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Sua seleção</p>
      <h1 className="mt-1 mb-8 font-display text-3xl font-bold text-rosa-escuro">Chinelos favoritos</h1>
      <ListaFavoritos produtos={produtos} />
    </main>
  );
}
