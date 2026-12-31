"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProdutoAdmin } from "@/lib/admin";
import { formatarPreco } from "@/lib/catalogo";
import { cn } from "@/lib/utils";

type FormProduto = {
  id: string;
  sku: string;
  slug: string;
  nome: string;
  preco: string;
  precoAntigo: string;
  imagem: string;
  galeria: string;
  tag: string;
  categoria: "Feminino" | "Infantil";
  colecao: string;
  maisVendido: boolean;
  lancamento: boolean;
  oferta: boolean;
  descricaoCurta: string;
  descricaoLonga: string;
  materiais: string;
  cores: { nome: string; hex: string }[];
  tamanhos: number[];
  ativo: boolean;
};

const TAMANHOS = [33, 34, 35, 36, 37, 38, 39, 40, 41];

function vazio(): FormProduto {
  return {
    id: "", sku: "", slug: "", nome: "", preco: "", precoAntigo: "", imagem: "/imagens/chinelo-1.jpg",
    galeria: "", tag: "", categoria: "Feminino", colecao: "", maisVendido: false,
    lancamento: false, oferta: false, descricaoCurta: "", descricaoLonga: "", materiais: "",
    cores: [{ nome: "", hex: "#e87aa8" }], tamanhos: [33, 34, 35, 36, 37, 38], ativo: true,
  };
}

function deProduto(p: ProdutoAdmin): FormProduto {
  return {
    id: p.id, sku: p.sku, slug: p.slug, nome: p.nome, preco: String(p.preco),
    precoAntigo: p.precoAntigo === null ? "" : String(p.precoAntigo),
    imagem: p.imagem, galeria: p.galeria.join("\n"), tag: p.tag ?? "",
    categoria: p.categoria === "Infantil" ? "Infantil" : "Feminino",
    colecao: p.colecao, maisVendido: p.maisVendido, lancamento: p.lancamento,
    oferta: p.oferta, descricaoCurta: p.descricaoCurta, descricaoLonga: p.descricaoLonga,
    materiais: p.materiais, cores: p.cores.length ? p.cores : [{ nome: "", hex: "#e87aa8" }],
    tamanhos: p.tamanhos.length ? p.tamanhos : [33, 34, 35, 36], ativo: p.ativo,
  };
}

