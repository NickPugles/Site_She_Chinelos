import type { Metadata, Viewport } from "next";
import { Analytics } from "@/components/layout/Analytics";
import { BotaoTopo } from "@/components/layout/BotaoTopo";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { ToastProvider } from "@/components/ui/Toast";
import { obterSessao } from "@/lib/auth/sessao";
import { CarrinhoProvider } from "@/lib/carrinho-context";
import { FavoritosProvider } from "@/lib/favoritos-context";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "She Chinelos | Chinelos Personalizados",
    template: "%s | She Chinelos",
  },
  description:
    "Chinelos personalizados com conforto, qualidade e estilo. Descubra modelos femininos e infantis feitos para acompanhar você em todos os momentos.",
  applicationName: "She Chinelos",
  robots: { index: true, follow: true },
  openGraph: {
    title: "She Chinelos | Chinelos Personalizados",
    description:
      "Chinelos personalizados com conforto, qualidade e estilo. Compre online com uma experiência leve e segura.",
    locale: "pt_BR",
    type: "website",
    siteName: "She Chinelos",
    url: SITE_URL,
    images: [{ url: "/imagens/chinelo-1.jpg", alt: "She Chinelos" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/imagens/chinelo-1.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#fdeef5",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const sessao = await obterSessao();

  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-creme text-neutral-800">
        <CarrinhoProvider>
          <FavoritosProvider>
            <ToastProvider>
              <Navbar papel={sessao?.papel ?? null} />
              <div className="flex-1">{children}</div>
              <Footer />
              <BotaoTopo />
            </ToastProvider>
          </FavoritosProvider>
        </CarrinhoProvider>
        <Analytics />
      </body>
    </html>
  );
}
