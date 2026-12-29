import { GerenciarEstoque } from "@/components/admin/GerenciarEstoque";
import { listarAlertasEstoque, listarMovimentacoes, listarVariantesAdmin } from "@/lib/admin";
import { sessaoAdminPagina } from "@/lib/auth/sessao";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await sessaoAdminPagina())) return null;
  const [variantes, movimentacoes, alertas] = await Promise.all([
    listarVariantesAdmin(),
    listarMovimentacoes(),
    listarAlertasEstoque(),
  ]);
  return <GerenciarEstoque variantes={variantes} movimentacoes={movimentacoes} alertas={alertas} />;
}
