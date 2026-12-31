import "server-only";

import { bancoDeDados } from "./db";
import { registrarLogAdmin } from "./auditoria";
import type { SessaoUsuario } from "./auth/sessao";
import { GRUPOS_STATUS_PEDIDO, STATUS_ENTREGA, STATUS_PAGAMENTO, STATUS_PEDIDO, STATUS_POR_GRUPO } from "./estados";

export type Dashboard = {
  faturamentoConfirmado: number;
  pedidosTotal: number;
  pedidosAguardando: number;
  pedidosConfirmados: number;
  produtosAtivos: number;
  variantesSemEstoque: number;
  novosClientes30d: number;
  topProdutos: { produtoId: string; nome: string; qtd: number; receita: number }[];
  alertasEstoque: AlertaEstoque[];
  gatewayConfigurado: boolean;
};

export type AlertaEstoque = {
  varianteId: number;
  produtoId: string;
  produtoNome: string;
  cor: string;
  tamanho: number;
  sku: string;
  estoque: number;
  estoqueMinimo: number;
};

export async function obterDashboard(): Promise<Dashboard> {
  const sql = bancoDeDados();
  const [
    [pagamentos],
    [contagemPedidos],
    [contagemProdutos],
    [semEstoque],
    [novosClientes],
    topProdutos,
    alertasEstoque,
  ] = await Promise.all([
    sql<{ faturamento: number | null; aprovados: number | null }[]>`
      select
        coalesce(sum(valor_centavos) filter (where status = 'aprovado'), 0)::int as faturamento,
        count(*) filter (where status = 'aprovado')::int as aprovados
      from pagamentos
    `,
    sql<{ total: number; aguardando: number; confirmados: number }[]>`
      select
        count(*)::int as total,
        count(*) filter (where status = 'Aguardando configuração do pagamento')::int as aguardando,
        count(*) filter (where status not in ('Aguardando configuração do pagamento', 'Cancelado'))::int as confirmados
      from pedidos
    `,
    sql<{ ativos: number }[]>`select count(*)::int as ativos from produtos where ativo = true`,
    sql<{ n: number }[]>`select count(*)::int as n from produto_variantes where estoque <= 0`,
    sql<{ n: number }[]>`
      select count(*)::int as n from usuarios
      where papel = 'cliente' and criado_em >= now() - interval '30 days'
    `,
    sql<{ produto_id: string; nome: string; qtd: number; receita: number }[]>`
      select i.produto_id, max(i.nome) as nome,
             sum(i.qtd)::int as qtd, sum(i.preco_centavos * i.qtd)::int as receita
      from pedido_itens i
      join pedidos p on p.id = i.pedido_id
      where p.status <> 'Cancelado'
      group by i.produto_id
      order by qtd desc, receita desc
      limit 5
    `,
    listarAlertasEstoque(),
  ]);

  return {
    faturamentoConfirmado: (pagamentos?.faturamento ?? 0) / 100,
    pedidosTotal: contagemPedidos?.total ?? 0,
    pedidosAguardando: contagemPedidos?.aguardando ?? 0,
    pedidosConfirmados: contagemPedidos?.confirmados ?? 0,
    produtosAtivos: contagemProdutos?.ativos ?? 0,
    variantesSemEstoque: semEstoque?.n ?? 0,
    novosClientes30d: novosClientes?.n ?? 0,
    topProdutos: topProdutos.map((t) => ({
      produtoId: t.produto_id,
      nome: t.nome,
      qtd: t.qtd,
      receita: t.receita / 100,
    })),
    alertasEstoque,
    gatewayConfigurado: process.env.PAGAMENTO_GATEWAY === "configurado",
  };
}

export async function listarAlertasEstoque(): Promise<AlertaEstoque[]> {
  const sql = bancoDeDados();
  const linhas = await sql<{
    id: number | string;
    produto_id: string;
    produto_nome: string;
    cor: string;
    tamanho: number;
    sku: string;
    estoque: number;
    estoque_minimo: number;
  }[]>`
    select v.id, v.produto_id, p.nome as produto_nome, v.cor, v.tamanho,
           v.sku, v.estoque, e.estoque_minimo
    from produto_variantes v
    join produtos p on p.id = v.produto_id
    join estoque e on e.variante_id = v.id
    where v.estoque <= e.estoque_minimo and p.ativo = true
    order by v.estoque asc, p.nome asc, v.tamanho asc
    limit 50
  `;
  return linhas.map((l) => ({
    varianteId: Number(l.id),
    produtoId: l.produto_id,
    produtoNome: l.produto_nome,
    cor: l.cor,
    tamanho: Number(l.tamanho),
    sku: l.sku,
    estoque: Number(l.estoque),
    estoqueMinimo: Number(l.estoque_minimo),
  }));
}

