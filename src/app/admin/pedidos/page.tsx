import { GerenciarPedidos } from "@/components/admin/GerenciarPedidos";
import { listarClientesAdmin, listarPedidosAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [pedidos, clientes] = await Promise.all([
    listarPedidosAdmin(),
    listarClientesAdmin(),
  ]);
  return <GerenciarPedidos pedidos={pedidos} clientes={clientes} />;
}
