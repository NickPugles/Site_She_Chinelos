export function Footer() {
  return (
    <footer id="contato" className="mt-16 border-t border-rosa-borda/70 bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:grid-cols-4">
        <div className="md:col-span-1">
          <h2 className="font-display text-2xl font-bold text-rosa-escuro">She Chinelos</h2>
          <p className="mt-3 text-sm leading-6 text-texto-suave">
            Chinelos personalizados feitos com carinho, conforto e personalidade para acompanhar você em todos os momentos.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-wide text-neutral-800 uppercase">Navegação</h3>
          <ul className="mt-3 space-y-2 text-sm text-texto-suave">
            <li><a href="/produtos" className="transition hover:text-rosa-escuro">Todos os produtos</a></li>
            <li><a href="/produtos?filtro=lancamentos" className="transition hover:text-rosa-escuro">Lançamentos</a></li>
            <li><a href="/produtos?filtro=ofertas" className="transition hover:text-rosa-escuro">Ofertas</a></li>
            <li><a href="/conta" className="transition hover:text-rosa-escuro">Minha conta</a></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-wide text-neutral-800 uppercase">Atendimento</h3>
          <ul className="mt-3 space-y-2 text-sm text-texto-suave">
            <li>(15) 99826-4089</li>
            <li><a href="mailto:contato@shechinelos.com.br" className="transition hover:text-rosa-escuro">contato@shechinelos.com.br</a></li>
            <li>Seg a Sex: 9h às 18h</li>
            <li>Sábado: 9h às 13h</li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-wide text-neutral-800 uppercase">Confiança</h3>
          <ul className="mt-3 space-y-2 text-sm text-texto-suave">
            <li>Compra segura</li>
            <li>Personalização com cuidado</li>
            <li>Atendimento próximo e humano</li>
            <li>Entrega para todo o Brasil</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-rosa-borda/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-texto-suave sm:flex-row">
          <p>&copy; 2026 She Chinelos. Todos os direitos reservados.</p>
          <p>Feito com carinho para cada passo.</p>
        </div>
      </div>
    </footer>
  );
}
