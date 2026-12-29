export const STATUS_PEDIDO = [
  "Aguardando configuração do pagamento",
  "Pagamento confirmado",
  "Em preparação",
  "Enviado",
  "Entregue",
  "Cancelado",
] as const;

export const STATUS_ENTREGA = [
  "aguardando_pagamento",
  "em_preparacao",
  "enviado",
  "em_transito",
  "entregue",
  "cancelado",
] as const;

export const STATUS_PAGAMENTO = [
  "pendente_gateway",
  "aprovado",
  "recusado",
  "estornado",
  "cancelado",
] as const;

/** Filtros operacionais do painel administrativo. */
export const GRUPOS_STATUS_PEDIDO = [
  { valor: "todos", rotulo: "Todos os pedidos" },
  { valor: "a_fazer", rotulo: "Pedidos a fazer" },
  { valor: "em_andamento", rotulo: "Pedidos em andamento" },
  { valor: "concluidos", rotulo: "Pedidos concluídos" },
] as const;

export type GrupoStatusPedido = (typeof GRUPOS_STATUS_PEDIDO)[number]["valor"];
export type GrupoOperacional = Exclude<GrupoStatusPedido, "todos">;

export const STATUS_POR_GRUPO: Record<GrupoOperacional, readonly string[]> = {
  // Novos pedidos e pagamentos confirmados aguardando o início da produção.
  a_fazer: ["Aguardando configuração do pagamento", "Pagamento confirmado"],
  // Já em produção ou despachados.
  em_andamento: ["Em preparação", "Enviado"],
  // Encerrados (entregues ou cancelados).
  concluidos: ["Entregue", "Cancelado"],
};

export function grupoDoStatus(status: string): GrupoOperacional {
  for (const [grupo, lista] of Object.entries(STATUS_POR_GRUPO)) {
    if ((lista as readonly string[]).includes(status)) return grupo as GrupoOperacional;
  }
  return "a_fazer";
}

export function normalizarParaBusca(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export const ROTULOS_ENTREGA: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  em_preparacao: "Em preparação",
  enviado: "Enviado",
  em_transito: "Em trânsito",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const ROTULOS_PAGAMENTO: Record<string, string> = {
  pendente_gateway: "Pendente de gateway",
  aprovado: "Aprovado",
  recusado: "Recusado",
  estornado: "Estornado",
  cancelado: "Cancelado",
};

export function rotuloEntrega(status: string): string {
  return ROTULOS_ENTREGA[status] ?? status;
}

export function rotuloPagamento(status: string): string {
  return ROTULOS_PAGAMENTO[status] ?? status;
}
