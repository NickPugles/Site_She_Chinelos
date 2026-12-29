import "server-only";

import type { ISql } from "postgres";
import type { DadosCheckout } from "./checkout";
import { bancoDeDados } from "./db";
import type { SessaoUsuario } from "./auth/sessao";

export type Usuario = {
  id: number;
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
  criadoEm: Date;
};

export async function upsertUsuario(
  transacao: ISql,
  dados: DadosCheckout,
  neonUserId?: string | null,
): Promise<number> {
  const texto = (id: string) => (dados[id] ?? "").trim();

  const [usuario] = await transacao<{ id: string | number }[]>`
    insert into usuarios (
      nome, cpf, email, telefone,
      cep, rua, numero_endereco, complemento, bairro, cidade, uf,
      neon_user_id
    ) values (
      ${texto("nome")}, ${texto("cpf")}, ${texto("email")}, ${texto("telefone")},
      ${texto("cep")}, ${texto("rua")}, ${texto("numero")}, ${texto("complemento")},
      ${texto("bairro")}, ${texto("cidade")}, ${texto("uf").toUpperCase()},
      ${neonUserId ?? null}
    )
    on conflict (email) do update set
      nome = excluded.nome,
      cpf = case when excluded.cpf <> '' then excluded.cpf else usuarios.cpf end,
      telefone = excluded.telefone,
      cep = excluded.cep,
      rua = excluded.rua,
      numero_endereco = excluded.numero_endereco,
      complemento = excluded.complemento,
      bairro = excluded.bairro,
      cidade = excluded.cidade,
      uf = excluded.uf,
      neon_user_id = coalesce(excluded.neon_user_id, usuarios.neon_user_id),
      atualizado_em = now()
    returning id
  `;

  return Number(usuario.id);
}

/** Garante uma linha de cliente ligada à identidade do Neon Auth, sem senha local. */
export async function sincronizarUsuarioDaSessao(
  sessao: SessaoUsuario,
): Promise<number> {
  const sql = bancoDeDados();
  const [linha] = await sql<{ id: string | number }[]>`
    insert into usuarios (nome, email, neon_user_id, papel, cpf, telefone, cep, rua, numero_endereco, bairro, cidade, uf)
    values (${sessao.nome}, ${sessao.email}, ${sessao.neonUserId}, ${sessao.papel}, '', '', '', '', '', '', '', 'SP')
    on conflict (email) do update set
      neon_user_id = coalesce(excluded.neon_user_id, usuarios.neon_user_id),
      papel = case
        when usuarios.papel in ('admin', 'gerente') then usuarios.papel
        else excluded.papel
      end,
      nome = case when usuarios.nome = '' then excluded.nome else usuarios.nome end,
      atualizado_em = now()
    returning id
  `;

  const usuarioId = Number(linha.id);
  await sql`
    insert into clientes (usuario_id) values (${usuarioId})
    on conflict (usuario_id) do nothing
  `;
  return usuarioId;
}
