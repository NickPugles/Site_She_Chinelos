import { auth } from "@/lib/auth/server";

const handler = auth?.handler();

const naoConfigurado = () =>
  Response.json(
    { erro: "Autenticação não configurada neste ambiente. Defina NEON_AUTH_BASE_URL e NEON_AUTH_COOKIE_SECRET." },
    { status: 503 },
  );

export const GET = handler?.GET ?? naoConfigurado;
export const POST = handler?.POST ?? naoConfigurado;
export const PUT = handler?.PUT ?? naoConfigurado;
export const PATCH = handler?.PATCH ?? naoConfigurado;
export const DELETE = handler?.DELETE ?? naoConfigurado;
