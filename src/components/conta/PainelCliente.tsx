"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { formatarPreco } from "@/lib/catalogo";
import { rotuloEntrega, rotuloPagamento } from "@/lib/estados";
import { cn } from "@/lib/utils";

type Aba = "dados" | "enderecos" | "pedidos" | "favoritos" | "privacidade";

type Endereco = {
  id: number;
  rotulo: string;
  destinatario: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  principal: boolean;
};

type Pedido = {
  numero: string;
  status: string;
  pagamento: string;
  statusPagamento: string;
  statusEntrega: string;
  transportadora: string;
  codigoRastreio: string;
  previsaoEntrega: string | null;
  historicoEntrega: { data: string; descricao: string; demonstracao?: boolean }[];
  total: number;
  criadoEm: string;
  itens: { nome: string; cor: string; tamanho: number | null; qtd: number; preco: number }[];
};

type Favorito = { id: string; slug: string; nome: string; imagem: string; preco: number; sku: string };

type Props = {
  sessao: { nome: string; email: string; papel: string };
  usuario: Record<string, string>;
  enderecos: Endereco[];
  pedidos: Pedido[];
  favoritos: Favorito[];
  lgpdAceitaEm: string | null;
};

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "dados", rotulo: "Dados pessoais" },
  { id: "enderecos", rotulo: "Endereços" },
  { id: "pedidos", rotulo: "Pedidos e rastreio" },
  { id: "favoritos", rotulo: "Favoritos" },
  { id: "privacidade", rotulo: "Privacidade (LGPD)" },
];

const CAMPOS_PERFIL = [
  { id: "nome", rotulo: "Nome completo", autoComplete: "name", classe: "sm:col-span-2" },
  { id: "cpf", rotulo: "CPF", autoComplete: "off", classe: "sm:col-span-2" },
  { id: "email", rotulo: "E-mail", tipo: "email", autoComplete: "email", classe: "sm:col-span-2" },
  { id: "telefone", rotulo: "Telefone / WhatsApp", tipo: "tel", autoComplete: "tel", classe: "sm:col-span-2" },
  { id: "cep", rotulo: "CEP", autoComplete: "postal-code", classe: "sm:col-span-2" },
  { id: "rua", rotulo: "Rua", autoComplete: "address-line1", classe: "sm:col-span-6" },
  { id: "numero", rotulo: "Número", autoComplete: "address-line2", classe: "sm:col-span-2" },
  { id: "complemento", rotulo: "Complemento", classe: "sm:col-span-4" },
  { id: "bairro", rotulo: "Bairro", autoComplete: "address-level3", classe: "sm:col-span-3" },
  { id: "cidade", rotulo: "Cidade", autoComplete: "address-level2", classe: "sm:col-span-3" },
  { id: "uf", rotulo: "UF", maxLength: 2, autoComplete: "address-level1", classe: "sm:col-span-2" },
];

const CAMPOS_ENDERECO = CAMPOS_PERFIL.filter((c) =>
  ["cep", "rua", "numero", "complemento", "bairro", "cidade", "uf"].includes(c.id),
);

