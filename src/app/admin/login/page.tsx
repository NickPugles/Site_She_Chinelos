import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginAdmin } from "@/components/admin/LoginAdmin";
import { obterSessao } from "@/lib/auth/sessao";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Login administrativo | She Chinelos",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const sessao = await obterSessao();
  const eAdmin = sessao?.papel === "admin" || sessao?.papel === "gerente";
  if (eAdmin) redirect("/admin");

  return <LoginAdmin emailAtual={sessao?.email ?? null} />;
}
