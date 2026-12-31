import type { Metadata } from "next";
import { PerfilAdmin } from "@/components/admin/PerfilAdmin";
import { sessaoAdminPagina } from "@/lib/auth/sessao";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meu perfil | Painel administrativo",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const sessao = await sessaoAdminPagina();
  if (!sessao) return null;

  return (
    <PerfilAdmin
      sessao={{
        nome: sessao.nome,
        email: sessao.email,
        papel: sessao.papel,
        neonUserId: sessao.neonUserId,
      }}
    />
  );
}
