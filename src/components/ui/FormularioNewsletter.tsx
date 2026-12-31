"use client";

import { useState } from "react";

export function FormularioNewsletter() {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"inicial" | "enviando" | "ok" | "erro">("inicial");
  const [mensagem, setMensagem] = useState("");

  async function inscrever(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    setMensagem("");
    try {
      const resposta = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const dados = (await resposta.json()) as { ok?: boolean; erro?: string };
      if (!resposta.ok || !dados.ok) {
        setEstado("erro");
        setMensagem(dados.erro ?? "Não foi possível concluir a inscrição.");
        return;
      }
      setEstado("ok");
      setMensagem("Inscrição confirmada! Você receberá novidades e ofertas.");
      setEmail("");
    } catch {
      setEstado("erro");
      setMensagem("Erro de conexão. Tente novamente.");
    }
  }

  return (
    <form onSubmit={inscrever} className="mx-auto mt-6 flex max-w-lg flex-col gap-3 sm:flex-row">
      <label className="sr-only" htmlFor="newsletter-email">Seu e-mail</label>
      <input
        id="newsletter-email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Digite seu melhor e-mail"
        className="flex-1 rounded-full border border-rosa-borda bg-white px-5 py-3 text-sm text-neutral-800 outline-none focus:border-rosa focus:ring-2 focus:ring-rosa/20"
      />
      <button
        type="submit"
        disabled={estado === "enviando"}
        className="rounded-full bg-rosa-escuro px-7 py-3 text-sm font-semibold text-white transition hover:bg-rosa disabled:opacity-60"
      >
        {estado === "enviando" ? "Enviando..." : "Quero receber"}
      </button>
      {mensagem && (
        <p role="status" className={`w-full text-sm ${estado === "erro" ? "text-red-700" : "text-rosa-escuro"}`}>
          {mensagem}
        </p>
      )}
    </form>
  );
}
