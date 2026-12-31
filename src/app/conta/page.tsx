import type { Metadata } from "next";
import Link from "next/link";
import { PainelCliente } from "@/components/conta/PainelCliente";
import { exigirUsuario } from "@/lib/auth/sessao";
import { buscarPerfil, listarFavoritosDoCliente } from "@/lib/conta";
import { buscarProdutosPorIds } from "@/lib/produtos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Minha conta | She Chinelos",
  robots: { index: false, follow: false },
};

export default async function Page(props: PageProps<"/conta">) {
  const params = await props.searchParams;
  const sessao = await exigirUsuario();

  const [perfil, produtosFavoritos] = await Promise.all([
    buscarPerfil(sessao),
    listarFavoritosDoCliente(sessao).then(buscarProdutosPorIds),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <nav className="mb-4 text-sm text-neutral-500">
        <Link href="/" className="hover:text-rosa">Início</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span>Minha conta</span>
      </nav>

      {params.erro === "sem_permissao" && (
        <p role="alert" className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Você não tem permissão para acessar o painel administrativo.
        </p>
      )}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Área do cliente</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">Olá, {sessao.nome}</h1>
          <p className="mt-1 text-sm text-texto-suave">{sessao.email} · {sessao.papel === "admin" || sessao.papel === "gerente" ? "Administrador(a)" : "Cliente"}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {(sessao.papel === "admin" || sessao.papel === "gerente") && (
            <Link href="/admin" className="rounded-full bg-rosa-escuro px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-rosa">
              Painel administrativo
            </Link>
          )}
        </div>
      </div>

      <PainelCliente
        sessao={{ nome: sessao.nome, email: sessao.email, papel: sessao.papel }}
        usuario={{
          nome: perfil.usuario.nome,
          cpf: perfil.usuario.cpf,
          email: perfil.usuario.email,
          telefone: perfil.usuario.telefone,
          cep: perfil.usuario.cep,
          rua: perfil.usuario.rua,
          numero: perfil.usuario.numeroEndereco,
          complemento: perfil.usuario.complemento,
          bairro: perfil.usuario.bairro,
          cidade: perfil.usuario.cidade,
          uf: perfil.usuario.uf,
        }}
        enderecos={perfil.enderecos}
        pedidos={perfil.pedidos.map((p) => ({
          ...p,
          criadoEm: p.criadoEm.toISOString(),
        }))}
        favoritos={produtosFavoritos.map((p) => ({
          id: p.id,
          slug: p.slug,
          nome: p.nome,
          imagem: p.imagem,
          preco: p.preco,
          sku: p.sku,
        }))}
        lgpdAceitaEm={perfil.lgpdAceitaEm ? perfil.lgpdAceitaEm.toISOString() : null}
      />
    </main>
  );
}
