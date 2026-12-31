import "server-only";

import type { Tamanho } from "./catalogo";
import { calcularFrete, chaveDoItem } from "./carrinho";
import { bancoDeDados } from "./db";
import { validarCupom } from "./conta";
import { upsertUsuario } from "./usuarios";
import {
  CAMPOS_CLIENTE,
  CAMPOS_ENDERECO,
  FORMAS_PAGAMENTO,
  NUMERO_PEDIDO,
  gerarNumeroPedido,
  validarCheckout,
  type DadosCheckout,
} from "./checkout";

const LIMITE_ITENS_POR_PEDIDO = 50;
const MAXIMO_POR_ITEM = 99;
const TENTATIVAS_DE_NUMERO = 5;

export type ResultadoCriacao =
  | { ok: true; numero: string; total: number; pagamento: string; status: string }
  | { ok: false; erros: Record<string, string> };

export type ItemResumoPedido = {
  nome: string;
  cor: string;
  tamanho: number | null;
  qtd: number;
  preco: number;
};

export type ResumoPedido = {
  numero: string;
  pagamento: string;
  status: string;
  subtotal: number;
  frete: number;
  total: number;
  criadoEm: Date;
  itens: ItemResumoPedido[];
};

type ItemResolvido = {
  produtoId: string;
  nome: string;
  cor: string;
  tamanho: number | null;
  sku: string;
  precoCentavos: number;
  qtd: number;
};

function paraCentavos(reais: number): number {
  return Math.round(reais * 100);
}

function paraReais(centavos: number): number {
  return centavos / 100;
}

function erroDeItens(mensagem: string): { erros: Record<string, string> } {
  return { erros: { itens: mensagem } };
}

function extrairDados(bruto: unknown): DadosCheckout | null {
  if (typeof bruto !== "object" || bruto === null) return null;
  const fonte = bruto as Record<string, unknown>;
  const dados: DadosCheckout = {};
  for (const campo of [...CAMPOS_CLIENTE, ...CAMPOS_ENDERECO]) {
    const valor = fonte[campo.id];
    if (typeof valor !== "string") return null;
    dados[campo.id] = valor;
  }
  return dados;
}

type LinhaVariante = {
  produto_id: string;
  produto_nome: string;
  produto_preco_centavos: number;
  cor: string;
  tamanho: number;
  sku: string;
  estoque: number;
  preco_centavos: number | null;
};

async function resolverItens(
  bruto: unknown,
  sql: ReturnType<typeof bancoDeDados>,
): Promise<{ itens: ItemResolvido[] } | { erros: Record<string, string> }> {
  if (!Array.isArray(bruto) || bruto.length === 0) {
    return erroDeItens("Seu carrinho está vazio.");
  }
  if (bruto.length > LIMITE_ITENS_POR_PEDIDO) {
    return erroDeItens("Há itens demais em um único pedido.");
  }

  const itens = new Map<string, ItemResolvido>();

  for (const brutoItem of bruto) {
    if (typeof brutoItem !== "object" || brutoItem === null) {
      return erroDeItens("Um dos itens do carrinho está em formato inválido.");
    }
    const { id, tamanho, qtd, cor } = brutoItem as Record<string, unknown>;

    if (typeof id !== "string" || !id) {
      return erroDeItens("Um dos produtos do carrinho é inválido.");
    }
    if (typeof cor !== "string" || !cor.trim()) {
      return erroDeItens("Selecione a cor de todos os produtos.");
    }
    if (typeof tamanho !== "number" || !Number.isInteger(tamanho) || tamanho < 25 || tamanho > 50) {
      return erroDeItens("Selecione um tamanho válido para todos os produtos.");
    }
    if (typeof qtd !== "number" || !Number.isInteger(qtd) || qtd < 1) {
      return erroDeItens("A quantidade de um dos produtos é inválida.");
    }
    if (qtd > MAXIMO_POR_ITEM) {
      return erroDeItens(`No máximo ${MAXIMO_POR_ITEM} unidades por item.`);
    }

    const [variante] = await sql<LinhaVariante[]>`
      select
        p.id as produto_id,
        p.nome as produto_nome,
        p.preco_centavos as produto_preco_centavos,
        v.cor,
        v.tamanho,
        v.sku,
        v.estoque,
        v.preco_centavos
      from produto_variantes v
      join produtos p on p.id = v.produto_id
      where v.produto_id = ${id} and v.cor = ${cor} and v.tamanho = ${tamanho}
      limit 1
    `;

    if (!variante) {
      return erroDeItens("Uma das variações escolhidas não existe no catálogo.");
    }

    const chave = chaveDoItem(variante.produto_id, variante.tamanho as Tamanho, variante.cor);
    const existente = itens.get(chave);
    const qtdFinal = (existente?.qtd ?? 0) + qtd;
    if (qtdFinal > MAXIMO_POR_ITEM) {
      return erroDeItens(`No máximo ${MAXIMO_POR_ITEM} unidades de ${variante.produto_nome}.`);
    }

    itens.set(chave, {
      produtoId: variante.produto_id,
      nome: variante.produto_nome,
      cor: variante.cor,
      tamanho: Number(variante.tamanho),
      sku: variante.sku,
      precoCentavos: variante.preco_centavos ?? variante.produto_preco_centavos,
      qtd: qtdFinal,
    });
  }

  return { itens: [...itens.values()] };
}

