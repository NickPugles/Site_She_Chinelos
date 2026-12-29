import "dotenv/config";
import { readFileSync } from "node:fs";
import type { ProdutoInicial, Tamanho } from "../lib/catalogo";
import { calcularFrete } from "../lib/carrinho";
import { db } from "./db";

const CATALOGO_INICIAL = JSON.parse(
  readFileSync(new URL("../db/catalogo-inicial.json", import.meta.url), "utf8"),
) as ProdutoInicial[];

type ItemSeed = {
  id: string;
  tamanho: Tamanho | null;
  qtd: number;
};

type PedidoSeed = {
  numero: string;
  nome: string;
  email: string;
  telefone: string;
  cep: string;
  rua: string;
  numeroEndereco: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  pagamento: string;
  itens: ItemSeed[];
};

// Números fixos e válidos pela mesma regra do checkout (SC + 6 dígitos), para
// que rodar o seed duas vezes não crie pedidos duplicados.
const PEDIDOS: PedidoSeed[] = [
  {
    numero: "SC000001",
    nome: "Ana Silva",
    email: "ana@exemplo.test",
    telefone: "11 99999-0001",
    cep: "01310-100",
    rua: "Avenida Paulista",
    numeroEndereco: "100",
    complemento: "Apto 1",
    bairro: "Bela Vista",
    cidade: "São Paulo",
    uf: "SP",
    pagamento: "Pix",
    itens: [
      { id: "p1", tamanho: 38, qtd: 2 },
      { id: "p8", tamanho: 35, qtd: 1 },
    ],
  },
  {
    numero: "SC000002",
    nome: "Bruno Souza",
    email: "bruno@exemplo.test",
    telefone: "21 98888-0002",
    cep: "20040-005",
    rua: "Avenida Rio Branco",
    numeroEndereco: "25",
    complemento: "",
    bairro: "Centro",
    cidade: "Rio de Janeiro",
    uf: "RJ",
    pagamento: "Cartão de crédito",
    itens: [{ id: "p2", tamanho: 40, qtd: 1 }],
  },
  {
    numero: "SC000003",
    nome: "Carla Lima",
    email: "carla@exemplo.test",
    telefone: "31 97777-0003",
    cep: "30130-011",
    rua: "Rua dos Timbiras",
    numeroEndereco: "310",
    complemento: "Loja 2",
    bairro: "Centro",
    cidade: "Belo Horizonte",
    uf: "MG",
    pagamento: "Boleto",
    itens: [
      { id: "p3", tamanho: 36, qtd: 1 },
      { id: "p5", tamanho: 37, qtd: 2 },
    ],
  },
  {
    numero: "SC000004",
    nome: "Diego Rocha",
    email: "diego@exemplo.test",
    telefone: "41 96666-0004",
    cep: "80010-010",
    rua: "Rua XV de Novembro",
    numeroEndereco: "500",
    complemento: "",
    bairro: "Centro",
    cidade: "Curitiba",
    uf: "PR",
    pagamento: "Pix",
    itens: [
      { id: "p6", tamanho: 39, qtd: 2 },
      { id: "p7", tamanho: 34, qtd: 1 },
    ],
  },
  {
    numero: "SC000005",
    nome: "Elisa Martins",
    email: "elisa@exemplo.test",
    telefone: "51 95555-0005",
    cep: "90010-001",
    rua: "Avenida Independência",
    numeroEndereco: "80",
    complemento: "Casa 3",
    bairro: "Independência",
    cidade: "Porto Alegre",
    uf: "RS",
    pagamento: "Cartão de débito",
    itens: [
      { id: "p4", tamanho: 41, qtd: 1 },
      { id: "p8", tamanho: 33, qtd: 2 },
    ],
  },
];

const PRODUTOS_INICIAIS = new Map(CATALOGO_INICIAL.map((p) => [p.id, p]));