export function PainelCliente({ sessao, usuario, enderecos: enderecosIniciais, pedidos, favoritos, lgpdAceitaEm }: Props) {
  const router = useRouter();
  const [aba, setAba] = useState<Aba>("dados");
  const [perfil, setPerfil] = useState(usuario);
  const [enderecos, setEnderecos] = useState(enderecosIniciais);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [novoEndereco, setNovoEndereco] = useState<Record<string, string>>({
    rotulo: "Casa", destinatario: sessao.nome, cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "",
  });

  async function salvarPerfil(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setMensagem(null);
    try {
      const resp = await fetch("/api/conta/perfil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(perfil),
      });
      const dados = (await resp.json()) as { ok?: boolean; erro?: string; erros?: Record<string, string> };
      if (!resp.ok) {
        setMensagem({ tipo: "erro", texto: dados.erro ?? "Não foi possível salvar." });
        if (dados.erros) {
          setMensagem({ tipo: "erro", texto: Object.values(dados.erros).join(" ") });
        }
      } else {
        setMensagem({ tipo: "ok", texto: "Dados atualizados com sucesso." });
        router.refresh();
      }
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro de conexão. Tente novamente." });
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarEndereco(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setMensagem(null);
    try {
      const resp = await fetch("/api/conta/enderecos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...novoEndereco, principal: enderecos.length === 0 }),
      });
      const dados = (await resp.json()) as { ok?: boolean; erro?: string; erros?: Record<string, string> };
      if (!resp.ok) {
        setMensagem({ tipo: "erro", texto: dados.erros ? Object.values(dados.erros).join(" ") : (dados.erro ?? "Erro ao salvar endereço.") });
      } else {
        setMensagem({ tipo: "ok", texto: "Endereço salvo." });
        router.refresh();
        const recarregados = await fetch("/api/conta/enderecos");
        if (recarregados.ok) {
          const lista = (await recarregados.json()) as { enderecos: Endereco[] };
          setEnderecos(lista.enderecos);
        }
      }
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro de conexão." });
    } finally {
      setSalvando(false);
    }
  }

  async function excluirEndereco(id: number) {
    const resp = await fetch(`/api/conta/enderecos?id=${id}`, { method: "DELETE" });
    if (resp.ok) {
      setEnderecos((atuais) => atuais.filter((e) => e.id !== id));
      setMensagem({ tipo: "ok", texto: "Endereço removido." });
      router.refresh();
    }
  }

  async function sair() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
      <aside className="space-y-2">
        <nav aria-label="Seções da conta" className="flex flex-wrap gap-2 lg:flex-col">
          {ABAS.map((item) => (
            <button key={item.id} type="button" onClick={() => { setAba(item.id); setMensagem(null); }}
              aria-current={aba === item.id ? "page" : undefined}
              className={cn(
                "rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition",
                aba === item.id ? "bg-rosa-escuro text-white shadow-card" : "bg-white text-neutral-700 hover:bg-rosa-claro",
              )}>
              {item.rotulo}
            </button>
          ))}
        </nav>
        <button type="button" onClick={sair}
          className="mt-4 w-full rounded-xl border border-rosa-borda bg-white px-4 py-2.5 text-sm font-semibold text-rosa-escuro transition hover:bg-rosa-claro">
          Sair da conta
        </button>
      </aside>

      <div className="min-w-0 rounded-[20px] border border-rosa-borda/70 bg-white p-6 shadow-card sm:p-8">
        {mensagem && (
          <p role="status" className={cn("mb-5 rounded-xl px-4 py-3 text-sm", mensagem.tipo === "erro" ? "bg-red-50 text-red-700" : "bg-rosa-claro text-rosa-escuro")}>
            {mensagem.texto}
          </p>
        )}

        {aba === "dados" && (
          <section>
            <h2 className="font-display text-2xl font-bold text-rosa-escuro">Dados pessoais</h2>
            <p className="mt-1 text-sm text-texto-suave">Mantenha seus dados atualizados para agilizar compras e entregas.</p>
            <form onSubmit={salvarPerfil} className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-12">
              {CAMPOS_PERFIL.map((campo) => (
                <label key={campo.id} className={campo.classe}>
                  <span className="mb-1 block text-xs font-semibold text-neutral-700">{campo.rotulo}</span>
                  <input
                    name={campo.id}
                    type={"tipo" in campo ? campo.tipo : "text"}
                    autoComplete={campo.autoComplete}
                    maxLength={campo.maxLength}
                    required={["nome", "email", "cep", "rua", "numero", "bairro", "cidade", "uf"].includes(campo.id)}
                    value={perfil[campo.id] ?? ""}
                    onChange={(e) => setPerfil((p) => ({ ...p, [campo.id]: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-creme px-3.5 py-2.5 text-sm outline-none focus:border-rosa focus:bg-white"
                  />
                </label>
              ))}
              <div className="col-span-2 pt-2 sm:col-span-12">
                <button type="submit" disabled={salvando} className="rounded-full bg-rosa-escuro px-7 py-3 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60">
                  {salvando ? "Salvando..." : "Salvar alterações"}
                </button>
              </div>
            </form>
          </section>
        )}

        {aba === "enderecos" && (
          <section>
            <h2 className="font-display text-2xl font-bold text-rosa-escuro">Endereços de entrega</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {enderecos.length === 0 && <p className="text-sm text-texto-suave">Nenhum endereço salvo. Adicione um abaixo para agilizar seu próximo pedido.</p>}
              {enderecos.map((e) => (
                <div key={e.id} className="rounded-2xl border border-rosa-borda bg-creme p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-rosa-escuro">{e.rotulo}{e.principal && " · Principal"}</span>
                    <button type="button" onClick={() => excluirEndereco(e.id)} className="text-xs font-medium text-red-700 underline">Remover</button>
                  </div>
                  <p className="mt-2 text-sm text-neutral-600">
                    {e.rua}, {e.numero}{e.complemento ? ` — ${e.complemento}` : ""}<br />
                    {e.bairro}, {e.cidade}/{e.uf} · CEP {e.cep}
                  </p>
                </div>
              ))}
            </div>

            <h3 className="mt-8 font-display text-lg font-bold text-rosa-escuro">Adicionar endereço</h3>
            <form onSubmit={adicionarEndereco} className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-12">
              <label className="col-span-2 sm:col-span-6">
                <span className="mb-1 block text-xs font-semibold">Rótulo</span>
                <input value={novoEndereco.rotulo} onChange={(e) => setNovoEndereco((n) => ({ ...n, rotulo: e.target.value }))} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
              </label>
              <label className="col-span-2 sm:col-span-6">
                <span className="mb-1 block text-xs font-semibold">Destinatário</span>
                <input value={novoEndereco.destinatario} onChange={(e) => setNovoEndereco((n) => ({ ...n, destinatario: e.target.value }))} className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm" />
              </label>
              {CAMPOS_ENDERECO.map((campo) => (
                <label key={campo.id} className={campo.classe}>
                  <span className="mb-1 block text-xs font-semibold">{campo.rotulo}</span>
                  <input required maxLength={campo.maxLength} value={novoEndereco[campo.id] ?? ""}
                    onChange={(e) => setNovoEndereco((n) => ({ ...n, [campo.id]: e.target.value }))}
                    className="w-full rounded-xl border border-rosa-borda bg-creme px-3 py-2.5 text-sm outline-none focus:border-rosa" />
                </label>
              ))}
              <div className="col-span-2 pt-2 sm:col-span-12">
                <button type="submit" disabled={salvando} className="rounded-full bg-rosa-escuro px-7 py-3 text-sm font-bold text-white transition hover:bg-rosa disabled:opacity-60">Salvar endereço</button>
              </div>
            </form>
          </section>
        )}

        {aba === "pedidos" && (
          <section>
            <h2 className="font-display text-2xl font-bold text-rosa-escuro">Histórico de pedidos</h2>
            <p className="mt-1 text-sm text-texto-suave">Acompanhe o status do pagamento e da entrega dos seus pedidos.</p>
            {pedidos.length === 0 ? (
              <p className="mt-6 text-sm text-neutral-600">Você ainda não fez pedidos. <Link href="/produtos" className="font-semibold text-rosa-escuro underline">Explorar catálogo</Link></p>
            ) : (
              <div className="mt-6 space-y-5">
                {pedidos.map((p) => (
                  <article key={p.numero} className="rounded-2xl border border-rosa-borda bg-creme p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <Link href={`/pedido/${p.numero}`} className="font-bold text-rosa-escuro underline underline-offset-4">Pedido {p.numero}</Link>
                        <p className="text-xs text-texto-suave">{new Date(p.criadoEm).toLocaleString("pt-BR")}</p>
                      </div>
                      <span className="rounded-full bg-rosa-claro px-3 py-1 text-xs font-semibold text-rosa-escuro">{p.status}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-neutral-600">
                      <span>Pagamento ({p.pagamento}): <strong>{rotuloPagamento(p.statusPagamento)}</strong></span>
                      <span>Entrega: <strong>{rotuloEntrega(p.statusEntrega)}</strong></span>
                      <span>Transportadora: <strong>{p.transportadora}</strong></span>
                      {p.codigoRastreio && <span>Rastreio: <strong>{p.codigoRastreio}</strong></span>}
                      {p.previsaoEntrega && <span>Previsão: <strong>{new Date(`${p.previsaoEntrega}T12:00:00`).toLocaleDateString("pt-BR")}</strong></span>}
                    </div>
                    <ul className="mt-3 space-y-1 border-t border-rosa-borda/70 pt-3 text-sm text-neutral-700">
                      {p.itens.map((item, i) => (
                        <li key={i} className="flex justify-between gap-3">
                          <span>{item.qtd}× {item.nome} ({item.cor}{item.tamanho ? `, tam. ${item.tamanho}` : ""})</span>
                          <span>{formatarPreco(item.preco * item.qtd)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-end font-bold text-rosa-escuro">Total: {formatarPreco(p.total)}</p>
                    {p.historicoEntrega.length > 0 && (
                      <div className="mt-4 border-t border-rosa-borda/70 pt-3">
                        <p className="text-xs font-bold text-neutral-700 uppercase">Histórico de entrega</p>
                        <ol className="mt-2 space-y-1 text-xs text-neutral-600">
                          {p.historicoEntrega.map((evento, i) => (
                            <li key={i}>• {new Date(evento.data).toLocaleString("pt-BR")} — {evento.descricao}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                    <p className="mt-3 text-[11px] text-texto-suave">
                      Pagamento e rastreio reais dependem da configuração do gateway e da transportadora.
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {aba === "favoritos" && (
          <section>
            <h2 className="font-display text-2xl font-bold text-rosa-escuro">Meus favoritos</h2>
            {favoritos.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-600">Você ainda não marcou favoritos. <Link href="/produtos" className="font-semibold text-rosa-escuro underline">Ver catálogo</Link></p>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {favoritos.map((f) => (
                  <Link key={f.id} href={`/produto/${f.slug}`} className="group overflow-hidden rounded-2xl border border-rosa-borda bg-creme">
                    <div className="relative aspect-square">
                      <Image src={f.imagem} alt={f.nome} fill sizes="200px" className="object-cover transition group-hover:scale-105" />
                    </div>
                    <div className="p-3">
                      <p className="truncate text-sm font-semibold text-neutral-800">{f.nome}</p>
                      <p className="text-sm font-bold text-rosa-escuro">{formatarPreco(f.preco)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-8">
              <p className="text-xs font-semibold tracking-wider text-texto-suave uppercase">Descubra mais modelos</p>
            </div>
          </section>
        )}

        {aba === "privacidade" && (
          <section className="space-y-4 text-sm leading-relaxed text-neutral-600">
            <h2 className="font-display text-2xl font-bold text-rosa-escuro">Privacidade e LGPD</h2>
            <p>Seus dados são usados exclusivamente para cadastro, atendimento, processamento de pedidos e comunicações que você autorizar. Senhas são gerenciadas pelo Neon Auth e nunca armazenadas em texto puro no nosso banco.</p>
            <p>
              Registro de aceite: <strong>{lgpdAceitaEm ? new Date(lgpdAceitaEm).toLocaleString("pt-BR") : "Ainda não registrado"}</strong>.
            </p>
            <ul className="list-disc space-y-1 ps-5">
              <li>Dados de identificação: nome, e-mail, CPF, telefone.</li>
              <li>Endereços de entrega cadastrados.</li>
              <li>Histórico de pedidos e favoritos.</li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <a href="/api/conta/dados" download="she-chinelos-meus-dados.json" className="rounded-full border border-rosa-escuro px-6 py-2.5 text-sm font-semibold text-rosa-escuro transition hover:bg-rosa-claro">
                Exportar meus dados (JSON)
              </a>
              <Link href="/favoritos" className="rounded-full bg-rosa-escuro px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-rosa">
                Gerenciar favoritos
              </Link>
            </div>
            <p className="pt-2 text-xs text-texto-suave">Para solicitar correção de dados, entre em contato pelo e-mail de atendimento informado no rodapé.</p>

            <div className="mt-6 rounded-xl border border-red-200 bg-red-50/70 p-4">
              <h3 className="text-sm font-bold text-red-800">Exclusão de dados (LGPD)</h3>
              <p className="mt-1 text-xs leading-5 text-red-800">
                Apaga seus dados cadastrais, endereços, favoritos e inscrição na newsletter, e anonimiza os pedidos
                (mantendo apenas os valores para fins fiscais, sem identificá-lo). Esta ação é definitiva e você sairá da conta.
              </p>
              {!confirmandoExclusao ? (
                <button type="button" onClick={() => setConfirmandoExclusao(true)}
                  className="mt-3 rounded-full border border-red-700 px-5 py-2 text-xs font-bold text-red-800 transition hover:bg-red-100">
                  Excluir meus dados
                </button>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => setConfirmandoExclusao(false)} disabled={excluindo}
                    className="rounded-full border border-neutral-400 px-5 py-2 text-xs font-semibold text-neutral-700">
                    Cancelar
                  </button>
                  <button type="button" disabled={excluindo} onClick={async () => {
                    setExcluindo(true);
                    const resp = await fetch("/api/conta/dados", { method: "DELETE" });
                    const dados = (await resp.json().catch(() => ({}))) as { ok?: boolean; aviso?: string };
                    if (!resp.ok || !dados.ok) {
                      setExcluindo(false);
                      setMensagem({ tipo: "erro", texto: "Não foi possível excluir seus dados. Tente novamente ou contate o atendimento." });
                      return;
                    }
                    await authClient.signOut();
                    if (dados.aviso) window.alert(dados.aviso);
                    router.push("/");
                    router.refresh();
                  }}
                    className="rounded-full bg-red-700 px-5 py-2 text-xs font-bold text-white disabled:opacity-60">
                    {excluindo ? "Excluindo..." : "Confirmar exclusão definitiva"}
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
