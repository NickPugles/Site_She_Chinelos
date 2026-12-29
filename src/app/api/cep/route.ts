const CEP_LIMPO = /^\d{8}$/;

/** Consulta ViaCEP (serviço público, sem credencial) para preencher o endereço no checkout. */
export async function GET(request: Request) {
  const cep = new URL(request.url).searchParams.get("cep")?.replace(/\D/g, "") ?? "";
  if (!CEP_LIMPO.test(cep)) {
    return Response.json({ erro: "Informe um CEP com 8 dígitos." }, { status: 400 });
  }

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (!resposta.ok) {
      return Response.json({ erro: "Serviço de CEP indisponível no momento." }, { status: 502 });
    }
    const dados = (await resposta.json()) as Record<string, unknown>;
    if (dados.erro === true) {
      return Response.json({ erro: "CEP não encontrado." }, { status: 404 });
    }

    const texto = (chave: string) => (typeof dados[chave] === "string" ? (dados[chave] as string).trim() : "");
    return Response.json({
      cep: texto("cep"),
      rua: texto("logradouro"),
      complemento: texto("complemento"),
      bairro: texto("bairro"),
      cidade: texto("localidade"),
      uf: texto("uf"),
    });
  } catch {
    return Response.json({ erro: "Não foi possível consultar o CEP agora. Preencha o endereço manualmente." }, { status: 502 });
  }
}
