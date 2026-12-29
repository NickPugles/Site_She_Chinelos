import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioCadastro } from "@/components/conta/FormularioCadastro";
import { obterSessao } from "@/lib/auth/sessao";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Criar conta | She Chinelos",
  robots: { index: false, follow: false },
};

export default async function Page() {
  if (await obterSessao()) redirect("/conta");

  return (
    <main className="mx-auto w-full max-w-md px-4 py-14">
      <nav className="mb-6 text-sm text-neutral-500">
        <Link href="/" className="hover:text-rosa">Início</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <Link href="/conta/entrar" className="hover:text-rosa">Entrar</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span>Criar conta</span>
      </nav>
      <div className="rounded-[20px] border border-rosa-borda/70 bg-white p-7 shadow-card sm:p-9">
        <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Área do cliente</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">Crie sua conta</h1>
        <p className="mt-2 text-sm text-texto-suave">Acompanhe seus pedidos, salve endereços e seus chinelos favoritos.</p>
        <div className="mt-7">
          <FormularioCadastro />
        </div>
      </div>
    </main>
  );
}
