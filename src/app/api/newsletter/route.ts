import { inscreverNewsletter } from "@/lib/conta";

const LIMITE_DO_CORPO = 2_000;

export async function POST(request: Request) {
  const texto = await request.text();
  if (texto.length > LIMITE_DO_CORPO) {
    return Response.json({ ok: false, erro: "Requisição inválida." }, { status: 413 });
  }

  let email: unknown;
  try {
    email = (JSON.parse(texto) as { email?: unknown }).email;
  } catch {
    return Response.json({ ok: false, erro: "Envie o e-mail em JSON." }, { status: 400 });
  }

  if (typeof email !== "string") {
    return Response.json({ ok: false, erro: "Informe um e-mail válido." }, { status: 400 });
  }

  try {
    const resultado = await inscreverNewsletter(email);
    return Response.json(resultado, { status: resultado.ok ? 201 : 422 });
  } catch (erro) {
    console.error("[/api/newsletter] falha:", erro);
    return Response.json({ ok: false, erro: "Tente novamente mais tarde." }, { status: 500 });
  }
}
