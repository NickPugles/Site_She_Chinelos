import { validarCupom } from "@/lib/conta";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const codigo = url.searchParams.get("codigo") ?? "";
  const subtotal = Number(url.searchParams.get("subtotal") ?? "0");
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    return Response.json({ erro: "Subtotal inválido." }, { status: 400 });
  }
  const cupom = await validarCupom(codigo, Math.round(subtotal * 100));
  if (!cupom) {
    return Response.json({ erro: "Cupom inválido, expirado ou abaixo do valor mínimo." }, { status: 404 });
  }
  return Response.json({
    codigo: cupom.codigo,
    desconto: cupom.descontoCentavos / 100,
    freteGratis: cupom.freteGratis,
    tipo: cupom.tipo,
  });
}