export function GerenciarProdutos({ produtosIniciais }: { produtosIniciais: ProdutoAdmin[] }) {
  const router = useRouter();
  const [produtos, setProdutos] = useState(produtosIniciais);
  const [form, setForm] = useState<FormProduto>(vazio);
  const [editando, setEditando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);

  function atualizar<K extends keyof FormProduto>(chave: K, valor: FormProduto[K]) {
    setForm((f) => ({ ...f, [chave]: valor }));
  }

  function alternarTamanho(t: number) {
    setForm((f) => ({
      ...f,
      tamanhos: f.tamanhos.includes(t) ? f.tamanhos.filter((x) => x !== t) : [...f.tamanhos, t].sort((a, b) => a - b),
    }));
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setMensagem(null);
    const corpo = {
      ...form,
      preco: Number(form.preco.replace(",", ".")),
      precoAntigo: form.precoAntigo.trim() ? Number(form.precoAntigo.replace(",", ".")) : null,
      galeria: form.galeria.split("\n").map((s) => s.trim()).filter(Boolean),
      cores: form.cores.filter((c) => c.nome.trim()),
    };
    const resp = await fetch("/api/admin/produtos", {
      method: editando ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
    const dados = (await resp.json()) as { ok?: boolean; erro?: string; erros?: Record<string, string> };
    setSalvando(false);
    if (!resp.ok || !dados.ok) {
      setMensagem({ tipo: "erro", texto: dados.erros ? Object.values(dados.erros).join(" ") : (dados.erro ?? "Erro ao salvar.") });
      return;
    }
    setMensagem({ tipo: "ok", texto: editando ? "Produto atualizado." : "Produto criado com variantes de estoque." });
    const lista = await fetch("/api/admin/produtos").then((r) => r.json()) as { produtos: ProdutoAdmin[] };
    setProdutos(lista.produtos);
    setForm(vazio());
    setEditando(false);
    router.refresh();
  }

  async function alternarAtivo(p: ProdutoAdmin) {
    const resp = await fetch("/api/admin/produtos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, ativo: !p.ativo }),
    });
    if (resp.ok) {
      setProdutos((atuais) => atuais.map((x) => (x.id === p.id ? { ...x, ativo: !x.ativo } : x)));
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-bold text-rosa-escuro">{editando ? `Editar ${form.id}` : "Cadastrar novo produto"}</h2>
        <p className="mt-1 text-xs text-texto-suave">
          Ao salvar, as combinações de cor e tamanho sem variante são criadas com estoque 0; ajuste as quantidades na aba de estoque.
        </p>
        {mensagem && (
          <p role="status" className={cn("mt-4 rounded-xl px-4 py-3 text-sm", mensagem.tipo === "erro" ? "bg-red-50 text-red-700" : "bg-rosa-claro text-rosa-escuro")}>
            {mensagem.texto}
          </p>
        )}
        <form onSubmit={salvar} className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-12">
          <label className="col-span-1 sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">ID interno</span>
            <input required disabled={editando} value={form.id} onChange={(e) => atualizar("id", e.target.value.toLowerCase())}
              placeholder="p9" className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm disabled:opacity-60" />
          </label>
          <label className="col-span-1 sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">SKU</span>
            <input required value={form.sku} onChange={(e) => atualizar("sku", e.target.value.toUpperCase())} placeholder="SC-P9"
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-6">
            <span className="mb-1 block text-xs font-semibold">Nome</span>
            <input required value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-12">
            <span className="mb-1 block text-xs font-semibold">Slug da URL (opcional — gerado pelo nome se vazio)</span>
            <input value={form.slug} onChange={(e) => atualizar("slug", e.target.value.toLowerCase())}
              placeholder="chinelo-personalizado-verao" className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-1 sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">Preço (R$)</span>
            <input required inputMode="decimal" value={form.preco} onChange={(e) => atualizar("preco", e.target.value)} placeholder="39.90"
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-1 sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">Preço original (opcional)</span>
            <input inputMode="decimal" value={form.precoAntigo} onChange={(e) => atualizar("precoAntigo", e.target.value)} placeholder="49.90"
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">Categoria</span>
            <select value={form.categoria} onChange={(e) => atualizar("categoria", e.target.value as FormProduto["categoria"])}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm">
              <option value="Feminino">Feminino</option>
              <option value="Infantil">Infantil</option>
            </select>
          </label>
          <label className="col-span-2 sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">Coleção</span>
            <input required value={form.colecao} onChange={(e) => atualizar("colecao", e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-3">
            <span className="mb-1 block text-xs font-semibold">Etiqueta (opcional)</span>
            <input value={form.tag} onChange={(e) => atualizar("tag", e.target.value)} placeholder="Novo" className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-9">
            <span className="mb-1 block text-xs font-semibold">Imagem principal (caminho local ou https://)</span>
            <input required value={form.imagem} onChange={(e) => atualizar("imagem", e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-12">
            <span className="mb-1 block text-xs font-semibold">Galeria (uma URL por linha)</span>
            <textarea rows={2} value={form.galeria} onChange={(e) => atualizar("galeria", e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-12">
            <span className="mb-1 block text-xs font-semibold">Descrição curta</span>
            <input required value={form.descricaoCurta} onChange={(e) => atualizar("descricaoCurta", e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-12">
            <span className="mb-1 block text-xs font-semibold">Descrição completa</span>
            <textarea required rows={2} value={form.descricaoLonga} onChange={(e) => atualizar("descricaoLonga", e.target.value)}
              className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2 text-sm" />
          </label>
          <label className="col-span-2 sm:col-span-12">
            <span className="mb-1 block text-xs font-semibold">Materiais e cuidados</span>
            <input value={form.materiais} onChange={(e) => atualizar("materiais", e.target.value)} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
          </label>

          <div className="col-span-2 sm:col-span-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">Cores (nome + hexadecimal)</span>
              <button type="button" onClick={() => atualizar("cores", [...form.cores, { nome: "", hex: "#e87aa8" }])}
                className="text-xs font-semibold text-rosa-escuro underline">+ Cor</button>
            </div>
            <div className="space-y-2">
              {form.cores.map((cor, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input value={cor.nome} placeholder="Nome da cor" onChange={(e) => {
                    const lista = [...form.cores]; lista[i] = { ...lista[i], nome: e.target.value }; atualizar("cores", lista);
                  }} className="min-w-0 flex-1 rounded-xl border border-rosa-borda bg-creme px-3 py-2 text-sm" />
                  <input type="color" value={cor.hex} onChange={(e) => {
                    const lista = [...form.cores]; lista[i] = { ...lista[i], hex: e.target.value }; atualizar("cores", lista);
                  }} className="h-10 w-12 cursor-pointer rounded-lg border border-rosa-borda bg-white" />
                  {form.cores.length > 1 && (
                    <button type="button" onClick={() => atualizar("cores", form.cores.filter((_, x) => x !== i))} className="text-red-700" aria-label="Remover cor">×</button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-6">
            <span className="mb-2 block text-xs font-semibold">Numeração</span>
            <div className="flex flex-wrap gap-2">
              {TAMANHOS.map((t) => (
                <button key={t} type="button" onClick={() => alternarTamanho(t)}
                  className={cn("rounded-lg border px-3 py-1.5 text-xs font-semibold",
                    form.tamanhos.includes(t) ? "border-rosa-escuro bg-rosa-escuro text-white" : "border-rosa-borda bg-white text-neutral-600")}>
                  {t}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs">
              {([
                ["oferta", "Oferta"], ["lancamento", "Lançamento"], ["maisVendido", "Mais vendido"], ["ativo", "Ativo na loja"],
              ] as const).map(([chave, rotulo]) => (
                <label key={chave} className="flex items-center gap-1.5">
                  <input type="checkbox" checked={form[chave]} onChange={(e) => atualizar(chave, e.target.checked)} className="accent-rosa-escuro" />
                  {rotulo}
                </label>
              ))}
            </div>
          </div>

          <div className="col-span-2 flex flex-wrap gap-3 pt-2 sm:col-span-12">
            <button type="submit" disabled={salvando} className="rounded-full bg-rosa-escuro px-7 py-2.5 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60">
              {salvando ? "Salvando..." : editando ? "Atualizar produto" : "Criar produto"}
            </button>
            {editando && (
              <button type="button" onClick={() => { setEditando(false); setForm(vazio()); setMensagem(null); }}
                className="rounded-full border border-rosa-borda px-6 py-2.5 text-sm font-semibold text-neutral-700">
                Cancelar edição
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-bold text-rosa-escuro">Catálogo ({produtos.length})</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-texto-suave uppercase">
              <tr>
                <th className="py-2">Produto</th><th className="py-2">Categoria</th><th className="py-2">Preço</th>
                <th className="py-2">Variantes / Estoque</th><th className="py-2">Status</th><th className="py-2 text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              {produtos.map((p) => (
                <tr key={p.id} className="border-t border-rosa-borda/60">
                  <td className="py-3">
                    <p className="font-semibold text-neutral-800">{p.nome}</p>
                    <p className="text-xs text-neutral-400">{p.id} · {p.sku} · {p.colecao}</p>
                  </td>
                  <td className="py-3">{p.categoria}</td>
                  <td className="py-3">
                    <span className="font-semibold">{formatarPreco(p.preco)}</span>
                    {p.precoAntigo !== null && <span className="ms-1 text-xs text-neutral-400 line-through">{formatarPreco(p.precoAntigo)}</span>}
                  </td>
                  <td className="py-3">{p.variantes} / {p.totalEstoque} un.</td>
                  <td className="py-3">
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", p.ativo ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-600")}>
                      {p.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="py-3 text-end">
                    <div className="inline-flex gap-3 text-xs font-semibold">
                      <button type="button" onClick={() => { setEditando(true); setForm(deProduto(p)); setMensagem(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        className="text-rosa-escuro underline">Editar</button>
                      <button type="button" onClick={() => alternarAtivo(p)}
                        className="text-neutral-600 underline">{p.ativo ? "Desativar" : "Ativar"}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
