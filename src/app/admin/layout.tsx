import type { Metadata } from "next";
import Link from "next/link";
import { LoginAdmin } from "@/components/admin/LoginAdmin";
import { obterSessao } from "@/lib/auth/sessao";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Painel administrativo | She Chinelos",
  robots: { index: false, follow: false },
};

const ITENS = [
  { href: "/admin", rotulo: "Visão geral" },
  { href: "/admin/produtos", rotulo: "Produtos" },
  { href: "/admin/estoque", rotulo: "Estoque e movimentações" },
  { href: "/admin/pedidos", rotulo: "Pedidos, pagamentos e entregas" },
  { href: "/admin/perfil", rotulo: "Meu perfil" },
  { href: "/admin/logs", rotulo: "Logs de operação" },
];

export default async function Layout({ children }: LayoutProps<"/admin">) {
  const sessao = await obterSessao();
  const eAdmin = sessao?.papel === "admin" || sessao?.papel === "gerente";

  // Acesso direto por URL: sem sessão administrativa, mostra o login do próprio
  // administrador nesta página, sem redirecionar para a área do cliente.
  if (!sessao || !eAdmin) {
    return <LoginAdmin emailAtual={sessao?.email ?? null} />;
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-rosa-borda pb-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Acesso restrito · {sessao.papel}</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">Painel administrativo</h1>
          <p className="mt-1 text-sm text-texto-suave">Operação real da loja: catálogo, estoque por variante, pedidos e auditoria.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/perfil" className="text-xs font-semibold text-rosa-escuro underline underline-offset-2">
            {sessao.nome} · {sessao.email}
          </Link>
          <Link href="/" className="rounded-full border border-rosa-escuro px-5 py-2 text-sm font-semibold text-rosa-escuro transition hover:bg-rosa-claro">
            Voltar à loja
          </Link>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <nav aria-label="Menu administrativo" className="flex flex-wrap gap-2 lg:flex-col">
            {ITENS.map((item) => (
              <Link key={item.href} href={item.href}
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 shadow-card transition hover:bg-rosa-claro hover:text-rosa-escuro">
                {item.rotulo}
              </Link>
            ))}
          </nav>
          <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 ring-1 ring-amber-200">
            Pagamentos, frete e rastreio dependem de integrações reais. Não registre aprovações sem conferir o gateway ou a transportadora.
          </p>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </main>
  );
}