export type ProdutoAdmin = {
  id: string;
  sku: string;
  slug: string;
  nome: string;
  preco: number;
  precoAntigo: number | null;
  imagem: string;
  galeria: string[];
  tag: string | null;
  categoria: string;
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
  totalEstoque: number;
  variantes: number;
};

export async function listarProdutosAdmin(): Promise<ProdutoAdmin[]> {
  const sql = bancoDeDados();
  const linhas = await sql<{
    id: string; sku: string; slug: string; nome: string; preco_centavos: number;
    preco_antigo_centavos: number | null; imagem: string; galeria: string[] | null;
    tag: string | null; categoria: string; colecao: string; mais_vendido: boolean;
    lancamento: boolean; oferta: boolean; descricao_curta: string;
    descricao_longa: string; materiais: string; cores: unknown; ativo: boolean;
    total_estoque: number; variantes: number; tamanhos: number[] | null;
  }[]>`
    select p.*,
      coalesce((select sum(v.estoque)::int from produto_variantes v where v.produto_id = p.id), 0) as total_estoque,
      coalesce((select count(*)::int from produto_variantes v where v.produto_id = p.id), 0) as variantes,
      (select array_agg(distinct v.tamanho order by v.tamanho) from produto_variantes v where v.produto_id = p.id) as tamanhos
    from produtos p
    order by p.ativo desc, p.id
  `;
  return linhas.map((l) => ({
    id: l.id,
    sku: l.sku,
    slug: l.slug,
    nome: l.nome,
    preco: l.preco_centavos / 100,
    precoAntigo: l.preco_antigo_centavos === null ? null : l.preco_antigo_centavos / 100,
    imagem: l.imagem,
    galeria: l.galeria ?? [l.imagem],
    tag: l.tag,
    categoria: l.categoria,
    colecao: l.colecao,
    maisVendido: l.mais_vendido,
    lancamento: l.lancamento,
    oferta: l.oferta,
    descricaoCurta: l.descricao_curta,
    descricaoLonga: l.descricao_longa,
    materiais: l.materiais,
    cores: Array.isArray(l.cores) ? (l.cores as { nome: string; hex: string }[]) : [],
    tamanhos: (l.tamanhos ?? []).map(Number),
    ativo: l.ativo,
    totalEstoque: Number(l.total_estoque),
    variantes: Number(l.variantes),
  }));
}

