"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export function FormularioRecuperar() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function recuperar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await authClient.requestPasswordReset({
      email: email.trim(),
      redirectTo: `${window.location.origin}/conta/entrar`,
    });
    setCarregando(false);
    if (error) {
      setErro(error.message || "Não foi possível solicitar a recuperação.");
      return;
    }
    setEnviado(true);
  }

  if (enviado) {
    return (
      <p role="status" className="rounded-xl bg-rosa-claro px-4 py-4 text-sm text-rosa-escuro">
        Se houver uma conta com esse e-mail, enviaremos as instruções de redefinição de senha. Verifique sua caixa de entrada e o spam.
      </p>
    );
  }

  return (
    <form onSubmit={recuperar} className="space-y-4">
      <div>
        <label htmlFor="rec-email" className="mb-1 block text-sm font-semibold text-neutral-700">E-mail cadastrado</label>
        <input id="rec-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-rosa-borda bg-white px-4 py-3 text-sm outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/15" />
      </div>
      {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</p>}
      <button type="submit" disabled={carregando}
        className="w-full rounded-full bg-rosa-escuro py-3.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60">
        {carregando ? "Enviando..." : "Enviar link de recuperação"}
      </button>
    </form>
  );
}
