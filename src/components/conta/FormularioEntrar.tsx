"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export function FormularioEntrar() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await authClient.signIn.email({ email: email.trim(), password: senha });
    setCarregando(false);
    if (error) {
      setErro(error.message || "Não foi possível entrar. Verifique seus dados.");
      return;
    }
    router.push("/conta");
    router.refresh();
  }

  return (
    <form onSubmit={entrar} className="space-y-4">
      <div>
        <label htmlFor="entrar-email" className="mb-1 block text-sm font-semibold text-neutral-700">E-mail</label>
        <input id="entrar-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15" />
      </div>
      <div>
        <label htmlFor="entrar-senha" className="mb-1 block text-sm font-semibold text-neutral-700">Senha</label>
        <input id="entrar-senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)}
          className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15" />
      </div>
      {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</p>}
      <button type="submit" disabled={carregando}
        className="w-full rounded-full bg-rosa-escuro py-3.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60">
        {carregando ? "Entrando..." : "Entrar na minha conta"}
      </button>
      <div className="flex flex-wrap justify-between gap-2 pt-2 text-sm">
        <Link href="/conta/cadastrar" className="font-semibold text-rosa-escuro underline underline-offset-4">Criar conta</Link>
        <Link href="/conta/recuperar" className="text-texto-suave underline underline-offset-4">Esqueci minha senha</Link>
      </div>
    </form>
  );
}
