import { cookies } from "next/headers";
import { obterSessao } from "@/lib/auth/sessao";
import { buscarPerfil, excluirDadosPessoais } from "@/lib/conta";

export async function GET() {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 401 });

  const perfil = await buscarPerfil(sessao);
  return Response.json(
    {
      titular: { nome: perfil.usuario.nome, email: perfil.usuario.email, cpf: perfil.usuario.cpf, telefone: perfil.usuario.telefone },
      enderecos: perfil.enderecos,
      pedidos: perfil.pedidos,
      favoritos: perfil.favoritos,
      consentimentoLgpd: perfil.lgpdAceitaEm,
      exportadoEm: new Date().toISOString(),
    },
    { headers: { "Content-Disposition": 'attachment; filename="she-chinelos-meus-dados.json"' } },
  );
}

export async function DELETE() {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 401 });

  const resultado = await excluirDadosPessoais(sessao);
  // Remove também o cookie de sessão em cache do Neon Auth (válido por até 5 min),
  // para que a conta excluída não seja recriada na próxima requisição.
  const jar = await cookies();
  for (const cookie of jar.getAll()) jar.delete(cookie.name);
  return Response.json(resultado);
}
