import "server-only";

import { bancoDeDados } from "./db";
import { auth } from "./auth/server";
import { validarCPF, type DadosCheckout } from "./checkout";
import { sincronizarUsuarioDaSessao, type Usuario } from "./usuarios";
import type { SessaoUsuario } from "./auth/sessao";

export type Endereco = {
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

export type PedidoDoCliente = {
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
  criadoEm: Date;
  itens: { nome: string; cor: string; tamanho: number | null; qtd: number; preco: number }[];
};

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

export function validarPerfil(dados: DadosCheckout): Record<string, string> {
  const erros: Record<string, string> = {};
  if (texto(dados.nome).length < 3) erros.nome = "Informe seu nome completo.";
  if (texto(dados.cpf) && !validarCPF(dados.cpf)) erros.cpf = "Informe um CPF válido.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto(dados.email))) {
    erros.email = "Informe um e-mail válido.";
  }
  const tel = apenasDigitos(texto(dados.telefone));
  if (tel.length < 10 || tel.length > 11) erros.telefone = "Informe um telefone com DDD.";
  const cep = apenasDigitos(texto(dados.cep));
  if (cep.length !== 8) erros.cep = "Informe um CEP válido.";
  for (const [campo, mensagem] of [
    ["rua", "Informe a rua."],
    ["numero", "Informe o número."],
    ["bairro", "Informe o bairro."],
    ["cidade", "Informe a cidade."],
  ] as const) {
    if (!texto(dados[campo])) erros[campo] = mensagem;
  }
  if (!/^[A-Za-z]{2}$/.test(texto(dados.uf))) erros.uf = "Informe a UF com 2 letras.";
  return erros;
}

export function validarEndereco(dados: DadosCheckout): Record<string, string> {
  const erros: Record<string, string> = {};
  if (apenasDigitos(texto(dados.cep)).length !== 8) erros.cep = "Informe um CEP válido.";
  for (const [campo, mensagem] of [
    ["rua", "Informe a rua."],
    ["numero", "Informe o número."],
    ["bairro", "Informe o bairro."],
    ["cidade", "Informe a cidade."],
  ] as const) {
    if (!texto(dados[campo])) erros[campo] = mensagem;
  }
  if (!/^[A-Za-z]{2}$/.test(texto(dados.uf))) erros.uf = "Informe a UF com 2 letras.";
  return erros;
}

export async function buscarPerfil(sessao: SessaoUsuario): Promise<{
  usuario: Usuario;
  enderecos: Endereco[];
  pedidos: PedidoDoCliente[];
  favoritos: string[];
  lgpdAceitaEm: Date | null;
}> {
  const usuarioId = await sincronizarUsuarioDaSessao(sessao);
  const sql = bancoDeDados();

  const [linha] = await sql<{
    id: string | number;
    nome: string;
    cpf: string;
    email: string;
    telefone: string;
    cep: string;
    rua: string;
    numero_endereco: string;
    complemento: string;
    bairro: string;
    cidade: string;
    uf: string;
    criado_em: Date;
  }[]>`
    select id, nome, cpf, email, telefone, cep, rua, numero_endereco,
           complemento, bairro, cidade, uf, criado_em
    from usuarios where id = ${usuarioId}
  `;

  const [enderecos, pedidos, favoritos, cliente] = await Promise.all([
    sql<{
      id: string | number; rotulo: string; destinatario: string; cep: string;
      rua: string; numero: string; complemento: string; bairro: string;
      cidade: string; uf: string; principal: boolean;
    }[]>`
      select id, rotulo, destinatario, cep, rua, numero, complemento, bairro, cidade, uf, principal
      from enderecos where usuario_id = ${usuarioId}
      order by principal desc, criado_em desc
    `,
    listarPedidosDoCliente(sessao, usuarioId),
    sql<{ produto_id: string }[]>`
      select produto_id from favoritos where neon_user_id = ${sessao.neonUserId} order by criado_em desc
    `,
    sql<{ aceite_lgpd_em: Date | null }[]>`
      select aceite_lgpd_em from clientes where usuario_id = ${usuarioId}
    `,
  ]);

  return {
    usuario: {
      id: Number(linha.id),
      nome: linha.nome,
      cpf: linha.cpf,
      email: linha.email,
      telefone: linha.telefone,
      cep: linha.cep,
      rua: linha.rua,
      numeroEndereco: linha.numero_endereco,
      complemento: linha.complemento,
      bairro: linha.bairro,
      cidade: linha.cidade,
      uf: linha.uf,
      criadoEm: linha.criado_em,
    },
    enderecos: enderecos.map((e) => ({
      id: Number(e.id),
      rotulo: e.rotulo,
      destinatario: e.destinatario,
      cep: e.cep,
      rua: e.rua,
      numero: e.numero,
      complemento: e.complemento,
      bairro: e.bairro,
      cidade: e.cidade,
      uf: e.uf,
      principal: e.principal,
    })),
    pedidos,
    favoritos: favoritos.map((f) => f.produto_id),
    lgpdAceitaEm: cliente[0]?.aceite_lgpd_em ?? null,
  };
}

