import "server-only";

import { bancoDeDados } from "./db";
import type { SessaoUsuario } from "./auth/sessao";

export async function registrarLogAdmin(
  sessao: SessaoUsuario,
  acao: string,
  entidade: string,
  entidadeId: string | number = "",
  detalhes: Record<string, unknown> = {},
  ip = "",
): Promise<void> {
  const sql = bancoDeDados();
  await sql`
    insert into logs_admin (neon_user_id, acao, entidade, entidade_id, detalhes, ip)
    values (
      ${sessao.neonUserId},
      ${acao.slice(0, 80)},
      ${entidade.slice(0, 60)},
      ${String(entidadeId).slice(0, 80)},
      ${sql.json(detalhes)}::jsonb,
      ${ip.slice(0, 64)}
    )
  `;
}
