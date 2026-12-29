"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BadgeCarrinho } from "@/components/ui/BadgeCarrinho";
import { usePassouDoTopo, useSecaoAtiva } from "@/lib/scroll";
import { cn } from "@/lib/utils";

const LINKS = [
  { rotulo: "Início", href: "/", alvo: "inicio" },
  { rotulo: "Produtos", href: "/produtos", alvo: "produtos" },
  { rotulo: "Lançamentos", href: "/produtos?lancamentos=1", alvo: "lancamentos" },
  { rotulo: "Ofertas", href: "/produtos?promocao=1", alvo: "ofertas" },
  { rotulo: "Sobre", href: "/#sobre", alvo: "sobre" },
];

const SECOES = ["inicio", "produtos", "sobre"];

export function Navbar({ papel }: { papel?: "cliente" | "admin" | "gerente" | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuAberto, setMenuAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const comSombra = usePassouDoTopo(10);
  const secaoObservada = useSecaoAtiva(SECOES);
  const ehRaiz = pathname === "/";
  const secaoAtiva = ehRaiz ? secaoObservada : "";

  function fecharMenu() {
    setMenuAberto(false);
  }

  function enviarBusca(e: React.FormEvent) {
    e.preventDefault();
    const termo = busca.trim();
    fecharMenu();
    router.push(termo ? `/produtos?busca=${encodeURIComponent(termo)}` : "/produtos");
  }

  return (
    <header className={cn("sticky top-0 z-40 bg-white/95 backdrop-blur transition-shadow duration-300", comSombra && "shadow-[0_4px_20px_rgba(50,20,35,0.08)]")}>
      <div className="border-b border-rosa-borda/70 bg-rosa-claro/70">
        <p className="mx-auto max-w-6xl px-4 py-2 text-center text-xs font-medium tracking-wide text-texto-suave sm:text-sm">
          Frete grátis acima de R$ 99,00 • Personalização com carinho em cada detalhe
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:py-4">
        <button
          type="button"
          onClick={() => setMenuAberto((a) => !a)}
          aria-expanded={menuAberto}
          aria-controls="menu-principal"
          aria-label="Abrir menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rosa-borda text-rosa-escuro md:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
        </button>

        <Link href="/" onClick={fecharMenu} className="shrink-0">
          <span className="block font-display text-2xl font-bold tracking-tight text-rosa-escuro sm:text-3xl">She Chinelos</span>
          <span className="hidden text-[11px] tracking-[0.22em] text-texto-suave uppercase sm:block">personalizados para você</span>
        </Link>

        <form onSubmit={enviarBusca} className="mx-2 hidden flex-1 md:block">
          <label className="relative block">
            <span className="sr-only">Buscar produtos</span>
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar chinelos, cores, coleções..."
              className="w-full rounded-full border border-rosa-borda bg-creme px-5 py-2.5 pr-11 text-sm outline-none transition focus:border-rosa focus:ring-2 focus:ring-rosa/10"
            />
            <button type="submit" aria-label="Buscar" className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-2 text-texto-suave transition hover:text-rosa-escuro">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7"/><path d="m16.2 16.2 3.3 3.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
            </button>
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link href="/conta" title="Minha conta" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-rosa-claro hover:text-rosa-escuro">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
            <span className="sr-only">Minha conta</span>
          </Link>
          <Link href="/favoritos" title="Favoritos" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-rosa-claro hover:text-rosa-escuro">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-9A5.2 5.2 0 0 1 12 6.7 5.2 5.2 0 0 1 21.2 11c-2.2 4.6-9.2 9-9.2 9Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>
            <span className="sr-only">Favoritos</span>
          </Link>
          <Link href="/carrinho" title="Carrinho" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-rosa-claro hover:text-rosa-escuro">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 5h2l2.1 9.2a1 1 0 0 0 1 .8h7.9a1 1 0 0 0 1-.7L19 8H7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><circle cx="9.5" cy="18" r="1.2" fill="currentColor"/><circle cx="16.5" cy="18" r="1.2" fill="currentColor"/></svg>
            <span className="sr-only">Carrinho</span>
            <BadgeCarrinho />
          </Link>
        </div>
      </div>

      <nav className="border-t border-rosa-borda/60">
        <div className="mx-auto max-w-6xl px-4">
          <div id="menu-principal" className={cn("flex-col gap-1 py-3 md:flex md:flex-row md:items-center md:gap-6 md:py-0", menuAberto ? "flex" : "hidden")}>
            <form onSubmit={enviarBusca} className="mb-2 md:hidden">
              <label className="relative block">
                <span className="sr-only">Buscar produtos</span>
                <input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar produtos..."
                  className="w-full rounded-full border border-rosa-borda bg-creme px-4 py-2.5 pr-10 text-sm outline-none focus:border-rosa"
                />
                <button type="submit" aria-label="Buscar" className="absolute top-1/2 right-3 -translate-y-1/2 text-texto-suave">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7"/><path d="m16.2 16.2 3.3 3.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
                </button>
              </label>
            </form>

            {LINKS.map((link) => {
              const ativo = secaoAtiva === link.alvo;
              return (
                <Link
                  key={link.rotulo}
                  href={link.href}
                  onClick={fecharMenu}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "rounded-md px-1 py-2 text-sm font-semibold tracking-wide text-neutral-700 transition hover:text-rosa-escuro md:py-3",
                    ativo && "text-rosa-escuro md:border-b-2 md:border-rosa-escuro",
                  )}
                >
                  {link.rotulo}
                </Link>
              );
            })}
            <Link href="/produtos?categoria=Feminino" onClick={fecharMenu} className="rounded-md px-1 py-2 text-sm font-semibold tracking-wide text-neutral-700 transition hover:text-rosa-escuro md:py-3">Feminino</Link>
            <Link href="/produtos?categoria=Infantil" onClick={fecharMenu} className="rounded-md px-1 py-2 text-sm font-semibold tracking-wide text-neutral-700 transition hover:text-rosa-escuro md:py-3">Infantil</Link>
          {(papel === "admin" || papel === "gerente") && (
            <Link href="/admin" onClick={fecharMenu} className="rounded-md px-1 py-2 text-sm font-semibold tracking-wide text-rosa-escuro transition hover:underline md:py-3">Painel administrativo</Link>
          )}
          </div>
        </div>
      </nav>
    </header>
  );
}
