import { listarLogsAdmin } from "@/lib/admin";
import { sessaoAdminPagina } from "@/lib/auth/sessao";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await sessaoAdminPagina())) return null;
  const logs = await listarLogsAdmin();

  return (
    <section className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
      <h2 className="font-display text-xl font-bold text-rosa-escuro">Logs de operação administrativa</h2>
      <p className="mt-1 text-sm text-texto-suave">Registro imutável de alterações de catálogo, estoque e pedidos.</p>
      {logs.length === 0 ? (
        <p className="mt-5 text-sm text-neutral-600">Nenhuma operação administrativa registrada ainda.</p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-texto-suave uppercase">
              <tr><th className="py-2">Data</th><th className="py-2">Responsável</th><th className="py-2">Ação</th><th className="py-2">Entidade</th><th className="py-2">Detalhes</th></tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-t border-rosa-borda/60">
                  <td className="py-2 text-xs text-neutral-500">{new Date(l.criadoEm).toLocaleString("pt-BR")}</td>
                  <td className="py-2 text-xs">{l.neonUserId.slice(0, 12)}…</td>
                  <td className="py-2 font-semibold text-rosa-escuro">{l.acao}</td>
                  <td className="py-2 text-xs">{l.entidade}{l.entidadeId ? ` / ${l.entidadeId}` : ""}</td>
                  <td className="py-2 text-xs text-neutral-600"><code>{JSON.stringify(l.detalhes)}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
