import type { Metadata } from "next";
import Link from "next/link";
import { FormularioRecuperar } from "@/components/conta/FormularioRecuperar";

export const metadata: Metadata = {
  title: "Recuperar senha | She Chinelos",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-14">
      <nav className="mb-6 text-sm text-neutral-500">
        <Link href="/" className="hover:text-rosa">Início</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <Link href="/conta/entrar" className="hover:text-rosa">Entrar</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span>Recuperar senha</span>
      </nav>
      <div className="rounded-[20px] border border-rosa-borda/70 bg-white p-7 shadow-card sm:p-9">
        <h1 className="font-display text-3xl font-bold text-rosa-escuro">Recuperar senha</h1>
        <p className="mt-2 text-sm text-texto-suave">Informe seu e-mail para receber um link seguro de redefinição.</p>
        <div className="mt-7">
          <FormularioRecuperar />
        </div>
      </div>
    </main>
  );
}