export type DadosProduto = {
  id: string;
  sku: string;
  slug: string;
  nome: string;
  preco: number;
  precoAntigo: number | null;
  imagem: string;
  galeria: string[];
  tag: string | null;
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

function urlValida(url: string): boolean {
  return /^\/(imagens|api|produtos)\/[A-Za-z0-9._\/-]+$/.test(url) || /^https:\/\/[^\s]+$/.test(url);
}

export function validarProduto(bruto: unknown): { ok: true; dados: DadosProduto } | { ok: false; erros: Record<string, string> } {
  if (typeof bruto !== "object" || bruto === null) return { ok: false, erros: { geral: "Dados inválidos." } };
  const c = bruto as Record<string, unknown>;
  const texto = (k: string) => (typeof c[k] === "string" ? (c[k] as string).trim() : "");
  const numero = (k: string) => Number(c[k]);
  const erros: Record<string, string> = {};

  const id = texto("id");
  if (!/^[a-z0-9][a-z0-9_-]{1,30}$/.test(id)) erros.id = "Use um identificador com 2 a 31 letras minúsculas, números, hífen ou sublinhado.";
  const sku = texto("sku");
  if (!/^[A-Za-z0-9._-]{2,40}$/.test(sku)) erros.sku = "Informe um SKU válido.";
  const nome = texto("nome");
  if (nome.length < 3 || nome.length > 120) erros.nome = "Informe o nome do produto (3 a 120 caracteres).";
  const slug =
    texto("slug") ||
    nome
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100) {
    erros.slug = "Informe um slug amigável (letras minúsculas, números e hífens).";
  }
  const preco = numero("preco");
  if (!Number.isFinite(preco) || preco < 1 || preco > 10000) erros.preco = "Informe um preço entre R$ 1,00 e R$ 10.000,00.";
  const precoAntigo = c.precoAntigo === null || c.precoAntigo === "" || c.precoAntigo === undefined ? null : numero("precoAntigo");
  if (precoAntigo !== null && (!Number.isFinite(precoAntigo) || precoAntigo <= preco)) {
    erros.precoAntigo = "O preço original deve ser maior que o preço de venda.";
  }
  const categoria = texto("categoria");
  if (categoria !== "Feminino" && categoria !== "Infantil") erros.categoria = "Escolha Feminino ou Infantil.";
  const colecao = texto("colecao");
  if (colecao.length < 2 || colecao.length > 60) erros.colecao = "Informe a coleção.";

  const imagem = texto("imagem");
  if (!urlValida(imagem)) erros.imagem = "Informe uma imagem local válida ou URL HTTPS.";
  const galeriaBruta = Array.isArray(c.galeria) ? c.galeria.filter((v): v is string => typeof v === "string") : [];
  const galeria = [...new Set([imagem, ...galeriaBruta.map((g) => g.trim()).filter(urlValida)])].slice(0, 8);

  const coresBrutas = Array.isArray(c.cores) ? c.cores : [];
  const cores: { nome: string; hex: string }[] = coresBrutas
    .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
    .map((x) => ({ nome: String(x.nome ?? "").trim(), hex: String(x.hex ?? "").trim() }))
    .filter((x) => x.nome.length >= 2 && x.nome.length <= 40 && /^#[0-9a-fA-F]{6}$/.test(x.hex));
  if (cores.length === 0) erros.cores = "Cadastre ao menos uma cor com código hexadecimal válido (#RRGGBB).";

  const tamanhos = Array.isArray(c.tamanhos)
    ? [...new Set(c.tamanhos.map((t) => Number(t)).filter((t) => Number.isInteger(t) && t >= 25 && t <= 50))].sort((a, b) => a - b)
    : [];
  if (tamanhos.length === 0) erros.tamanhos = "Selecione ao menos um tamanho.";
  if (texto("descricaoCurta").length < 5) erros.descricaoCurta = "Informe a descrição curta.";
  if (texto("descricaoLonga").length < 15) erros.descricaoLonga = "Informe a descrição completa.";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    dados: {
      id,
      sku,
      slug,
      nome,
      preco,
      precoAntigo,
      imagem,
      galeria,
      tag: texto("tag") || null,
      categoria: categoria as "Feminino" | "Infantil",
      colecao,
      maisVendido: Boolean(c.maisVendido),
      lancamento: Boolean(c.lancamento),
      oferta: Boolean(c.oferta) || precoAntigo !== null,
      descricaoCurta: texto("descricaoCurta"),
      descricaoLonga: texto("descricaoLonga"),
      materiais: texto("materiais"),
      cores,
      tamanhos,
      ativo: c.ativo !== false,
    },
  };
}

const slugCor = (nome: string) =>
  nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");

