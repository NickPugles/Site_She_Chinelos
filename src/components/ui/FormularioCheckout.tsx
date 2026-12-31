"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { formatarPreco } from "@/lib/catalogo";
import { calcularFrete, chaveDoItem } from "@/lib/carrinho";
import { useCarrinho } from "@/lib/carrinho-context";
import {
  CAMPOS_CLIENTE,
  CAMPOS_ENDERECO,
  FORMAS_PAGAMENTO,
  validarCheckout,
  type DadosCheckout,
} from "@/lib/checkout";
import { cn } from "@/lib/utils";
import { CampoFormulario } from "./CampoFormulario";
import { EstadoVazio } from "./EstadoVazio";
import { ResumoCarrinho } from "./ResumoCarrinho";

const TODOS_OS_CAMPOS = [...CAMPOS_CLIENTE, ...CAMPOS_ENDERECO];

interface Confirmacao {
  numero: string;
  total: number;
  pagamento: string;
}

type RespostaPedido = {
  numero?: string;
  total?: number;
  erro?: string;
  erros?: Record<string, string>;
};

export function FormularioCheckout() {
  const { itens, limpar } = useCarrinho();
  const [valores, setValores] = useState<DadosCheckout>(() =>
    Object.fromEntries(TODOS_OS_CAMPOS.map((campo) => [campo.id, ""])),
  );
  const [erros, setErros] = useState<Record<string, string>>({});
  const [pagamento, setPagamento] = useState<string>(FORMAS_PAGAMENTO[0].valor);
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);
  const [neonUserId, setNeonUserId] = useState<string | null>(null);
  const [cupomCodigo, setCupomCodigo] = useState("");
  const [cupomAplicado, setCupomAplicado] = useState<{ codigo: string; desconto: number; freteGratis: boolean } | null>(null);
  const [cupomErro, setCupomErro] = useState("");
  const [cepStatus, setCepStatus] = useState<{ ok: boolean; texto: string } | null>(null);

  useEffect(() => {
    fetch("/api/conta/sessao")
      .then((r) => (r.ok ? r.json() : null))
      .then((dados: { autenticado?: boolean; neonUserId?: string; perfil?: Record<string, string>; enderecoPrincipal?: Record<string, string> | null } | null) => {
        if (!dados?.autenticado) return;
        setNeonUserId(dados.neonUserId ?? null);
        setValores((atuais) => {
          const proximos = { ...atuais };
          for (const [chave, valor] of Object.entries(dados.perfil ?? {})) {
            if (typeof valor === "string" && valor.trim() && !proximos[chave]) proximos[chave] = valor;
          }
          for (const [chave, valor] of Object.entries(dados.enderecoPrincipal ?? {})) {
            if (typeof valor === "string" && valor.trim() && chave in proximos && !proximos[chave]) {
              proximos[chave] = valor;
            }
          }
          return proximos;
        });
      })
      .catch(() => {});
  }, []);

  const subtotal = itens.reduce((soma, item) => soma + item.preco * item.qtd, 0);
  const freteBase = calcularFrete(subtotal);
  const desconto = cupomAplicado?.desconto ?? 0;
  const frete = cupomAplicado?.freteGratis ? 0 : freteBase;

  async function aplicarCupom() {
    setCupomErro("");
    if (!cupomCodigo.trim()) {
      setCupomAplicado(null);
      return;
    }
    const resp = await fetch(`/api/cupons?codigo=${encodeURIComponent(cupomCodigo.trim())}&subtotal=${subtotal}`);
    const dados = (await resp.json()) as { codigo?: string; desconto?: number; freteGratis?: boolean; erro?: string };
    if (!resp.ok || !dados.codigo) {
      setCupomAplicado(null);
      setCupomErro(dados.erro ?? "Cupom inválido.");
      return;
    }
    setCupomAplicado({ codigo: dados.codigo, desconto: dados.desconto ?? 0, freteGratis: Boolean(dados.freteGratis) });
  }

  function aoAlterar(id: string, valor: string) {
    setValores((atuais) => ({ ...atuais, [id]: valor }));
    setErros((atuais) => {
      if (!atuais[id]) return atuais;
      const proximos = { ...atuais };
      delete proximos[id];
      return proximos;
    });
  }

  async function aoSairCampo(id: string) {
    if (id !== "cep") return;
    const cep = (valores.cep ?? "").replace(/\D/g, "");
    if (cep.length !== 8) return;
    setCepStatus({ ok: true, texto: "Consultando CEP..." });
    try {
      const resp = await fetch(`/api/cep?cep=${encodeURIComponent(cep)}`);
      const dados = (await resp.json()) as {
        rua?: string; bairro?: string; cidade?: string; uf?: string; erro?: string;
      };
      if (!resp.ok) {
        setCepStatus({ ok: false, texto: dados.erro ?? "Não foi possível consultar o CEP." });
        return;
      }
      setValores((atuais) => ({
        ...atuais,
        rua: atuais.rua || dados.rua || "",
        bairro: atuais.bairro || dados.bairro || "",
        cidade: atuais.cidade || dados.cidade || "",
        uf: atuais.uf || dados.uf || "",
      }));
      setCepStatus({ ok: true, texto: "Endereço preenchido a partir do CEP." });
    } catch {
      setCepStatus({ ok: false, texto: "Não foi possível consultar o CEP. Preencha manualmente." });
    }
  }

  async function finalizar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const problemas = validarCheckout(valores);
    if (Object.keys(problemas).length > 0) {
      setErros(problemas);
      return;
    }

    setEnviando(true);
    setFalha(null);

    try {
      const resposta = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dados: valores,
          pagamento,
          cupom: cupomAplicado?.codigo ?? "",
          neonUserId,
          itens: itens.map(({ id, tamanho, cor, qtd }) => ({ id, tamanho, cor, qtd })),
        }),
      });

      const corpo: RespostaPedido | null = await resposta.json().catch(() => null);

      if (
        resposta.status === 201 &&
        typeof corpo?.numero === "string" &&
        typeof corpo.total === "number"
      ) {
        setConfirmacao({ numero: corpo.numero, total: corpo.total, pagamento });
        limpar();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setErros(corpo?.erros ?? {});
      setFalha(corpo?.erro ?? "Não foi possível registrar o pedido.");
    } catch {
      setFalha("A loja não respondeu. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  if (confirmacao) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-rosa-borda/70 bg-white px-6 py-14 text-center shadow-card">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-rosa-claro text-3xl text-rosa-escuro" aria-hidden="true">✓</div>
        <h1 className="mb-3 font-display text-3xl font-bold text-rosa-escuro">
          Pedido registrado
        </h1>
        <p className="mb-2 text-lg">
          Número do pedido: <strong className="text-rosa-escuro">{confirmacao.numero}</strong>
        </p>
        <p className="mb-6 text-sm leading-6 text-texto-suave">
          Reservamos as peças do seu carrinho, mas <strong>não simulamos pagamento aprovado</strong>.
          A confirmação financeira fica pendente até a integração real com o gateway ({confirmacao.pagamento})
          ser configurada. Total do pedido: {formatarPreco(confirmacao.total)}.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/pedido/${confirmacao.numero}`} className="rounded-full bg-rosa-escuro px-8 py-3 font-semibold text-white transition hover:bg-rosa">
            Ver resumo do pedido
          </Link>
          <Link href="/produtos" className="rounded-full border border-rosa-escuro px-8 py-3 font-semibold text-rosa-escuro transition hover:bg-rosa-claro">
            Continuar comprando
          </Link>
        </div>
      </div>
    );
  }

  if (itens.length === 0) {
    return (
      <EstadoVazio
        titulo="Nada para finalizar"
        descricao="Adicione produtos ao carrinho antes de finalizar a compra."
      />
    );
  }

  return (
    <>
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-rosa-escuro uppercase">Último passo</p>
        <h1 className="mt-1 font-display text-4xl font-bold text-neutral-800">Finalizar compra</h1>
      </div>

      <form onSubmit={finalizar} noValidate>
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
              <h2 className="mb-4 font-display text-xl font-bold text-neutral-800">1. Seus dados</h2>
              <div className="grid gap-4 sm:grid-cols-6">
                {CAMPOS_CLIENTE.map((campo) => (
                  <CampoFormulario key={campo.id} {...campo} valores={valores} erros={erros} aoAlterar={aoAlterar} />
                ))}
              </div>
              <p className="mt-3 text-xs text-texto-suave">Seus dados são usados apenas para emissão do pedido e entrega, conforme a LGPD.</p>
            </section>

            <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
              <h2 className="mb-4 font-display text-xl font-bold text-neutral-800">2. Endereço de entrega</h2>
              <div className="grid gap-4 sm:grid-cols-6">
                {CAMPOS_ENDERECO.map((campo) => (
                  <CampoFormulario key={campo.id} {...campo} valores={valores} erros={erros} aoAlterar={aoAlterar} aoSair={aoSairCampo} />
                ))}
              </div>
              {cepStatus && (
                <p className="mt-3 text-xs text-texto-suave" role="status">{cepStatus.texto}</p>
              )}
              <p className="mt-2 text-xs text-texto-suave">
                Valor do frete fixo (R$ 14,90 ou grátis acima de R$ 99,00); cotação com transportadora pendente de integração.
              </p>
            </section>

            <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
              <h2 className="mb-4 font-display text-xl font-bold text-neutral-800">3. Forma de pagamento</h2>
              <div className="grid gap-3">
                {FORMAS_PAGAMENTO.map((forma) => (
                  <label
                    key={forma.valor}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                      pagamento === forma.valor
                        ? "border-rosa-escuro bg-rosa-claro/60"
                        : "border-rosa-borda hover:border-rosa",
                    )}
                  >
                    <input
                      type="radio"
                      name="pagamento"
                      value={forma.valor}
                      checked={pagamento === forma.valor}
                      onChange={() => setPagamento(forma.valor)}
                      className="mt-1 accent-rosa-escuro"
                    />
                    <span>
                      <span className="block font-semibold text-neutral-800">{forma.rotulo}</span>
                      <span className="mt-0.5 block text-xs text-texto-suave">{forma.descricao}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 ring-1 ring-amber-200">
                Integração de pagamento pendente de configuração. Nenhum pagamento é processado ou aprovado automaticamente nesta versão.
              </p>
            </section>
          </div>

          <div className="lg:sticky lg:top-36 lg:col-span-5">
            <ResumoCarrinho subtotal={subtotal} frete={frete} desconto={desconto} titulo="Revise seu pedido">
              <div className="mb-4">
                <label htmlFor="cupom" className="mb-1 block text-xs font-semibold text-neutral-700">Cupom de desconto</label>
                <div className="flex gap-2">
                  <input
                    id="cupom"
                    value={cupomCodigo}
                    onChange={(e) => setCupomCodigo(e.target.value.toUpperCase())}
                    placeholder="Ex.: DEMO10"
                    className="min-w-0 flex-1 rounded-xl border border-rosa-borda bg-creme px-3 py-2 text-sm uppercase outline-none focus:border-rosa"
                  />
                  <button type="button" onClick={aplicarCupom} className="rounded-xl border border-rosa-escuro px-4 text-xs font-bold text-rosa-escuro transition hover:bg-rosa-claro">
                    Aplicar
                  </button>
                </div>
                {cupomAplicado && <p className="mt-1 text-xs text-rosa-escuro">Cupom {cupomAplicado.codigo} aplicado.</p>}
                {cupomErro && <p role="alert" className="mt-1 text-xs text-red-600">{cupomErro}</p>}
                <p className="mt-1 text-[11px] text-texto-suave">Cupom de demonstração: DEMO10 (10% de desconto).</p>
              </div>
              <ul className="mb-5 space-y-3 text-sm">
                {itens.map((item) => (
                  <li key={chaveDoItem(item.id, item.tamanho, item.cor)} className="flex justify-between gap-3">
                    <span className="text-neutral-700">
                      {item.qtd}× {item.nome}
                      <span className="mt-0.5 block text-xs text-texto-suave">
                        {item.cor || "Padrão"} • Tam. {item.tamanho ?? "Único"}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold">{formatarPreco(item.preco * item.qtd)}</span>
                  </li>
                ))}
              </ul>

              <div className="mb-3 border-t border-rosa-borda/70" />

              {falha && <p role="alert" className="mb-3 text-sm text-red-600">{falha}</p>}

              <button
                type="submit"
                disabled={enviando}
                className="w-full rounded-full bg-rosa-escuro py-3.5 text-base font-semibold text-white transition hover:bg-rosa disabled:cursor-not-allowed disabled:opacity-60"
              >
                {enviando ? "Registrando pedido..." : "Registrar pedido"}
              </button>

              <Link href="/carrinho" className="mt-3 block text-center text-sm text-texto-suave transition hover:text-rosa-escuro">
                ← Voltar ao carrinho
              </Link>
            </ResumoCarrinho>
          </div>
        </div>
      </form>
    </>
  );
}