async function sincronizarProdutos(): Promise<void> {
  for (const produto of CATALOGO_INICIAL) {
    const existente = await db.orm.public.Produto.first({ id: produto.id });
    if (existente) continue;

    await db.orm.public.Produto.create({
      id: produto.id,
      sku: produto.sku,
      slug: produto.slug,
      nome: produto.nome,
      precoCentavos: produto.precoCentavos,
      precoAntigoCentavos: produto.precoAntigoCentavos,
      imagem: produto.imagem,
      galeria: produto.galeria,
      tag: produto.tag,
      categoria: produto.categoria,
      colecao: produto.colecao,
      avaliacaoDecimas: produto.avaliacaoDecimas,
      totalAvaliacoes: produto.totalAvaliacoes,
      maisVendido: produto.maisVendido,
      lancamento: produto.lancamento,
      oferta: produto.oferta,
      descricaoCurta: produto.descricaoCurta,
      descricaoLonga: produto.descricaoLonga,
      materiais: produto.materiais,
      cores: produto.cores,
    });
  }
}

async function semear(): Promise<void> {
  await sincronizarProdutos();
  let criados = 0;

  for (const pedido of PEDIDOS) {
    const existente = await db.orm.public.Pedido.first({
      numero: pedido.numero,
    });

    if (existente) {
      console.log(`${pedido.numero} já existia; mantido.`);
      continue;
    }

    let usuario = await db.orm.public.Usuario.first({ email: pedido.email });
    if (!usuario) {
      usuario = await db.orm.public.Usuario.create({
        nome: pedido.nome,
        email: pedido.email,
        telefone: pedido.telefone,
        cep: pedido.cep,
        rua: pedido.rua,
        numeroEndereco: pedido.numeroEndereco,
        complemento: pedido.complemento,
        bairro: pedido.bairro,
        cidade: pedido.cidade,
        uf: pedido.uf,
      });
    }

    const itens = pedido.itens.map((item) => {
      const produto = PRODUTOS_INICIAIS.get(item.id);
      if (!produto) {
        throw new Error(`Produto ${item.id} não está no catálogo.`);
      }

      return {
        produtoId: produto.id,
        nome: produto.nome,
        tamanho: item.tamanho,
        precoCentavos: produto.precoCentavos,
        qtd: item.qtd,
      };
    });

    const subtotalCentavos = itens.reduce(
      (soma, item) => soma + item.precoCentavos * item.qtd,
      0,
    );
    const freteCentavos = Math.round(calcularFrete(subtotalCentavos / 100) * 100);

    await db.transaction(async (tx) => {
      await tx.orm.public.Pedido.create({
        numero: pedido.numero,
        usuarioId: usuario.id,
        nome: pedido.nome,
        email: pedido.email,
        telefone: pedido.telefone,
        cep: pedido.cep,
        rua: pedido.rua,
        numeroEndereco: pedido.numeroEndereco,
        complemento: pedido.complemento,
        bairro: pedido.bairro,
        cidade: pedido.cidade,
        uf: pedido.uf,
        pagamento: pedido.pagamento,
        subtotalCentavos,
        freteCentavos,
        totalCentavos: subtotalCentavos + freteCentavos,
        itens: (relacao) =>
          relacao.create(
            itens.map(({ produtoId, nome, tamanho, precoCentavos, qtd }) => ({
              produtoId,
              nome,
              tamanho,
              precoCentavos,
              qtd,
            })),
          ),
      });
    });

    for (const item of itens) {
      const produto = await db.orm.public.Produto.first({ id: item.produtoId });
      if (produto && produto.usuarioId === null) {
        await db.orm.public.Produto.where({ id: item.produtoId }).updateFirst({
          usuarioId: usuario.id,
        });
      }
    }

    criados++;
    console.log(`${pedido.numero} criado com ${itens.length} item(ns).`);
  }

  console.log(
    `Seed concluído: ${criados} pedido(s) criado(s), ${PEDIDOS.length - criados} já existiam.`,
  );
}

semear()
  .catch((erro: unknown) => {
    console.error(
      "Falha no seed:",
      erro instanceof Error ? erro.message : String(erro),
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