export async function salvarProdutoAdmin(
  sessao: SessaoUsuario,
  bruto: unknown,
  edicao: boolean,
): Promise<{ ok: true; id: string } | { ok: false; erros: Record<string, string> }> {
  const validado = validarProduto(bruto);
  if (!validado.ok) return validado;
  const d = validado.dados;
  const sql = bancoDeDados();

  try {
    await sql.begin(async (tx) => {
      if (edicao) {
        await tx`
          update produtos set
            sku = ${d.sku}, slug = ${d.slug}, nome = ${d.nome}, preco_centavos = ${Math.round(d.preco * 100)},
            preco_antigo_centavos = ${d.precoAntigo === null ? null : Math.round(d.precoAntigo * 100)},
            imagem = ${d.imagem}, galeria = ${d.galeria}, tag = ${d.tag},
            categoria = ${d.categoria}, colecao = ${d.colecao},
            mais_vendido = ${d.maisVendido}, lancamento = ${d.lancamento}, oferta = ${d.oferta},
            descricao_curta = ${d.descricaoCurta}, descricao_longa = ${d.descricaoLonga},
            materiais = ${d.materiais}, cores = ${tx.json(d.cores)}::jsonb,
            ativo = ${d.ativo}, atualizado_em = now()
          where id = ${d.id}
        `;
      } else {
        await tx`
          insert into produtos (
            id, sku, slug, nome, preco_centavos, preco_antigo_centavos,
            imagem, galeria, tag, categoria, colecao,
            mais_vendido, lancamento, oferta,
            descricao_curta, descricao_longa, materiais, cores, ativo
          ) values (
            ${d.id}, ${d.sku}, ${d.slug}, ${d.nome}, ${Math.round(d.preco * 100)},
            ${d.precoAntigo === null ? null : Math.round(d.precoAntigo * 100)},
            ${d.imagem}, ${d.galeria}, ${d.tag}, ${d.categoria}, ${d.colecao},
            ${d.maisVendido}, ${d.lancamento}, ${d.oferta},
            ${d.descricaoCurta}, ${d.descricaoLonga}, ${d.materiais},
            ${tx.json(d.cores)}::jsonb, ${d.ativo}
          )
        `;
      }

      await tx`
        update produtos set categoria_id = (select id from categorias where nome = ${d.categoria})
        where id = ${d.id}
      `;

      for (const cor of d.cores) {
        await tx`
          insert into cores (nome, hex) values (${cor.nome}, ${cor.hex})
          on conflict (nome) do update set hex = excluded.hex
        `;
      }
      await tx`delete from imagens_produtos where produto_id = ${d.id}`;
      for (let i = 0; i < d.galeria.length; i++) {
        await tx`
          insert into imagens_produtos (produto_id, url, ordem)
          values (${d.id}, ${d.galeria[i]}, ${i})
          on conflict (produto_id, url) do nothing
        `;
      }

      // Preserva estoque e histórico das variantes já existentes; cria apenas combinações novas.
      for (const cor of d.cores) {
        for (const tamanho of d.tamanhos) {
          await tx`
            insert into cores (nome, hex) values (${cor.nome}, ${cor.hex})
            on conflict (nome) do nothing
          `;
          await tx`
            insert into numeracoes (tamanho, faixa) values (${tamanho}, ${d.categoria})
            on conflict (tamanho) do nothing
          `;
          const skuVariante = `${d.sku}-${slugCor(cor.nome)}-${tamanho}`;
          const [v] = await tx<{ id: number | string }[]>`
            insert into produto_variantes (produto_id, cor, codigo_cor, tamanho, sku, estoque)
            values (${d.id}, ${cor.nome}, ${cor.hex}, ${tamanho}, ${skuVariante}, 0)
            on conflict (produto_id, cor, tamanho) do update set codigo_cor = excluded.codigo_cor
            returning id
          `;
          await tx`
            insert into estoque (variante_id) values (${v.id})
            on conflict (variante_id) do nothing
          `;
        }
      }
    });

    await registrarLogAdmin(sessao, edicao ? "produto.atualizar" : "produto.criar", "produtos", d.id, {
      nome: d.nome, preco: d.preco, cores: d.cores.length, tamanhos: d.tamanhos.length, ativo: d.ativo,
    });
    return { ok: true, id: d.id };
  } catch (erro) {
    console.error("[admin] falha ao salvar produto:", erro);
    return { ok: false, erros: { geral: "Não foi possível salvar o produto. Verifique se o SKU ou ID já existe." } };
  }
}

export async function alternarStatusProduto(
  sessao: SessaoUsuario,
  id: string,
  ativo: boolean,
): Promise<boolean> {
  const sql = bancoDeDados();
  const linhas = await sql`
    update produtos set ativo = ${ativo}, atualizado_em = now() where id = ${id} returning id
  `;
  if (linhas.length > 0) {
    await registrarLogAdmin(sessao, ativo ? "produto.ativar" : "produto.desativar", "produtos", id, { ativo });
  }
  return linhas.length > 0;
}

export type VarianteAdmin = {
  id: number;
  produtoId: string;
  produtoNome: string;
  cor: string;
  codigoCor: string;
  tamanho: number;
  sku: string;
  estoque: number;
  estoqueMinimo: number;
  atualizadoEm: Date;
};