export async function criarPedido(payload: unknown): Promise<ResultadoCriacao> {
  if (typeof payload !== "object" || payload === null) {
    return { ok: false, erros: { geral: "Pedido em formato inesperado." } };
  }

  const corpo = payload as Record<string, unknown>;
  const dados = extrairDados(corpo.dados);
  if (!dados) {
    return { ok: false, erros: { geral: "Os dados do pedido chegaram incompletos." } };
  }

  const erros = validarCheckout(dados);
  const pagamento = typeof corpo.pagamento === "string" ? corpo.pagamento : "";
  if (!FORMAS_PAGAMENTO.some((f) => f.valor === pagamento)) {
    erros.pagamento = "Escolha uma forma de pagamento.";
  }

  const sql = bancoDeDados();
  const resolvidos = await resolverItens(corpo.itens, sql);
  if ("erros" in resolvidos) {
    return { ok: false, erros: { ...erros, ...resolvidos.erros } };
  }
  if (Object.keys(erros).length > 0) {
    return { ok: false, erros };
  }

  const { itens } = resolvidos;
  const neonUserId = typeof corpo.neonUserId === "string" && corpo.neonUserId.trim()
    ? corpo.neonUserId.trim()
    : null;
  const subtotalCentavos = itens.reduce((soma, item) => soma + item.precoCentavos * item.qtd, 0);
  const freteBaseCentavos = paraCentavos(calcularFrete(paraReais(subtotalCentavos)));
  const cupom = typeof corpo.cupom === "string" && corpo.cupom.trim()
    ? await validarCupom(corpo.cupom, subtotalCentavos)
    : null;
  if (corpo.cupom && !cupom) {
    erros.cupom = "Cupom inválido, expirado ou sem valor mínimo atingido.";
    return { ok: false, erros };
  }

  const descontoCentavos = cupom?.descontoCentavos ?? 0;
  const freteCentavos = cupom?.freteGratis ? 0 : freteBaseCentavos;
  const totalCentavos = Math.max(0, subtotalCentavos - descontoCentavos + freteCentavos);
  const texto = (id: string) => (dados[id] ?? "").trim();

  for (let tentativa = 0; tentativa < TENTATIVAS_DE_NUMERO; tentativa++) {
    const numero = gerarNumeroPedido();
    try {
      const resultado = await sql.begin(async (transacao) => {
        // Trava as variantes selecionadas para checar estoque com segurança.
        for (const item of itens) {
          const [estoque] = await transacao<{ estoque: number }[]>`
            select estoque
            from produto_variantes
            where produto_id = ${item.produtoId} and cor = ${item.cor} and tamanho = ${item.tamanho}
            for update
          `;
          if (!estoque || estoque.estoque < item.qtd) {
            return {
              erroEstoque: `Estoque insuficiente para ${item.nome} (${item.cor}, tam. ${item.tamanho}).`,
            } as const;
          }
        }

        const usuarioId = await upsertUsuario(transacao, dados, neonUserId);
        const [pedido] = await transacao<{ id: string | number }[]>`
          insert into pedidos (
            numero, usuario_id, neon_user_id, nome, cpf, email, telefone,
            cep, rua, numero_endereco, complemento, bairro, cidade, uf,
            pagamento, subtotal_centavos, desconto_centavos, frete_centavos,
            total_centavos, cupom_id, status
          ) values (
            ${numero}, ${usuarioId}, ${neonUserId}, ${texto("nome")}, ${texto("cpf")}, ${texto("email")}, ${texto("telefone")},
            ${texto("cep")}, ${texto("rua")}, ${texto("numero")}, ${texto("complemento")},
            ${texto("bairro")}, ${texto("cidade")}, ${texto("uf").toUpperCase()},
            ${pagamento}, ${subtotalCentavos}, ${descontoCentavos}, ${freteCentavos},
            ${totalCentavos}, ${cupom?.id ?? null},
            'Aguardando configuração do pagamento'
          )
          returning id
        `;
        const pedidoId = Number(pedido.id);

        for (const item of itens) {
          const [anterior] = await transacao<{ estoque: number }[]>`
            select estoque from produto_variantes
            where produto_id = ${item.produtoId} and cor = ${item.cor} and tamanho = ${item.tamanho}
          `;

          await transacao`
            insert into pedido_itens (
              pedido_id, produto_id, nome, cor, sku, tamanho, preco_centavos, qtd
            ) values (
              ${pedidoId},
              ${item.produtoId}, ${item.nome}, ${item.cor}, ${item.sku}, ${item.tamanho},
              ${item.precoCentavos}, ${item.qtd}
            )
          `;

          await transacao`
            update produto_variantes
            set estoque = estoque - ${item.qtd}
            where produto_id = ${item.produtoId} and cor = ${item.cor} and tamanho = ${item.tamanho}
          `;

          await transacao`
            insert into movimentacoes_estoque (
              variante_id, tipo, quantidade, estoque_anterior, estoque_posterior,
              motivo, pedido_id, responsavel
            ) values (
              (select id from produto_variantes
               where produto_id = ${item.produtoId} and cor = ${item.cor} and tamanho = ${item.tamanho}),
              'venda', ${item.qtd}, ${anterior.estoque}, ${anterior.estoque - item.qtd},
              ${`Pedido ${numero}`}, ${pedidoId}, 'checkout'
            )
          `;

          await transacao`
            update produtos
            set usuario_id = ${usuarioId}
            where id = ${item.produtoId} and usuario_id is null
          `;
        }

        await transacao`
          insert into pagamentos (pedido_id, forma, status, gateway, valor_centavos)
          values (${pedidoId}, ${pagamento}, 'pendente_gateway', 'nao_configurado', ${totalCentavos})
        `;

        await transacao`
          insert into entregas (pedido_id, status, transportadora, historico)
          values (
            ${pedidoId}, 'aguardando_pagamento', 'pendente_de_configuracao',
            ${transacao.json([{ data: new Date().toISOString(), descricao: "Pedido registrado. Rastreio disponível após configuração da transportadora." }])}::jsonb
          )
        `;

        if (cupom) {
          await transacao`update cupons set usos_atuais = usos_atuais + 1 where codigo = ${cupom.codigo}`;
        }

        return { ok: true as const };
      });

      if ("erroEstoque" in resultado && resultado.erroEstoque) {
        return { ok: false, erros: { itens: resultado.erroEstoque } };
      }

      return {
        ok: true,
        numero,
        total: paraReais(totalCentavos),
        pagamento,
        status: "Aguardando configuração do pagamento",
      };
    } catch (erro) {
      if ((erro as { code?: string }).code === "23505") continue;
      throw erro;
    }
  }

  return {
    ok: false,
    erros: { geral: "Não foi possível gerar um número de pedido. Tente novamente." },
  };
}

