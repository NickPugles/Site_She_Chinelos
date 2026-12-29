"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { validarCPF } from "@/lib/checkout";

export function FormularioCadastro() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (cpf.trim() && !validarCPF(cpf)) {
      setErro("Informe um CPF válido ou deixe em branco para preencher depois.");
      return;
    }
    if (!aceite) {
      setErro("É necessário aceitar a política de privacidade (LGPD).");
      return;
    }
    setCarregando(true);
    const { data, error } = await authClient.signUp.email({
      name: nome.trim(),
      email: email.trim(),
      password: senha,
    });
    setCarregando(false);
    if (error || !data) {
      setErro(error?.message || "Não foi possível criar a conta.");
      return;
    }

    try {
      await fetch("/api/conta/perfil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cpf: cpf.trim(), aceiteLgpd: true }),
      });
    } catch {
      /* perfil complementar pode ser salvo depois na área do cliente */
    }
    router.push("/conta");
    router.refresh();
  }

  return (
    <form onSubmit={cadastrar} className="space-y-4">
      <div>
        <label htmlFor="cad-nome" className="mb-1 block text-sm font-semibold text-neutral-700">Nome completo</label>
        <input id="cad-nome" required minLength={3} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)}
          className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15" />
      </div>
      <div>
        <label htmlFor="cad-email" className="mb-1 block text-sm font-semibold text-neutral-700">E-mail</label>
        <input id="cad-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15" />
      </div>
      <div>
        <label htmlFor="cad-cpf" className="mb-1 block text-sm font-semibold text-neutral-700">CPF <span className="font-normal text-texto-suave">(opcional no cadastro)</span></label>
        <input id="cad-cpf" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" value={cpf} onChange={(e) => setCpf(e.target.value)}
          className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15" />
      </div>
      <div>
        <label htmlFor="cad-senha" className="mb-1 block text-sm font-semibold text-neutral-700">Senha</label>
        <input id="cad-senha" type="password" required minLength={8} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)}
          className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15" />
        <p className="mt-1 text-xs text-texto-suave">Mínimo de 8 caracteres. A senha é armazenada e verificada pelo Neon Auth, nunca em texto puro.</p>
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-neutral-600">
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 accent-rosa-escuro" />
        <span>Aceito a política de privacidade e o tratamento dos meus dados para cadastro e atendimento, conforme a LGPD.</span>
      </label>
      {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</p>}
      <button type="submit" disabled={carregando}
        className="w-full rounded-full bg-rosa-escuro py-3.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60">
        {carregando ? "Criando conta..." : "Criar minha conta"}
      </button>
    </form>
  );
}