export async function listarPedidosDoCliente(
  sessao: SessaoUsuario,
  usuarioId?: number,
): Promise<PedidoDoCliente[]> {
  const sql = bancoDeDados();
  const id = usuarioId ?? (await sincronizarUsuarioDaSessao(sessao));

  const pedidos = await sql<{
    numero: string;
    status: string;
    pagamento: string;
    total_centavos: number;
    criado_em: Date;
    status_pagamento: string | null;
    status_entrega: string | null;
    transportadora: string | null;
    codigo_rastreio: string | null;
    previsao_entrega: string | null;
    historico: unknown;
  }[]>`
    select p.numero, p.status, p.pagamento, p.total_centavos, p.criado_em,
           pg.status as status_pagamento,
           en.status as status_entrega, en.transportadora, en.codigo_rastreio,
           to_char(en.previsao_entrega, 'YYYY-MM-DD') as previsao_entrega,
           en.historico
    from pedidos p
    left join pagamentos pg on pg.pedido_id = p.id
    left join entregas en on en.pedido_id = p.id
    where p.usuario_id = ${id} or p.neon_user_id = ${sessao.neonUserId} or lower(p.email) = ${sessao.email}
    order by p.criado_em desc
    limit 100
  `;

  const porNumero = new Map<string, PedidoDoCliente>();
  for (const p of pedidos) {
    porNumero.set(p.numero, {
      numero: p.numero,
      status: p.status,
      pagamento: p.pagamento,
      statusPagamento: p.status_pagamento ?? "pendente_gateway",
      statusEntrega: p.status_entrega ?? "aguardando_pagamento",
      transportadora: p.transportadora ?? "pendente_de_configuracao",
      codigoRastreio: p.codigo_rastreio ?? "",
      previsaoEntrega: p.previsao_entrega,
      historicoEntrega: Array.isArray(p.historico)
        ? (p.historico as PedidoDoCliente["historicoEntrega"])
        : [],
      total: p.total_centavos / 100,
      criadoEm: p.criado_em,
      itens: [],
    });
  }

  if (porNumero.size > 0) {
    const itens = await sql<{
      numero: string; nome: string; cor: string; tamanho: number | null;
      preco_centavos: number; qtd: number;
    }[]>`
      select p.numero, i.nome, i.cor, i.tamanho, i.preco_centavos, i.qtd
      from pedido_itens i
      join pedidos p on p.id = i.pedido_id
      where p.numero = any(${[...porNumero.keys()]})
      order by i.id
    `;
    for (const item of itens) {
      porNumero.get(item.numero)?.itens.push({
        nome: item.nome,
        cor: item.cor,
        tamanho: item.tamanho,
        qtd: item.qtd,
        preco: item.preco_centavos / 100,
      });
    }
  }

  return [...porNumero.values()];
}

export async function atualizarPerfil(
  sessao: SessaoUsuario,
  dados: DadosCheckout,
): Promise<{ ok: true } | { ok: false; erros: Record<string, string> }> {
  const erros = validarPerfil(dados);
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const usuarioId = await sincronizarUsuarioDaSessao(sessao);
  const sql = bancoDeDados();

  await sql`
    update usuarios set
      nome = ${texto(dados.nome)},
      cpf = ${texto(dados.cpf)},
      telefone = ${texto(dados.telefone)},
      cep = ${texto(dados.cep)},
      rua = ${texto(dados.rua)},
      numero_endereco = ${texto(dados.numero)},
      complemento = ${texto(dados.complemento)},
      bairro = ${texto(dados.bairro)},
      cidade = ${texto(dados.cidade)},
      uf = ${texto(dados.uf).toUpperCase()},
      atualizado_em = now()
    where id = ${usuarioId}
  `;

  await sql`
    insert into clientes (usuario_id, aceite_lgpd_em)
    values (${usuarioId}, now())
    on conflict (usuario_id) do update set aceite_lgpd_em = coalesce(clientes.aceite_lgpd_em, now()), atualizado_em = now()
  `;

  return { ok: true };
}

