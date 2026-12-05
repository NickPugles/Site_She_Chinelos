import { buscarProduto, TAMANHOS, type Tamanho } from "./catalogo";
import { calcularFrete, chaveDoItem } from "./carrinho";
import {
  CAMPOS_CLIENTE,
  CAMPOS_ENDERECO,
  FORMAS_PAGAMENTO,
  NUMERO_PEDIDO,
  gerarNumeroPedido,
  validarCheckout,
  type DadosCheckout,
} from "./checkout";
import { bancoDeDados } from "./db";

const LIMITE_ITENS_POR_PEDIDO = 50;
const MAXIMO_POR_ITEM = 99;
const TENTATIVAS_DE_NUMERO = 5;

export type ResultadoCriacao =
  | { ok: true; numero: string; total: number }
  | { ok: false; erros: Record<string, string> };

export type ResumoPedido = {
  numero: string;
  pagamento: string;
  subtotal: number;
  frete: number;
  total: number;
  criadoEm: Date;
  itens: { nome: string; tamanho: number | null; qtd: number; preco: number }[];
};

type ItemResolvido = {
  produtoId: string;
  nome: string;
  tamanho: number | null;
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

/**
 * Preços e nomes vêm sempre do catálogo: o cliente só envia id, tamanho e
 * quantidade, para não dar para finalizar compra chinelo que não existe.
 */
function resolverItens(
  bruto: unknown,
): { itens: ItemResolvido[] } | { erros: Record<string, string> } {
  if (!Array.isArray(bruto) || bruto.length === 0) {
    return erroDeItens("Seu carrinho está vazio.");
  }

  if (bruto.length > LIMITE_ITENS_POR_PEDIDO) {
    return erroDeItens("São muitos itens em um pedido só.");
  }

  const itens = new Map<string, ItemResolvido>();

  for (const brutoItem of bruto) {
    if (typeof brutoItem !== "object" || brutoItem === null) {
      return erroDeItens("Um dos itens chegou em formato inesperado.");
    }

    const { id, tamanho, qtd } = brutoItem as Record<string, unknown>;

    const produto = typeof id === "string" ? buscarProduto(id) : null;
    if (!produto) return erroDeItens("Há um produto que não existe no catálogo.");

    let tamanhoValido: number | null = null;
    if (tamanho !== null && tamanho !== undefined) {
      if (
        typeof tamanho !== "number" ||
        !(TAMANHOS as readonly number[]).includes(tamanho)
      ) {
        return erroDeItens(`O tamanho de ${produto.nome} não está entre 33 e 41.`);
      }
      tamanhoValido = tamanho;
    }

    if (typeof qtd !== "number" || !Number.isInteger(qtd) || qtd < 1) {
      return erroDeItens(`A quantidade de ${produto.nome} é inválida.`);
    }

    const chave = chaveDoItem(produto.id, tamanhoValido as Tamanho | null);
    const existente = itens.get(chave);

    if (existente) {
      const somada = existente.qtd + qtd;
      if (somada > MAXIMO_POR_ITEM) {
        return erroDeItens(`No máximo ${MAXIMO_POR_ITEM} unidades de ${produto.nome}.`);
      }
      existente.qtd = somada;
      continue;
    }

    if (qtd > MAXIMO_POR_ITEM) {
      return erroDeItens(`No máximo ${MAXIMO_POR_ITEM} unidades de ${produto.nome}.`);
    }

    itens.set(chave, {
      produtoId: produto.id,
      nome: produto.nome,
      tamanho: tamanhoValido,
      precoCentavos: paraCentavos(produto.preco),
      qtd,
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

  const resolvidos = resolverItens(corpo.itens);

  if ("erros" in resolvidos) {
    return { ok: false, erros: { ...erros, ...resolvidos.erros } };
  }

  if (Object.keys(erros).length > 0) {
    return { ok: false, erros };
  }

  const { itens } = resolvidos;
  const subtotalCentavos = itens.reduce(
    (soma, item) => soma + item.precoCentavos * item.qtd,
    0,
  );
  const freteCentavos = paraCentavos(calcularFrete(paraReais(subtotalCentavos)));
  const totalCentavos = subtotalCentavos + freteCentavos;

  const sql = bancoDeDados();
  const texto = (id: string) => (dados[id] ?? "").trim();

  for (let tentativa = 0; tentativa < TENTATIVAS_DE_NUMERO; tentativa++) {
    const numero = gerarNumeroPedido();

    try {
      await sql.begin(async (transacao) => {
        await transacao`
          insert into pedidos (
            numero, nome, email, telefone,
            cep, rua, numero_endereco, complemento, bairro, cidade, uf,
            pagamento, subtotal_centavos, frete_centavos, total_centavos
          ) values (
            ${numero}, ${texto("nome")}, ${texto("email")}, ${texto("telefone")},
            ${texto("cep")}, ${texto("rua")}, ${texto("numero")}, ${texto("complemento")},
            ${texto("bairro")}, ${texto("cidade")}, ${texto("uf").toUpperCase()},
            ${pagamento}, ${subtotalCentavos}, ${freteCentavos}, ${totalCentavos}
          )
        `;

        for (const item of itens) {
          await transacao`
            insert into pedido_itens (
              pedido_id, produto_id, nome, tamanho, preco_centavos, qtd
            ) values (
              (select id from pedidos where numero = ${numero}),
              ${item.produtoId}, ${item.nome}, ${item.tamanho},
              ${item.precoCentavos}, ${item.qtd}
            )
          `;
        }
      });

      return { ok: true, numero, total: paraReais(totalCentavos) };
    } catch (erro) {
      // O número é SC + 6 dígitos: repetir o sorteio resolve o choque raro.
      if ((erro as { code?: string }).code === "23505") continue;
      throw erro;
    }
  }

  return {
    ok: false,
    erros: { geral: "Não consegui gerar um número de pedido. Tente de novo." },
  };
}

export async function buscarResumoPedido(
  numero: string,
): Promise<ResumoPedido | null> {
  if (!NUMERO_PEDIDO.test(numero)) return null;

  const sql = bancoDeDados();

  const [pedido] = await sql<
    {
      numero: string;
      pagamento: string;
      subtotal_centavos: number;
      frete_centavos: number;
      total_centavos: number;
      criado_em: Date;
    }[]
  >`
    select numero, pagamento, subtotal_centavos, frete_centavos, total_centavos, criado_em
    from pedidos
    where numero = ${numero}
  `;

  if (!pedido) return null;

  const itens = await sql<
    { nome: string; tamanho: number | null; preco_centavos: number; qtd: number }[]
  >`
    select nome, tamanho, preco_centavos, qtd
    from pedido_itens
    where pedido_id = (select id from pedidos where numero = ${numero})
    order by id
  `;

  return {
    numero: pedido.numero,
    pagamento: pedido.pagamento,
    subtotal: paraReais(pedido.subtotal_centavos),
    frete: paraReais(pedido.frete_centavos),
    total: paraReais(pedido.total_centavos),
    criadoEm: pedido.criado_em,
    itens: itens.map((item) => ({
      nome: item.nome,
      tamanho: item.tamanho,
      qtd: item.qtd,
      preco: paraReais(item.preco_centavos),
    })),
  };
}
