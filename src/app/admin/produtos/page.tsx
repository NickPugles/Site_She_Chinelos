import { GerenciarProdutos } from "@/components/admin/GerenciarProdutos";
import { listarProdutosAdmin } from "@/lib/admin";
import { sessaoAdminPagina } from "@/lib/auth/sessao";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await sessaoAdminPagina())) return null;
  return <GerenciarProdutos produtosIniciais={await listarProdutosAdmin()} />;
}
