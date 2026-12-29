"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export function LoginAdmin({ emailAtual }: { emailAtual?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [saindo, setSaindo] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await authClient.signIn.email({
      email: email.trim(),
      password: senha,
    });
    setCarregando(false);
    if (error) {
      setErro(error.message || "Não foi possível entrar. Verifique as credenciais do administrador.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  async function sairContaAtual() {
    setSaindo(true);
    await authClient.signOut();
    setSaindo(false);
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md items-center px-4 py-14">
      <div className="w-full rounded-[20px] border border-rosa-borda/70 bg-white p-7 shadow-card sm:p-9">
        <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">She Chinelos · Acesso restrito</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">Login do administrador</h1>
        <p className="mt-2 text-sm text-texto-suave">
          Entre com as credenciais da equipe administrativa para gerenciar pedidos, produtos e estoque.
          Este acesso é independente do login de cliente.
        </p>

        {emailAtual && (
          <div className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 ring-1 ring-amber-200">
            <p>
              Sessão atual: <strong>{emailAtual}</strong> (sem permissão administrativa).
              Informe o e-mail e a senha do administrador para entrar no painel.
            </p>
            <button
              type="button"
              onClick={sairContaAtual}
              disabled={saindo}
              className="mt-2 font-semibold underline underline-offset-2 disabled:opacity-60"
            >
              {saindo ? "Saindo..." : "Sair desta conta antes"}
            </button>
          </div>
        )}

        <form onSubmit={entrar} className="mt-7 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-sm font-semibold text-neutral-700">
              E-mail do administrador
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15"
            />
          </div>
          <div>
            <label htmlFor="admin-senha" className="mb-1 block text-sm font-semibold text-neutral-700">
              Senha
            </label>
            <input
              id="admin-senha"
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15"
            />
          </div>
          {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</p>}
          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-full bg-rosa-escuro py-3.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60"
          >
            {carregando ? "Entrando..." : "Entrar no painel administrativo"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-texto-suave">
          <Link href="/" className="underline underline-offset-2 hover:text-rosa-escuro">Voltar à loja</Link>
        </p>
      </div>
    </main>
  );
}
