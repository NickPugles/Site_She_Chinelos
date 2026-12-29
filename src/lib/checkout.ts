export type CampoCheckout = {
  id: string;
  rotulo: string;
  tipo?: string;
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
  maiusculas?: boolean;
  classe?: string;
  inputMode?: "text" | "numeric" | "tel" | "email";
};

export type DadosCheckout = Record<string, string>;

export const CAMPOS_CLIENTE: CampoCheckout[] = [
  { id: "nome", rotulo: "Nome completo", autoComplete: "name", classe: "sm:col-span-2" },
  { id: "cpf", rotulo: "CPF", placeholder: "000.000.000-00", autoComplete: "off", maxLength: 14, inputMode: "numeric", classe: "sm:col-span-2" },
  { id: "email", rotulo: "E-mail", tipo: "email", autoComplete: "email", classe: "sm:col-span-2" },
  { id: "telefone", rotulo: "Telefone / WhatsApp", tipo: "tel", placeholder: "(15) 99999-9999", autoComplete: "tel", classe: "sm:col-span-2" },
];

export const CAMPOS_ENDERECO: CampoCheckout[] = [
  { id: "cep", rotulo: "CEP", placeholder: "00000-000", autoComplete: "postal-code", inputMode: "numeric", classe: "sm:col-span-2" },
  { id: "rua", rotulo: "Rua", autoComplete: "address-line1", classe: "sm:col-span-6" },
  { id: "numero", rotulo: "Número", autoComplete: "address-line2", classe: "sm:col-span-2" },
  { id: "complemento", rotulo: "Complemento (opcional)", classe: "sm:col-span-4" },
  { id: "bairro", rotulo: "Bairro", autoComplete: "address-level3", classe: "sm:col-span-3" },
  { id: "cidade", rotulo: "Cidade", autoComplete: "address-level2", classe: "sm:col-span-3" },
  { id: "uf", rotulo: "UF", autoComplete: "address-level1", maxLength: 2, maiusculas: true, classe: "sm:col-span-2" },
];

export const FORMAS_PAGAMENTO = [
  { valor: "Pix", rotulo: "PIX", descricao: "Aprovação após confirmação do pagamento no gateway configurado." },
  { valor: "Cartão de crédito", rotulo: "Cartão de crédito", descricao: "Parcelamento e aprovação conforme o gateway configurado." },
] as const;

export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number]["valor"];

function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

export function validarCPF(cpf: string): boolean {
  const digitos = apenasDigitos(cpf);
  if (digitos.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digitos)) return false;
  const calc = (base: string, fator: number) => {
    let total = 0;
    for (const c of base) {
      total += Number(c) * fator;
      fator -= 1;
    }
    const resto = (total * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = calc(digitos.slice(0, 9), 10);
  const d2 = calc(digitos.slice(0, 10), 11);
  return d1 === Number(digitos[9]) && d2 === Number(digitos[10]);
}

export function validarCheckout(dados: DadosCheckout): Record<string, string> {
  const erros: Record<string, string> = {};
  const nome = (dados.nome ?? "").trim();
  if (nome.length < 3) erros.nome = "Informe seu nome completo.";

  if (!validarCPF(dados.cpf ?? "")) erros.cpf = "Informe um CPF válido.";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email ?? "")) {
    erros.email = "Informe um e-mail válido.";
  }

  const tel = apenasDigitos(dados.telefone ?? "");
  if (tel.length < 10 || tel.length > 11) {
    erros.telefone = "Informe um telefone válido com DDD.";
  }

  const cep = apenasDigitos(dados.cep ?? "");
  if (cep.length !== 8) erros.cep = "Informe um CEP válido.";

  for (const [id, mensagem] of [
    ["rua", "Informe o nome da rua."],
    ["numero", "Informe o número."],
    ["bairro", "Informe o bairro."],
    ["cidade", "Informe a cidade."],
  ] as const) {
    if (!(dados[id] ?? "").trim()) erros[id] = mensagem;
  }

  if (!/^[A-Za-z]{2}$/.test((dados.uf ?? "").trim())) {
    erros.uf = "Informe a UF com 2 letras.";
  }

  return erros;
}

export const NUMERO_PEDIDO = /^SC\d{6}$/;

export function gerarNumeroPedido(): string {
  return `SC${Math.floor(100000 + Math.random() * 900000)}`;
}
