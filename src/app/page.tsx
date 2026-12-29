import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Carrossel } from "@/components/ui/Carrossel";
import { CartaoProduto } from "@/components/ui/CartaoProduto";
import { FormularioNewsletter } from "@/components/ui/FormularioNewsletter";
import type { Produto } from "@/lib/catalogo";
import { bancoDeDados } from "@/lib/db";
import { listarProdutos } from "@/lib/produtos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "She Chinelos | Chinelos Personalizados para Mulheres e Crianças",
};

type Depoimento = {
  autor: string;
  titulo: string;
  comentario: string;
  nota: number;
  demonstracao: boolean;
};

async function listarDepoimentos(): Promise<Depoimento[]> {
  const sql = bancoDeDados();
  const linhas = await sql<{
    autor: string; titulo: string; comentario: string; nota: number; demonstracao: boolean;
  }[]>`
    select autor, titulo, comentario, nota, demonstracao
    from avaliacoes where aprovado = true and demonstracao = true
    order by criado_em desc limit 3
  `;
  return linhas.map((l) => ({
    autor: l.autor,
    titulo: l.titulo,
    comentario: l.comentario,
    nota: Number(l.nota),
    demonstracao: l.demonstracao,
  }));
}

export default async function Page() {
  const [produtos, depoimentos] = await Promise.all([
    listarProdutos(),
    listarDepoimentos(),
  ]);

  const maisVendidos = produtos.filter((p) => p.maisVendido).slice(0, 4);
  const lancamentos = produtos.filter((p) => p.lancamento).slice(0, 4);
  const ofertas = produtos.filter((p) => p.oferta || p.precoAntigo !== null).slice(0, 4);

  return (
    <>
      <div id="inicio" />

      <section className="relative overflow-hidden bg-gradient-to-br from-rosa-claro via-creme to-areia">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-20">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-rosa uppercase">
              Feito com carinho para você
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-rosa-escuro sm:text-5xl lg:text-6xl">
              Seu estilo em cada passo
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-neutral-600 sm:text-lg">
              Chinelos personalizados para mulheres e crianças, com conforto, delicadeza e a sua personalidade em cada detalhe.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/produtos"
                className="rounded-full bg-rosa-escuro px-8 py-3.5 text-sm font-bold tracking-wide text-white uppercase shadow-[0_10px_25px_rgba(185,79,127,0.25)] transition hover:-translate-y-0.5 hover:bg-rosa"
              >
                Compre agora
              </Link>
              <Link
                href="/#sobre"
                className="rounded-full border border-rosa-escuro bg-white/80 px-8 py-3.5 text-sm font-semibold text-rosa-escuro transition hover:bg-white"
              >
                Conheça a marca
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-xs font-medium text-texto-suave">
              <span>✦ Personalização inclusa</span>
              <span>✦ Frete grátis acima de R$ 99</span>
              <span>✦ Troca em até 30 dias</span>
            </div>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-md">
            <div className="absolute inset-4 rounded-full bg-rosa-claro" />
            <Image
              src="/imagens/chinelo-1.jpg"
              alt="Chinelo personalizado She Chinelos"
              fill
              priority
              sizes="(max-width: 768px) 90vw, 420px"
              className="relative rounded-[36px] object-cover shadow-[0_24px_60px_rgba(185,79,127,0.22)]"
            />
          </div>
        </div>
      </section>

      <Carrossel />

      <Vitrine
        id="mais-vendidos"
        eyebrow="Os favoritos"
        titulo="Mais vendidos"
        descricao="Os modelos que mais conquistam nossos clientes."
        produtos={maisVendidos}
        verMaisHref="/produtos?ordem=mais-vendidos"
      />

      <Vitrine
        id="lancamentos"
        eyebrow="Novidades"
        titulo="Lançamentos"
        descricao="Cores e formas recém-chegadas para renovar seu guarda-roupa."
        produtos={lancamentos}
        verMaisHref="/produtos?lancamentos=1"
        fundo="bg-rosa-claro/50"
      />

      <Vitrine
        id="ofertas"
        eyebrow="Preço especial"
        titulo="Ofertas"
        descricao="Oportunidades para escolher seu par favorito com economia."
        produtos={ofertas}
        verMaisHref="/produtos?promocao=1"
      />

      <section id="categorias" className="mx-auto w-full max-w-6xl px-4 py-14">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Categorias</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">Escolha para quem é</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {[
            { nome: "Feminino", href: "/produtos?categoria=Feminino", imagem: "/imagens/chinelo-1.jpg", texto: "Delicadeza, conforto e personalidade para todos os dias." },
            { nome: "Infantil", href: "/produtos?categoria=Infantil", imagem: "/imagens/chinelo-2.jpg", texto: "Leveza e cores alegres para acompanhar os pequenos." },
          ].map((cat) => (
            <Link key={cat.nome} href={cat.href} className="group relative aspect-[16/9] overflow-hidden rounded-[18px] shadow-card">
              <Image src={cat.imagem} alt={`Categoria ${cat.nome}`} fill sizes="(max-width: 640px) 100vw, 45vw" className="object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-rosa-escuro/80 via-rosa-escuro/20 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 p-6 text-white">
                <h3 className="font-display text-2xl font-bold">{cat.nome}</h3>
                <p className="mt-1 text-sm text-white/90">{cat.texto}</p>
                <span className="mt-3 inline-block text-xs font-bold tracking-wider uppercase underline underline-offset-4">Explorar →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-rosa-claro/60 py-14">
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icone: "🎨", titulo: "Personalização", texto: "Escolha cor, tamanho e deixe seu par com a sua cara." },
            { icone: "🚚", titulo: "Frete grátis", texto: "Em compras acima de R$ 99,00 para todo o Brasil." },
            { icone: "🔄", titulo: "Troca descomplicada", texto: "Até 30 dias para trocar tamanho ou modelo." },
            { icone: "🔒", titulo: "Compra segura", texto: "Seus dados protegidos conforme a LGPD." },
          ].map((b) => (
            <div key={b.titulo} className="rounded-2xl bg-white p-6 text-center shadow-card">
              <span className="text-3xl" aria-hidden="true">{b.icone}</span>
              <h3 className="mt-3 font-display text-lg font-bold text-rosa-escuro">{b.titulo}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{b.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Depoimentos</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">O que dizem sobre nós</h2>
          {depoimentos.length > 0 && (
            <p className="mt-2 text-xs text-texto-suave">
              Avaliações ilustrativas de demonstração; depoimentos de compras reais aparecerão após verificação.
            </p>
          )}
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {(depoimentos.length > 0
            ? depoimentos
            : [{ autor: "She Chinelos", titulo: "Aguardando avaliações", comentario: "Ainda não há avaliações publicadas.", nota: 5, demonstracao: false }]
          ).map((d, i) => (
            <figure key={`${d.autor}-${i}`} className="rounded-2xl border border-rosa-borda/70 bg-white p-6 shadow-card">
              <div className="text-dourado" aria-label={`${d.nota} de 5 estrelas`}>{"★".repeat(d.nota)}{"☆".repeat(5 - d.nota)}</div>
              <blockquote className="mt-3 font-display text-lg font-semibold text-rosa-escuro">{d.titulo}</blockquote>
              <figcaption className="mt-2 text-sm leading-relaxed text-neutral-600">
                “{d.comentario}”
                <span className="mt-3 block text-xs font-semibold text-texto-suave">— {d.autor}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="sobre" className="scroll-mt-20 bg-areia py-14">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] shadow-card">
            <Image src="/imagens/chinelo-2.jpg" alt="Chinelos artesanais She Chinelos" fill sizes="(max-width: 768px) 100vw, 45vw" className="object-cover" />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Sobre nós</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">Feito à mão, feito para você</h2>
            <p className="mt-4 leading-relaxed text-neutral-600">
              A <strong className="text-rosa-escuro">She Chinelos</strong> nasceu do desejo de transformar um item simples em algo especial. Cada par é produzido com atenção ao conforto, ao acabamento e à personalidade de quem vai usá-lo — seja para relaxar em casa, passear ou presentear alguém querido.
            </p>
            <p className="mt-3 leading-relaxed text-neutral-600">
              Trabalhamos com estoque organizado por cor e numeração e mantemos nossas informações atualizadas para que você saiba exatamente o que está disponível antes de finalizar seu pedido.
            </p>
            <Link href="/produtos" className="mt-6 inline-block rounded-full bg-rosa-escuro px-7 py-3 text-sm font-semibold text-white transition hover:bg-rosa">
              Explorar coleção
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-rosa-claro py-14">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">Newsletter</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">Receba novidades em primeira mão</h2>
          <p className="mt-3 text-sm text-neutral-600">
            Cadastre-se para saber sobre lançamentos e ofertas. Você pode cancelar a inscrição a qualquer momento, conforme a LGPD.
          </p>
          <FormularioNewsletter />
        </div>
      </section>
    </>
  );
}

function Vitrine({
  id,
  eyebrow,
  titulo,
  descricao,
  produtos,
  verMaisHref,
  fundo = "",
}: {
  id: string;
  eyebrow: string;
  titulo: string;
  descricao: string;
  produtos: Produto[];
  verMaisHref: string;
  fundo?: string;
}) {
  if (produtos.length === 0) return null;
  return (
    <section id={id} className={`scroll-mt-20 py-14 ${fundo}`}>
      <div className="mx-auto w-full max-w-6xl px-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-rosa uppercase">{eyebrow}</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-rosa-escuro">{titulo}</h2>
            <p className="mt-1 text-sm text-texto-suave">{descricao}</p>
          </div>
          <Link href={verMaisHref} className="text-sm font-semibold text-rosa-escuro underline underline-offset-4 hover:text-rosa">
            Ver todos →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {produtos.map((produto) => (
            <CartaoProduto key={produto.id} produto={produto} />
          ))}
        </div>
      </div>
    </section>
  );
}