export async function listarVariantesAdmin(filtro = ""): Promise<VarianteAdmin[]> {
  const sql = bancoDeDados();
  const termo = filtro.trim();
  const linhas = await sql<{
    id: number | string; produto_id: string; produto_nome: string; cor: string;
    codigo_cor: string; tamanho: number; sku: string; estoque: number;
    estoque_minimo: number; atualizado_em: Date;
  }[]>`
    select v.id, v.produto_id, p.nome as produto_nome, v.cor, v.codigo_cor,
           v.tamanho, v.sku, v.estoque, e.estoque_minimo, e.atualizado_em
    from produto_variantes v
    join produtos p on p.id = v.produto_id
    join estoque e on e.variante_id = v.id
    where ${termo === "" ? sql`true` : sql`(p.nome ilike ${`%${termo}%`} or v.sku ilike ${`%${termo}%`} or v.cor ilike ${`%${termo}%`})`}
    order by p.nome, v.cor, v.tamanho
    limit 300
  `;
  return linhas.map((l) => ({
    id: Number(l.id),
    produtoId: l.produto_id,
    produtoNome: l.produto_nome,
    cor: l.cor,
    codigoCor: l.codigo_cor,
    tamanho: Number(l.tamanho),
    sku: l.sku,
    estoque: Number(l.estoque),
    estoqueMinimo: Number(l.estoque_minimo),
    atualizadoEm: l.atualizado_em,
  }));
}

export type Movimentacao = {
  id: number;
  varianteId: number;
  produtoNome: string;
  cor: string;
  tamanho: number;
  tipo: string;
  quantidade: number;
  estoqueAnterior: number;
  estoquePosterior: number;
  motivo: string;
  responsavel: string;
  criadoEm: Date;
};

export async function listarMovimentacoes(limite = 100): Promise<Movimentacao[]> {
  const sql = bancoDeDados();
  const linhas = await sql<{
    id: number | string; variante_id: number | string; produto_nome: string; cor: string;
    tamanho: number; tipo: string; quantidade: number; estoque_anterior: number;
    estoque_posterior: number; motivo: string; responsavel: string; criado_em: Date;
  }[]>`
    select m.id, m.variante_id, p.nome as produto_nome, v.cor, v.tamanho,
           m.tipo, m.quantidade, m.estoque_anterior, m.estoque_posterior,
           m.motivo, m.responsavel, m.criado_em
    from movimentacoes_estoque m
    join produto_variantes v on v.id = m.variante_id
    join produtos p on p.id = v.produto_id
    order by m.criado_em desc, m.id desc
    limit ${limite}
  `;
  return linhas.map((l) => ({
    id: Number(l.id),
    varianteId: Number(l.variante_id),
    produtoNome: l.produto_nome,
    cor: l.cor,
    tamanho: Number(l.tamanho),
    tipo: l.tipo,
    quantidade: Number(l.quantidade),
    estoqueAnterior: Number(l.estoque_anterior),
    estoquePosterior: Number(l.estoque_posterior),
    motivo: l.motivo,
    responsavel: l.responsavel,
    criadoEm: l.criado_em,
  }));
}

export async function registrarMovimentacao(
  sessao: SessaoUsuario,
  bruto: unknown,
): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (typeof bruto !== "object" || bruto === null) return { ok: false, erro: "Dados inválidos." };
  const c = bruto as Record<string, unknown>;
  const varianteId = Number(c.varianteId);
  const tipo = String(c.tipo ?? "");
  const quantidade = Number(c.quantidade);
  const motivo = String(c.motivo ?? "").trim().slice(0, 200);

  if (!Number.isInteger(varianteId) || varianteId <= 0) return { ok: false, erro: "Variante inválida." };
  if (!["entrada", "saida", "ajuste"].includes(tipo)) return { ok: false, erro: "Tipo de movimentação inválido." };
  if (!Number.isInteger(quantidade) || quantidade < 0 || quantidade > 10000) return { ok: false, erro: "Quantidade inválida." };
  if (tipo !== "ajuste" && quantidade === 0) return { ok: false, erro: "Informe uma quantidade maior que zero." };

  const sql = bancoDeDados();
  try {
    await sql.begin(async (tx) => {
      const [v] = await tx<{ id: number | string; estoque: number; sku: string }[]>`
        select id, estoque, sku from produto_variantes where id = ${varianteId} for update
      `;
      if (!v) throw new Error("VARIANTE_NAO_ENCONTRADA");
      const anterior = Number(v.estoque);
      const posterior = tipo === "entrada" ? anterior + quantidade : tipo === "saida" ? anterior - quantidade : quantidade;
      if (posterior < 0) throw new Error("ESTOQUE_NEGATIVO");

      await tx`update produto_variantes set estoque = ${posterior} where id = ${varianteId}`;
      await tx`
        insert into movimentacoes_estoque (
          variante_id, tipo, quantidade, estoque_anterior, estoque_posterior,
          motivo, responsavel
        ) values (${varianteId}, ${tipo}, ${quantidade}, ${anterior}, ${posterior}, ${motivo}, ${sessao.email})
      `;
      await tx`update estoque set atualizado_em = now() where variante_id = ${varianteId}`;
    });
    await registrarLogAdmin(sessao, `estoque.${tipo}`, "produto_variantes", varianteId, { quantidade, motivo });
    return { ok: true };
  } catch (erro) {
    const msg = erro instanceof Error ? erro.message : "";
    if (msg === "ESTOQUE_NEGATIVO") return { ok: false, erro: "Saída maior que o estoque disponível." };
    if (msg === "VARIANTE_NAO_ENCONTRADA") return { ok: false, erro: "Variante não encontrada." };
    console.error("[admin] falha na movimentação:", erro);
    return { ok: false, erro: "Não foi possível registrar a movimentação." };
  }
}

