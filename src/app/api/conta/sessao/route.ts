import { obterSessao } from "@/lib/auth/sessao";
import { buscarPerfil } from "@/lib/conta";

export async function GET() {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ autenticado: false });

  const perfil = await buscarPerfil(sessao);
  const u = perfil.usuario;
  return Response.json({
    autenticado: true,
    neonUserId: sessao.neonUserId,
    perfil: {
      nome: u.nome,
      cpf: u.cpf,
      email: u.email,
      telefone: u.telefone,
      cep: u.cep,
      rua: u.rua,
      numero: u.numeroEndereco,
      complemento: u.complemento,
      bairro: u.bairro,
      cidade: u.cidade,
      uf: u.uf,
    },
    enderecoPrincipal: perfil.enderecos.find((e) => e.principal) ?? perfil.enderecos[0] ?? null,
  });
}
