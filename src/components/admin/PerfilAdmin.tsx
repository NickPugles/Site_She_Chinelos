"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

type Props = {
  sessao: {
    nome: string;
    email: string;
    papel: string;
    neonUserId: string;
  };
};

export function PerfilAdmin({ sessao }: Props) {
  const router = useRouter();
  const [nome, setNome] = useState(sessao.nome);
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");

  const [salvandoNome, setSalvandoNome] = useState(false);
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [msgNome, setMsgNome] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [msgSenha, setMsgSenha] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  async function salvarNome(e: React.FormEvent) {
    e.preventDefault();
    const valor = nome.trim();
    if (valor.length < 2) {
      setMsgNome({ tipo: "erro", texto: "Informe um nome com pelo menos 2 caracteres." });
      return;
    }
    setSalvandoNome(true);
    setMsgNome(null);
    try {
      const { error } = await authClient.updateUser({ name: valor });
      if (error) {
        setMsgNome({ tipo: "erro", texto: error.message || "Não foi possível atualizar o nome." });
        return;
      }
      // Sincroniza o nome também no banco local (tabela usuarios).
      await fetch("/api/conta/perfil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: valor }),
      }).catch(() => {});
      setMsgNome({ tipo: "ok", texto: "Nome atualizado com sucesso." });
      router.refresh();
    } catch {
      setMsgNome({ tipo: "erro", texto: "Falha de conexão ao atualizar o nome." });
    } finally {
      setSalvandoNome(false);
    }
  }

  async function trocarSenha(e: React.FormEvent) {
    e.preventDefault();
    setMsgSenha(null);
    if (novaSenha.length < 8) {
      setMsgSenha({ tipo: "erro", texto: "A nova senha deve ter pelo menos 8 caracteres." });
      return;
    }
    if (novaSenha !== confirmacao) {
      setMsgSenha({ tipo: "erro", texto: "A confirmação não confere com a nova senha." });
      return;
    }
    setSalvandoSenha(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: senhaAtual,
        newPassword: novaSenha,
        revokeOtherSessions: true,
      });
      if (error) {
        setMsgSenha({ tipo: "erro", texto: error.message || "Não foi possível alterar a senha. Confira a senha atual." });
        return;
      }
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmacao("");
      setMsgSenha({ tipo: "ok", texto: "Senha alterada com sucesso." });
    } catch {
      setMsgSenha({ tipo: "erro", texto: "Falha de conexão ao alterar a senha." });
    } finally {
      setSalvandoSenha(false);
    }
  }

  async function sair() {
    await authClient.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  const papelLabel = sessao.papel === "admin" ? "Administrador" : sessao.papel === "gerente" ? "Gerente" : sessao.papel;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Conta administrativa</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-rosa-escuro">Meu perfil</h2>
        <p className="mt-1 text-sm text-texto-suave">Gerencie seus dados de acesso ao painel.</p>
      </div>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h3 className="font-display text-lg font-bold text-rosa-escuro">Dados da conta</h3>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold tracking-wide text-texto-suave uppercase">E-mail de acesso</dt>
            <dd className="mt-1 font-medium text-neutral-800">{sessao.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wide text-texto-suave uppercase">Papel</dt>
            <dd className="mt-1">
              <span className="inline-flex rounded-full bg-rosa-claro px-3 py-1 text-xs font-semibold text-rosa-escuro">
                {papelLabel}
              </span>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold tracking-wide text-texto-suave uppercase">ID da conta (Neon Auth)</dt>
            <dd className="mt-1 break-all font-mono text-xs text-neutral-500">{sessao.neonUserId}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h3 className="font-display text-lg font-bold text-rosa-escuro">Nome de exibição</h3>
        <p className="mt-1 text-sm text-texto-suave">Como seu nome aparece no painel.</p>
        <form onSubmit={salvarNome} className="mt-4 flex max-w-md flex-col gap-3">
          <label>
            <span className="mb-1 block text-xs font-semibold text-neutral-700">Nome</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              minLength={2}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3.5 py-2.5 text-sm outline-none focus:border-rosa focus:bg-white"
            />
          </label>
          {msgNome && (
            <p role="status" className={msgNome.tipo === "erro" ? "text-sm text-red-700" : "text-sm text-rosa-escuro"}>
              {msgNome.texto}
            </p>
          )}
          <div>
            <button
              type="submit"
              disabled={salvandoNome}
              className="rounded-full bg-rosa-escuro px-6 py-2.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60"
            >
              {salvandoNome ? "Salvando..." : "Salvar nome"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h3 className="font-display text-lg font-bold text-rosa-escuro">Alterar senha</h3>
        <p className="mt-1 text-sm text-texto-suave">Use uma senha forte com pelo menos 8 caracteres.</p>
        <form onSubmit={trocarSenha} className="mt-4 grid max-w-md gap-3">
          <label>
            <span className="mb-1 block text-xs font-semibold text-neutral-700">Senha atual</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3.5 py-2.5 text-sm outline-none focus:border-rosa focus:bg-white"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-neutral-700">Nova senha</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3.5 py-2.5 text-sm outline-none focus:border-rosa focus:bg-white"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-neutral-700">Confirmar nova senha</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3.5 py-2.5 text-sm outline-none focus:border-rosa focus:bg-white"
            />
          </label>
          {msgSenha && (
            <p role="status" className={msgSenha.tipo === "erro" ? "text-sm text-red-700" : "text-sm text-rosa-escuro"}>
              {msgSenha.texto}
            </p>
          )}
          <div>
            <button
              type="submit"
              disabled={salvandoSenha}
              className="rounded-full bg-rosa-escuro px-6 py-2.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60"
            >
              {salvandoSenha ? "Alterando..." : "Alterar senha"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h3 className="font-display text-lg font-bold text-rosa-escuro">Sessão</h3>
        <p className="mt-1 text-sm text-texto-suave">Encerre o acesso neste dispositivo.</p>
        <button
          type="button"
          onClick={sair}
          className="mt-4 rounded-full border border-rosa-escuro px-6 py-2.5 text-sm font-semibold text-rosa-escuro transition hover:bg-rosa-claro"
        >
          Sair do painel
        </button>
      </section>
    </div>
  );
}
