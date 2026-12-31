import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { bancoDeDados } from "@/lib/db";
import { auth } from "./server";

export type Papel = "cliente" | "admin" | "gerente";

export type SessaoUsuario = {
  neonUserId: string;
  email: string;
  nome: string;
  papel: Papel;
  usuarioId: number | null;
};

export function emailsAdministradores(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

async function papelNoBanco(
  neonUserId: string,
  email: string,
): Promise<{ papel: Papel; usuarioId: number | null }> {
  const sql = bancoDeDados();
  const [linha] = await sql<{ id: string | number; papel: string }[]>`
    select id, papel from usuarios
    where neon_user_id = ${neonUserId} or lower(email) = ${email}
    order by (neon_user_id = ${neonUserId}) desc
    limit 1
  `;

  if (emailsAdministradores().has(email)) {
    if (linha && linha.papel !== "admin") {
      await sql`update usuarios set papel = 'admin', neon_user_id = ${neonUserId}, atualizado_em = now() where id = ${linha.id}`;
    }
    return { papel: "admin", usuarioId: linha ? Number(linha.id) : null };
  }

  const papel: Papel =
    linha?.papel === "admin" || linha?.papel === "gerente" ? linha.papel : "cliente";
  return { papel, usuarioId: linha ? Number(linha.id) : null };
}

/** Camada de acesso à sessão: sempre valida no Neon Auth e consulta o papel no banco. */
export const obterSessao = cache(async (): Promise<SessaoUsuario | null> => {
  if (!auth) return null;
  try {
    const { data } = await auth.getSession();
    const usuario = data?.user;
    if (!data?.session || !usuario?.id || !usuario.email) return null;

    const email = usuario.email.toLowerCase();
    const { papel, usuarioId } = await papelNoBanco(usuario.id, email);

    return {
      neonUserId: usuario.id,
      email,
      nome: usuario.name || email.split("@")[0],
      papel,
      usuarioId,
    };
  } catch (erro) {
    //Durante a pré-renderização, cookies() sinaliza que a rota é dinâmica; não é falha.
    if ((erro as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE") throw erro;
    console.error("[auth] falha ao obter sessão:", erro);
    return null;
  }
});

export async function exigirUsuario(): Promise<SessaoUsuario> {
  const sessao = await obterSessao();
  if (!sessao) redirect("/conta/entrar");
  return sessao;
}

export async function exigirAdmin(): Promise<SessaoUsuario> {
  const sessao = await exigirUsuario();
  if (sessao.papel !== "admin" && sessao.papel !== "gerente") {
    redirect("/conta?erro=sem_permissao");
  }
  return sessao;
}

/** Para páginas do painel: a permissão é verificada no layout, sem redirecionar o visitante. */
export async function sessaoAdminPagina(): Promise<SessaoUsuario | null> {
  const sessao = await obterSessao();
  if (!sessao || (sessao.papel !== "admin" && sessao.papel !== "gerente")) return null;
  return sessao;
}

/** Para rotas de API: devolve a sessão apenas se tiver papel administrativo. */
export async function sessaoAdminApi(): Promise<SessaoUsuario | null> {
  const sessao = await obterSessao();
  if (!sessao || (sessao.papel !== "admin" && sessao.papel !== "gerente")) return null;
  return sessao;
}