export async function atualizarEstoqueMinimo(
  sessao: SessaoUsuario,
  varianteId: number,
  minimo: number,
): Promise<boolean> {
  if (!Number.isInteger(varianteId) || varianteId <= 0 || !Number.isInteger(minimo) || minimo < 0 || minimo > 10000) {
    return false;
  }
  const sql = bancoDeDados();
  const linhas = await sql`
    update estoque set estoque_minimo = ${minimo}, atualizado_em = now()
    where variante_id = ${varianteId} returning variante_id
  `;
  if (linhas.length > 0) {
    await registrarLogAdmin(sessao, "estoque.minimo", "estoque", varianteId, { estoque_minimo: minimo });
    return true;
  }
  return false;
}

export type PedidoAdmin = {
  id: number;
  numero: string;
  nome: string;
  cpf: string;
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
  status: string;
  descontoCentavos: number;
  subtotalCentavos: number;
  freteCentavos: number;
  totalCentavos: number;
  criadoEm: Date;
  statusPagamento: string | null;
  gateway: string | null;
  identificadorPagamento: string | null;
  statusEntrega: string | null;
  transportadora: string | null;
  codigoRastreio: string | null;
  previsaoEntrega: string | null;
  itens: { nome: string; cor: string; tamanho: number | null; sku: string; qtd: number; precoCentavos: number }[];
};

