import { obterSessao } from "@/lib/auth/sessao";
import { buscarPerfil } from "@/lib/conta";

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
