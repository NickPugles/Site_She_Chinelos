import { listarClientesAdmin } from "@/lib/admin";
import { sessaoAdminApi } from "@/lib/auth/sessao";

export async function GET() {
  if (!(await sessaoAdminApi())) return Response.json({ erro: "Não autorizado." }, { status: 403 });
  return Response.json({ clientes: await listarClientesAdmin() });
}