export async function buscarResumoPedido(numero: string): Promise<ResumoPedido | null> {
  if (!NUMERO_PEDIDO.test(numero)) return null;
  const sql = bancoDeDados();

  const [pedido] = await sql<{
    numero: string;
    pagamento: string;
    status: string;
    subtotal_centavos: number;
    desconto_centavos: number;
    frete_centavos: number;
    total_centavos: number;
    criado_em: Date;
  }[]>`
    select numero, pagamento, status, subtotal_centavos, desconto_centavos,
           frete_centavos, total_centavos, criado_em
    from pedidos
    where numero = ${numero}
  `;
  if (!pedido) return null;

  const itens = await sql<{ nome: string; cor: string; tamanho: number | null; preco_centavos: number; qtd: number }[]>`
    select nome, coalesce(cor, '') as cor, tamanho, preco_centavos, qtd
    from pedido_itens
    where pedido_id = (select id from pedidos where numero = ${numero})
    order by id
  `;

  return {
    numero: pedido.numero,
    pagamento: pedido.pagamento,
    status: pedido.status,
    subtotal: paraReais(pedido.subtotal_centavos),
    frete: paraReais(pedido.frete_centavos),
    total: paraReais(pedido.total_centavos),
    criadoEm: pedido.criado_em,
    itens: itens.map((item) => ({
      nome: item.nome,
      cor: item.cor,
      tamanho: item.tamanho,
      qtd: item.qtd,
      preco: paraReais(item.preco_centavos),
    })),
  };
}