export async function criarEndereco(
  sessao: SessaoUsuario,
  dados: DadosCheckout,
  rotulo: string,
): Promise<{ ok: true; id: number } | { ok: false; erros: Record<string, string> }> {
  const erros = validarEndereco(dados);
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const usuarioId = await sincronizarUsuarioDaSessao(sessao);
  const sql = bancoDeDados();
  const principal = texto(dados.principal) === "true";

  if (principal) {
    await sql`update enderecos set principal = false where usuario_id = ${usuarioId}`;
  }

  const [linha] = await sql<{ id: string | number }[]>`
    insert into enderecos (
      usuario_id, rotulo, destinatario, cep, rua, numero, complemento,
      bairro, cidade, uf, principal
    ) values (
      ${usuarioId}, ${rotulo.slice(0, 40) || "Entrega"}, ${texto(dados.destinatario)},
      ${texto(dados.cep)}, ${texto(dados.rua)}, ${texto(dados.numero)},
      ${texto(dados.complemento)}, ${texto(dados.bairro)}, ${texto(dados.cidade)},
      ${texto(dados.uf).toUpperCase()}, ${principal}
    ) returning id
  `;

  return { ok: true, id: Number(linha.id) };
}

export async function removerEndereco(
  sessao: SessaoUsuario,
  enderecoId: number,
): Promise<boolean> {
  const usuarioId = await sincronizarUsuarioDaSessao(sessao);
  const sql = bancoDeDados();
  const removidos = await sql`
    delete from enderecos where id = ${enderecoId} and usuario_id = ${usuarioId}
    returning id
  `;
  return removidos.length > 0;
}

export async function listarFavoritosDoCliente(sessao: SessaoUsuario): Promise<string[]> {
  const sql = bancoDeDados();
  const linhas = await sql<{ produto_id: string }[]>`
    select produto_id from favoritos where neon_user_id = ${sessao.neonUserId} order by criado_em desc
  `;
  return linhas.map((l) => l.produto_id);
}

export async function salvarFavoritos(
  sessao: SessaoUsuario,
  produtoIds: string[],
): Promise<void> {
  const sql = bancoDeDados();
  const ids = [...new Set(produtoIds.filter((id) => /^[a-zA-Z0-9_-]{1,40}$/.test(id)))].slice(0, 100);
  await sql.begin(async (transacao) => {
    await transacao`delete from favoritos where neon_user_id = ${sessao.neonUserId}`;
    for (const produtoId of ids) {
      await transacao`
        insert into favoritos (neon_user_id, produto_id) values (${sessao.neonUserId}, ${produtoId})
        on conflict (neon_user_id, produto_id) do nothing
      `;
    }
  });
}

export async function inscreverNewsletter(email: string): Promise<{ ok: boolean; erro?: string }> {
  const normalizado = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizado)) {
    return { ok: false, erro: "Informe um e-mail válido." };
  }
  const sql = bancoDeDados();
  await sql`
    insert into newsletter_inscricoes (email) values (${normalizado})
    on conflict (email) do nothing
  `;
  return { ok: true };
}

export type CupomAplicavel = {
  id: number;
  codigo: string;
  tipo: "percentual" | "valor_fixo" | "frete_gratis";
  descontoCentavos: number;
  freteGratis: boolean;
};