export async function listarPedidosAdmin(filtros: { status?: string; busca?: string } = {}): Promise<PedidoAdmin[]> {
  const sql = bancoDeDados();
  const status = filtros.status?.trim() ?? "";
  const busca = filtros.busca?.trim() ?? "";
  const grupos = GRUPOS_STATUS_PEDIDO.map((g) => g.valor as string);
  const statusDoGrupo =
    status in STATUS_POR_GRUPO
      ? STATUS_POR_GRUPO[status as keyof typeof STATUS_POR_GRUPO]
      : null;
  const condicaoStatus =
    status && status !== "todos" && grupos.includes(status)
      ? statusDoGrupo
        ? sql`p.status = any(${[...statusDoGrupo]})`
        : sql`p.status = ${status}`
      : sql`true`;
  const condicaoBusca = busca
    ? sql`(p.nome ilike ${`%${busca}%`} or p.email ilike ${`%${busca}%`} or p.numero ilike ${`%${busca}%`})`
    : sql`true`;

  const linhas = await sql<{
    id: number | string; numero: string; nome: string; cpf: string; email: string;
    telefone: string; cep: string; rua: string; numero_endereco: string;
    complemento: string; bairro: string; cidade: string; uf: string;
    pagamento: string; status: string;
    desconto_centavos: number; subtotal_centavos: number; frete_centavos: number;
    total_centavos: number; criado_em: Date;
    status_pagamento: string | null; gateway: string | null; identificador: string | null;
    status_entrega: string | null; transportadora: string | null;
    codigo_rastreio: string | null; previsao_entrega: string | null;
  }[]>`
    select p.*, pg.status as status_pagamento, pg.gateway, pg.identificador,
           en.status as status_entrega, en.transportadora, en.codigo_rastreio,
           to_char(en.previsao_entrega, 'YYYY-MM-DD') as previsao_entrega
    from pedidos p
    left join pagamentos pg on pg.pedido_id = p.id
    left join entregas en on en.pedido_id = p.id
    where ${condicaoStatus} and ${condicaoBusca}
    order by p.criado_em desc
    limit 1000
  `;
  const itens = await sql<{
    pedido_id: number | string; nome: string; cor: string; tamanho: number | null;
    sku: string; qtd: number; preco_centavos: number;
  }[]>`
    select pedido_id, nome, cor, tamanho, sku, qtd, preco_centavos
    from pedido_itens order by id
  `;
  const porPedido = new Map<number, PedidoAdmin["itens"]>();
  for (const i of itens) {
    const pid = Number(i.pedido_id);
    if (!porPedido.has(pid)) porPedido.set(pid, []);
    porPedido.get(pid)!.push({
      nome: i.nome, cor: i.cor, tamanho: i.tamanho, sku: i.sku,
      qtd: Number(i.qtd), precoCentavos: Number(i.preco_centavos),
    });
  }
  return linhas.map((l) => ({
    id: Number(l.id),
    numero: l.numero,
    nome: l.nome,
    cpf: l.cpf,
    email: l.email,
    telefone: l.telefone,
    cep: l.cep,
    rua: l.rua,
    numeroEndereco: l.numero_endereco,
    complemento: l.complemento,
    bairro: l.bairro,
    cidade: l.cidade,
    uf: l.uf,
    pagamento: l.pagamento,
    status: l.status,
    descontoCentavos: Number(l.desconto_centavos),
    subtotalCentavos: Number(l.subtotal_centavos),
    freteCentavos: Number(l.frete_centavos),
    totalCentavos: Number(l.total_centavos),
    criadoEm: l.criado_em,
    statusPagamento: l.status_pagamento,
    gateway: l.gateway,
    identificadorPagamento: l.identificador,
    statusEntrega: l.status_entrega,
    transportadora: l.transportadora,
    codigoRastreio: l.codigo_rastreio,
    previsaoEntrega: l.previsao_entrega,
    itens: porPedido.get(Number(l.id)) ?? [],
  }));
}

export async function atualizarPedidoAdmin(
  sessao: SessaoUsuario,
  numero: string,
  bruto: unknown,
): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (typeof bruto !== "object" || bruto === null) return { ok: false, erro: "Dados inválidos." };
  const c = bruto as Record<string, unknown>;
  const status = String(c.status ?? "");
  const statusPagamento = c.statusPagamento ? String(c.statusPagamento) : undefined;
  const statusEntrega = c.statusEntrega ? String(c.statusEntrega) : undefined;
  const transportadora = c.transportadora !== undefined ? String(c.transportadora).trim().slice(0, 80) : undefined;
  const codigoRastreio = c.codigoRastreio !== undefined ? String(c.codigoRastreio).trim().slice(0, 80) : undefined;
  const previsaoEntrega = c.previsaoEntrega !== undefined ? String(c.previsaoEntrega).trim() : undefined;
  const nota = String(c.nota ?? "").trim().slice(0, 200);

  if (!STATUS_PEDIDO.includes(status as (typeof STATUS_PEDIDO)[number])) {
    return { ok: false, erro: "Status do pedido inválido." };
  }
  if (statusPagamento && !STATUS_PAGAMENTO.includes(statusPagamento as (typeof STATUS_PAGAMENTO)[number])) {
    return { ok: false, erro: "Status de pagamento inválido." };
  }
  if (statusEntrega && !STATUS_ENTREGA.includes(statusEntrega as (typeof STATUS_ENTREGA)[number])) {
    return { ok: false, erro: "Status de entrega inválido." };
  }
  if (previsaoEntrega && (!/^\d{4}-\d{2}-\d{2}$/.test(previsaoEntrega) || Number.isNaN(Date.parse(previsaoEntrega)))) {
    return { ok: false, erro: "Previsão de entrega deve estar no formato AAAA-MM-DD." };
  }

  const sql = bancoDeDados();
  const detalhes: Record<string, unknown> = { status };
  try {
    await sql.begin(async (tx) => {
      const [pedido] = await tx<{ id: number | string }[]>`
        update pedidos set status = ${status}, atualizado_em = now()
        where numero = ${numero} returning id
      `;
      if (!pedido) throw new Error("PEDIDO_NAO_ENCONTRADO");
      const pedidoId = Number(pedido.id);

      if (statusPagamento) {
        await tx`
          update pagamentos set status = ${statusPagamento}, gateway = 'registro_manual_admin', atualizado_em = now()
          where pedido_id = ${pedidoId}
        `;
        detalhes.statusPagamento = statusPagamento;
      }
      if (statusEntrega || transportadora !== undefined || codigoRastreio !== undefined || previsaoEntrega !== undefined || nota) {
        await tx`
          update entregas set
            status = coalesce(${statusEntrega ?? null}, status),
            transportadora = coalesce(nullif(${transportadora ?? ""}, ''), transportadora),
            codigo_rastreio = coalesce(${codigoRastreio ?? null}, codigo_rastreio),
            previsao_entrega = coalesce(${previsaoEntrega || null}, previsao_entrega),
            historico = historico || ${tx.json([
              { data: new Date().toISOString(), descricao: nota || `Atualização administrativa: ${statusEntrega ?? status}`, demonstracao: false },
            ])}::jsonb,
            atualizado_em = now()
          where pedido_id = ${pedidoId}
        `;
        Object.assign(detalhes, { statusEntrega, transportadora, codigoRastreio, previsaoEntrega, nota });
      }
    });
    await registrarLogAdmin(sessao, "pedido.atualizar", "pedidos", numero, detalhes);
    return { ok: true };
  } catch (erro) {
    if (erro instanceof Error && erro.message === "PEDIDO_NAO_ENCONTRADO") {
      return { ok: false, erro: "Pedido não encontrado." };
    }
    console.error("[admin] falha ao atualizar pedido:", erro);
    return { ok: false, erro: "Não foi possível atualizar o pedido." };
  }
}

