/** URL pública usada em metadata, sitemap, robots e compartilhamento social. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://shechinelos.com.br"
    : "http://localhost:3000")
).replace(/\/+$/, "");