export async function validarCupom(
  codigoBruto: string,
  subtotalCentavos: number,
): Promise<CupomAplicavel | null> {
  const codigo = codigoBruto.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,30}$/.test(codigo)) return null;

  const sql = bancoDeDados();
  const [cupom] = await sql<{
    id: number | string;
    codigo: string;
    tipo: string;
    valor: number;
    valor_minimo_centavos: number;
    validade: Date | null;
    usos_maximos: number | null;
    usos_atuais: number;
    ativo: boolean;
  }[]>`
    select id, codigo, tipo, valor, valor_minimo_centavos, validade, usos_maximos, usos_atuais, ativo
    from cupons where codigo = ${codigo}
  `;

  if (!cupom || !cupom.ativo) return null;
  if (cupom.validade && new Date(cupom.validade).getTime() < Date.now()) return null;
  if (cupom.usos_maximos !== null && cupom.usos_atuais >= cupom.usos_maximos) return null;
  if (subtotalCentavos < cupom.valor_minimo_centavos) return null;

  const id = Number(cupom.id);
  if (cupom.tipo === "frete_gratis") {
    return { id, codigo, tipo: "frete_gratis", descontoCentavos: 0, freteGratis: true };
  }
  if (cupom.tipo === "percentual") {
    const percentual = Math.min(100, Math.max(0, cupom.valor));
    return {
      id,
      codigo,
      tipo: "percentual",
      descontoCentavos: Math.round((subtotalCentavos * percentual) / 100),
      freteGratis: false,
    };
  }
  return {
    id,
    codigo,
    tipo: "valor_fixo",
    descontoCentavos: Math.min(subtotalCentavos, Math.max(0, cupom.valor)),
    freteGratis: false,
  };
}

/**
 * LGPD: apaga os dados cadastrais do titular e anonimiza os pedidos, mantendo
 * apenas os registros financeiros/fiscais necessários sem identificar a pessoa.
 * Depois de limpar o banco da loja, tenta excluir também a conta no Neon Auth.
 */
export async function excluirDadosPessoais(
  sessao: SessaoUsuario,
): Promise<{ ok: true; contaAuthExcluida: boolean; aviso?: string }> {
  const sql = bancoDeDados();
  const email = sessao.email.toLowerCase();

  await sql.begin(async (tx) => {
    const [linha] = await tx<{ id: string | number }[]>`
      select id from usuarios
      where neon_user_id = ${sessao.neonUserId} or lower(email) = ${email}
      order by (neon_user_id = ${sessao.neonUserId}) desc
      limit 1
    `;
    const usuarioId = linha ? Number(linha.id) : null;

    // Pedidos ficam anonimizados para preservar totais, estoque e auditoria,
    // sem nome, CPF, contato ou endereço do titular.
    await tx`
      update pedidos set
        nome = 'Dados excluídos (LGPD)',
        email = 'anonimizado@lgpd.invalid',
        cpf = '',
        telefone = '',
        cep = '',
        rua = '',
        numero_endereco = '',
        complemento = '',
        bairro = '',
        cidade = '',
        uf = '--',
        usuario_id = null,
        neon_user_id = null
      where neon_user_id = ${sessao.neonUserId}
         or usuario_id = ${usuarioId}
         or lower(email) = ${email}
    `;

    await tx`update movimentacoes_estoque set responsavel = 'Dados excluídos (LGPD)' where lower(responsavel) = ${email}`;
    await tx`delete from logs_admin where neon_user_id = ${sessao.neonUserId}`;
    await tx`delete from favoritos where neon_user_id = ${sessao.neonUserId}`;
    await tx`
      delete from carrinho_itens
      where carrinho_id in (select id from carrinhos where neon_user_id = ${sessao.neonUserId})
    `;
    await tx`delete from carrinhos where neon_user_id = ${sessao.neonUserId}`;
    await tx`delete from newsletter_inscricoes where lower(email) = ${email}`;
    await tx`delete from enderecos where usuario_id = ${usuarioId}`;
    await tx`delete from clientes where usuario_id = ${usuarioId}`;
    await tx`delete from usuarios where id = ${usuarioId}`;
  });

  if (!auth) {
    return {
      ok: true,
      contaAuthExcluida: false,
      aviso: "Os dados da loja foram excluídos/anonimizados. A conta de autenticação não está configurada neste ambiente.",
    };
  }

  try {
    await auth.deleteUser({});
    return { ok: true, contaAuthExcluida: true };
  } catch {
    try {
      await auth.signOut({});
    } catch {
      /* a sessão expira naturalmente; os dados da loja já foram removidos */
    }
    return {
      ok: true,
      contaAuthExcluida: false,
      aviso: "Os dados da loja foram excluídos/anonimizados. A conta de login permanece no provedor de autenticação; solicite a exclusão dela pelo atendimento.",
    };
  }
}
