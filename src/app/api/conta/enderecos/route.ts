import { obterSessao } from "@/lib/auth/sessao";
import { buscarPerfil, criarEndereco, removerEndereco } from "@/lib/conta";

export async function GET() {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 401 });
  const { enderecos } = await buscarPerfil(sessao);
  return Response.json({ enderecos });
}

export async function POST(request: Request) {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Entre na sua conta para salvar endereços." }, { status: 401 });

  const texto = await request.text();
  if (texto.length > 4_000) return Response.json({ erro: "Requisição grande demais." }, { status: 413 });

  let corpo: Record<string, unknown>;
  try {
    corpo = JSON.parse(texto) as Record<string, unknown>;
  } catch {
    return Response.json({ erro: "Envie o endereço em JSON." }, { status: 400 });
  }

  const dados: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(corpo)) {
    if (typeof valor === "string") dados[chave] = valor;
  }
  const rotulo = typeof corpo.rotulo === "string" ? corpo.rotulo : "Entrega";

  const resultado = await criarEndereco(sessao, dados, rotulo);
  if (!resultado.ok) {
    return Response.json({ erro: "Revise o endereço informado.", erros: resultado.erros }, { status: 422 });
  }
  return Response.json({ ok: true, id: resultado.id }, { status: 201 });
}

export async function DELETE(request: Request) {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ erro: "Não autorizado." }, { status: 401 });

  let id: unknown;
  try {
    id = (new URL(request.url).searchParams.get("id") ?? Number(JSON.parse(await request.text()).id));
  } catch {
    return Response.json({ erro: "Informe o endereço." }, { status: 400 });
  }
  const numero = Number(id);
  if (!Number.isInteger(numero) || numero <= 0) {
    return Response.json({ erro: "Endereço inválido." }, { status: 400 });
  }

  const removido = await removerEndereco(sessao, numero);
  return Response.json({ ok: removido }, { status: removido ? 200 : 404 });
}