export type ClienteAdmin = {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  telefone: string;
  papel: string;
  ativo: boolean;
  cidade: string;
  uf: string;
  pedidos: number;
  totalGasto: number;
  criadoEm: Date;
};

export async function listarClientesAdmin(): Promise<ClienteAdmin[]> {
  const sql = bancoDeDados();
  const linhas = await sql<{
    id: number | string; nome: string; email: string; cpf: string; telefone: string;
    papel: string; ativo: boolean; cidade: string; uf: string;
    pedidos: number; total_gasto: number; criado_em: Date;
  }[]>`
    select u.id, u.nome, u.email, u.cpf, u.telefone, u.papel, u.ativo,
           u.cidade, u.uf, u.criado_em,
           coalesce((select count(*)::int from pedidos p where p.usuario_id = u.id or lower(p.email) = lower(u.email)), 0) as pedidos,
           coalesce((select sum(p.total_centavos)::int from pedidos p
                     where (p.usuario_id = u.id or lower(p.email) = lower(u.email)) and p.status <> 'Cancelado'), 0) as total_gasto
    from usuarios u
    order by u.criado_em desc
    limit 200
  `;
  return linhas.map((l) => ({
    id: Number(l.id),
    nome: l.nome,
    email: l.email,
    cpf: l.cpf,
    telefone: l.telefone,
    papel: l.papel,
    ativo: l.ativo,
    cidade: l.cidade,
    uf: l.uf,
    pedidos: Number(l.pedidos),
    totalGasto: Number(l.total_gasto) / 100,
    criadoEm: l.criado_em,
  }));
}

export async function listarLogsAdmin(limite = 100) {
  const sql = bancoDeDados();
  const linhas = await sql<{
    id: number | string; neon_user_id: string; acao: string; entidade: string;
    entidade_id: string; detalhes: unknown; ip: string; criado_em: Date;
  }[]>`
    select id, neon_user_id, acao, entidade, entidade_id, detalhes, ip, criado_em
    from logs_admin order by criado_em desc, id desc limit ${limite}
  `;
  return linhas.map((l) => ({
    id: Number(l.id),
    neonUserId: l.neon_user_id,
    acao: l.acao,
    entidade: l.entidade,
    entidadeId: l.entidade_id,
    detalhes: l.detalhes,
    ip: l.ip,
    criadoEm: l.criado_em,
  }));
}
