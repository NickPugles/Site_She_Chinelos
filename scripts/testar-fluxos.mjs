import { writeFileSync } from "node:fs";
import postgres from "postgres";
import dotenv from "dotenv";

dotenv.config({ path: new URL("../.env.local", import.meta.url) });

const BASE = "http://localhost:3000";
const sql = postgres(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL, { max: 2 });

let cookies = new Map();
function cookieHeader() {
  return [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}
function storeCookies(res) {
  const list = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  for (const c of list) {
    const [parte] = c.split(";");
    const idx = parte.indexOf("=");
    if (idx < 1) continue;
    const nome = parte.slice(0, idx).trim();
    const valor = parte.slice(idx + 1).trim();
    if (valor === "" || /max-age=0|expires=Thu, 01 Jan 1970/i.test(c)) cookies.delete(nome);
    else cookies.set(nome, valor);
  }
}
async function req(path, opts = {}) {
  const headers = { ...(opts.headers ?? {}) };
  if (cookieHeader()) headers.cookie = cookieHeader();
  headers.Origin = BASE;
  const res = await fetch(BASE + path, { ...opts, headers, redirect: "manual" });
  storeCookies(res);
  return res;
}
async function json(path, opts = {}) {
  const headers = { ...(opts.headers ?? {}), "content-type": "application/json" };
  const res = await req(path, { ...opts, headers });
  const txt = await res.text();
  let data = null;
  try { data = JSON.parse(txt); } catch { data = txt.slice(0, 400); }
  return { status: res.status, data, res };
}

const resultados = [];
function check(nome, cond, detalhe = "") {
  resultados.push({ nome, ok: Boolean(cond), detalhe });
  console.log(`${cond ? "OK  " : "FAIL"} ${nome}${detalhe ? " :: " + detalhe : ""}`);
}

// 1. Navegação pública e headers
for (const rota of ["/", "/produtos", "/produto/chinelo-feminino-floral", "/carrinho", "/checkout", "/favoritos", "/conta/entrar", "/conta/cadastrar", "/conta/recuperar", "/sitemap.xml", "/robots.txt"]) {
  const r = await req(rota);
  check(`GET ${rota}`, r.status === 200, `status=${r.status}`);
}
const redirSlug = await req("/produto/p1");
check("/produto/p1 redireciona para slug SEO", redirSlug.status === 308 && redirSlug.headers.get("location") === "/produto/chinelo-feminino-floral", `status=${redirSlug.status} location=${redirSlug.headers.get("location")}`);
const home = await (await req("/")).text();
check("home tem hero e CTA", home.includes("Compre agora") && home.includes("She Chinelos"));
check("home tem rodapé", home.includes("Newsletter") || home.includes("newsletter"));
const catalogo = await (await req("/produtos")).text();
check("catálogo lista produtos do banco", catalogo.includes("Chinelo Feminino Floral") && catalogo.includes("Feminino") && catalogo.includes("Infantil"));
check("catálogo usa URLs amigáveis", catalogo.includes("/produto/chinelo-feminino-floral"));
const detalhe = await (await req("/produto/chinelo-feminino-floral")).text();
check("detalhe tem JSON-LD Product e variantes", detalhe.includes("application/ld+json") && detalhe.includes("Product") && detalhe.includes("Adicionar ao carrinho"));
check("detalhe exibe tamanhos selecionáveis", detalhe.includes('aria-label="Tamanho 33"') && detalhe.includes('aria-label="Tamanho 40"') && detalhe.includes('aria-label="Tamanho 41, sem estoque"'));
const respHeaders = await req("/");
check("headers de segurança", respHeaders.headers.get("x-content-type-options") === "nosniff" && (respHeaders.headers.get("content-security-policy") ?? "").includes("frame-ancestors 'none'"));
const robots = await (await req("/robots.txt")).text();
check("robots bloqueia /admin e /conta", robots.includes("Disallow: /admin") && robots.includes("Disallow: /conta"));

// 2. Acesso anônimo a áreas protegidas
const anonAdmin = await req("/admin");
const anonAdminHtml = await anonAdmin.text();
check("/admin por URL mostra login do administrador (sem redirecionar ao cliente)", anonAdmin.status === 200 && anonAdminHtml.includes("Login do administrador") && !anonAdminHtml.includes("Entrar na minha conta"), `status=${anonAdmin.status} location=${anonAdmin.headers.get("location")}`);
const anonAdminPedidos = await req("/admin/pedidos");
check("/admin/pedidos por URL mostra login do administrador", anonAdminPedidos.status === 200 && (await anonAdminPedidos.text()).includes("Login do administrador"));
const anonApi = await json("/api/admin/produtos");
check("/api/admin/produtos sem sessão = 403", anonApi.status === 403, `status=${anonApi.status}`);
const anonConta = await req("/conta");
check("/conta sem sessão redireciona", anonConta.status === 307 || anonConta.status === 302, `status=${anonConta.status}`);

// 3. Cadastro de novo cliente (via Neon Auth proxy)
const emailNovo = `cliente.${Date.now()}@exemplo.invalid`;
const senha = "SenhaForte123!";
const cadastro = await json("/api/auth/sign-up/email", {
  method: "POST",
  body: JSON.stringify({ name: "Cliente Teste", email: emailNovo, password: senha }),
});
check("cadastro Neon Auth", cadastro.status === 200 && Boolean(cadastro.data?.token || cookies.size > 0), `status=${cadastro.status} cookies=${cookies.size} resp=${JSON.stringify(cadastro.data).slice(0, 160)}`);

const sair = await json("/api/auth/sign-out", { method: "POST", body: "{}" });
check("sign-out", sair.status === 200);
const entrada = await json("/api/auth/sign-in/email", {
  method: "POST",
  body: JSON.stringify({ email: emailNovo, password: senha }),
});
check("login com e-mail e senha", entrada.status === 200 && Boolean(entrada.data?.token), `status=${entrada.status}`);

const sessaoNova = await json("/api/conta/sessao");
check("sessão autenticada após cadastro", sessaoNova.status === 200 && sessaoNova.data?.autenticado === true, JSON.stringify(sessaoNova.data).slice(0, 180));
const contaNova = await req("/conta");
check("/conta autenticado = 200", contaNova.status === 200, `status=${contaNova.status}`);
const painel = await contaNova.text();
check("painel do cliente tem abas", painel.includes("Dados pessoais") && painel.includes("Endereços") && painel.includes("Pedidos e rastreio"));
const clienteNoAdmin = await req("/admin");
check("cliente sem permissão vê login do administrador (sem redirecionar à conta)", clienteNoAdmin.status === 200 && (await clienteNoAdmin.text()).includes("Login do administrador"), `status=${clienteNoAdmin.status}`);

// 4. Perfil, endereço, favoritos, cupom
const perfil = await json("/api/conta/perfil", {
  method: "PATCH",
  body: JSON.stringify({ nome: "Cliente Teste", cpf: "123.456.789-09", email: emailNovo, telefone: "11 99999-8888", cep: "01310-100", rua: "Avenida Paulista", numero: "100", complemento: "Apto 2", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" }),
});
check("PATCH /api/conta/perfil", perfil.status === 200, JSON.stringify(perfil.data).slice(0, 200));
const endereco = await json("/api/conta/enderecos", {
  method: "POST",
  body: JSON.stringify({ rotulo: "Casa", destinatario: "Cliente Teste", cep: "01310-100", rua: "Avenida Paulista", numero: "100", complemento: "", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" }),
});
check("POST /api/conta/enderecos", endereco.status === 201 || endereco.status === 200, JSON.stringify(endereco.data).slice(0, 180));
const enderecosGet = await json("/api/conta/enderecos");
check("GET /api/conta/enderecos", enderecosGet.status === 200 && enderecosGet.data?.enderecos?.length >= 1);
const fav = await json("/api/favoritos", { method: "POST", body: JSON.stringify({ ids: ["p1", "p3"] }) });
check("POST /api/favoritos", fav.status === 200, JSON.stringify(fav.data));
const favGet = await json("/api/favoritos");
check("GET /api/favoritos", favGet.status === 200 && Array.isArray(favGet.data?.ids) && favGet.data.ids.includes("p1"));
const cupom = await json("/api/cupons?codigo=DEMO10&subtotal=100");
check("cupom DEMO10", cupom.status === 200 && cupom.data?.desconto === 10, JSON.stringify(cupom.data));

// 5. Checkout -> pedido real com estoque, pagamento e entrega pendentes
const [vAntes] = await sql`select estoque from produto_variantes where produto_id = 'p1' and cor = 'Rosa Floral' and tamanho = 33`;
const pedidoResp = await json("/api/pedidos", {
  method: "POST",
  body: JSON.stringify({
    dados: { nome: "Cliente Teste", cpf: "123.456.789-09", email: emailNovo, telefone: "11 99999-8888", cep: "01310-100", rua: "Avenida Paulista", numero: "100", complemento: "Apto 2", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" },
    pagamento: "Pix",
    cupom: "DEMO10",
    neonUserId: sessaoNova.data?.neonUserId,
    itens: [{ id: "p1", cor: "Rosa Floral", tamanho: 33, qtd: 1 }],
  }),
});
check("POST /api/pedidos", pedidoResp.status === 201 && Boolean(pedidoResp.data?.numero), JSON.stringify(pedidoResp.data).slice(0, 300));
const numero = pedidoResp.data?.numero;
if (numero) {
  const [vDepois] = await sql`select estoque from produto_variantes where produto_id = 'p1' and cor = 'Rosa Floral' and tamanho = 33`;
  check("estoque da variante decrementado", vDepois.estoque === vAntes.estoque - 1, `antes=${vAntes.estoque} depois=${vDepois.estoque}`);
  const [mov] = await sql`select * from movimentacoes_estoque where pedido_id = (select id from pedidos where numero = ${numero})`;
  check("movimentação de venda registrada", Boolean(mov) && mov.tipo === "venda");
  const [pg] = await sql`select * from pagamentos where pedido_id = (select id from pedidos where numero = ${numero})`;
  const [en] = await sql`select * from entregas where pedido_id = (select id from pedidos where numero = ${numero})`;
  check("pagamento pendente de gateway (sem aprovação falsa)", Boolean(pg) && pg.status === "pendente_gateway");
  check("entrega aguardando pagamento", Boolean(en) && en.status === "aguardando_pagamento");
  check("pedido vinculado ao neon_user_id", Boolean((await sql`select neon_user_id from pedidos where numero = ${numero}`)[0]?.neon_user_id));
  const resumo = await json(`/api/pedidos/${numero}`);
  check("GET /api/pedidos/[numero]", resumo.status === 200 && resumo.data?.numero === numero && resumo.data?.desconto === undefined, JSON.stringify(resumo.data).slice(0, 180));
  const paginaPedido = await req(`/pedido/${numero}`);
  check("página /pedido/[numero] = 200", paginaPedido.status === 200);
  const exportDados = await json("/api/conta/dados");
  check("exportação LGPD inclui pedido", exportDados.status === 200 && exportDados.data?.pedidos?.some((p) => p.numero === numero));
}

// 6. Promover usuário a admin e testar painel
await sql`update usuarios set papel = 'admin' where lower(email) = ${emailNovo}`;
const adminPage = await req("/admin");
check("/admin com papel admin = 200", adminPage.status === 200, `status=${adminPage.status}`);
const adminHtml = await adminPage.text();
check("dashboard admin renderiza", adminHtml.includes("Painel administrativo") && adminHtml.includes("Faturamento confirmado"));

for (const [rota, chave] of [["/api/admin/produtos", "produtos"], ["/api/admin/estoque", "variantes"], ["/api/admin/pedidos", "pedidos"], ["/api/admin/clientes", "clientes"], ["/api/admin/logs", "logs"]]) {
  const r = await json(rota);
  check(`GET ${rota}`, r.status === 200 && Array.isArray(r.data?.[chave]), `status=${r.status} n=${r.data?.[chave]?.length}`);
}
for (const rota of ["/admin/produtos", "/admin/estoque", "/admin/pedidos", "/admin/logs"]) {
  const r = await req(rota);
  check(`GET ${rota}`, r.status === 200, `status=${r.status}`);
}
const pedidosHtml = await (await req("/admin/pedidos")).text();
check("painel de pedidos tem filtros de status e pesquisa por cliente",
  ["Todos os pedidos", "Pedidos a fazer", "Pedidos em andamento", "Pedidos concluídos", "Pesquisar pedidos por nome do cliente", "Status do pedido"].every((t) => pedidosHtml.includes(t)));
const filtroFazer = await json("/api/admin/pedidos?status=a_fazer");
check("filtro 'Pedidos a fazer' via API", filtroFazer.status === 200 && filtroFazer.data?.pedidos?.every((p) => ["Aguardando configuração do pagamento", "Pagamento confirmado"].includes(p.status)));
const buscaCliente = await json(`/api/admin/pedidos?busca=${encodeURIComponent("Cliente Teste")}`);
check("pesquisa de pedidos por nome do cliente via API", buscaCliente.status === 200 && buscaCliente.data?.pedidos?.some((p) => p.nome === "Cliente Teste" && p.email === emailNovo));

// 7. Operações de admin: movimentação de estoque e log
const estoqueAdmin = await json("/api/admin/estoque");
const variante = estoqueAdmin.data?.variantes?.[0];
if (variante) {
  const mov = await json("/api/admin/estoque", {
    method: "POST",
    body: JSON.stringify({ varianteId: variante.id, tipo: "entrada", quantidade: 2, motivo: "teste automatizado" }),
  });
  check("POST /api/admin/estoque (entrada)", mov.status === 201 && mov.data?.ok === true, JSON.stringify(mov.data));
  const ajuste = await json("/api/admin/estoque", {
    method: "POST",
    body: JSON.stringify({ varianteId: variante.id, tipo: "ajuste", quantidade: variante.estoque, motivo: "restauração após teste" }),
  });
  check("POST /api/admin/estoque (ajuste de restauração)", ajuste.status === 201);
  const [vAtual] = await sql`select id, estoque from produto_variantes where produto_id = 'p1' and cor = 'Rosa Floral' and tamanho = 33`;
  if (vAtual && vAtual.estoque !== vAntes.estoque) {
    await json("/api/admin/estoque", {
      method: "POST",
      body: JSON.stringify({ varianteId: vAtual.id, tipo: "ajuste", quantidade: vAntes.estoque, motivo: "restauração após teste" }),
    });
  }
}
const logs = await json("/api/admin/logs");
check("logs de operação registrados", logs.status === 200 && logs.data?.logs?.some((l) => l.acao === "estoque.entrada"));

if (numero) {
  const attAndamento = await json("/api/admin/pedidos", {
    method: "PATCH",
    body: JSON.stringify({ numero, status: "Em preparação" }),
  });
  check("alteração direta de status do pedido (Em preparação)", attAndamento.status === 200 && attAndamento.data?.ok === true, JSON.stringify(attAndamento.data));
  const noGrupoAndamento = await json("/api/admin/pedidos?status=em_andamento");
  check("pedido atualizado aparece em 'Pedidos em andamento'", noGrupoAndamento.data?.pedidos?.some((p) => p.numero === numero));
  const att = await json("/api/admin/pedidos", {
    method: "PATCH",
    body: JSON.stringify({ numero, status: "Aguardando configuração do pagamento", statusEntrega: "aguardando_pagamento" }),
  });
  check("PATCH /api/admin/pedidos (restauração)", att.status === 200 && att.data?.ok === true, JSON.stringify(att.data));
}

const produtosAdmin = await json("/api/admin/produtos");
const p8 = produtosAdmin.data?.produtos?.find((p) => p.id === "p8");
if (p8) {
  const attProd = await json("/api/admin/produtos", {
    method: "PATCH",
    body: JSON.stringify({
      ...p8,
      precoAntigo: p8.precoAntigo,
      galeria: p8.galeria,
      cores: p8.cores,
      tamanhos: p8.tamanhos,
    }),
  });
  check("PATCH /api/admin/produtos (atualização completa)", attProd.status === 200 && attProd.data?.ok === true, JSON.stringify(attProd.data));
  const desativar = await json("/api/admin/produtos", { method: "PATCH", body: JSON.stringify({ id: "p8", ativo: false }) });
  const reativar = await json("/api/admin/produtos", { method: "PATCH", body: JSON.stringify({ id: "p8", ativo: true }) });
  check("PATCH /api/admin/produtos (desativar/ativar)", desativar.status === 200 && desativar.data?.ok === true && reativar.status === 200 && reativar.data?.ok === true);
  const logsProd = await json("/api/admin/logs");
  check("log de atualização de produto", logsProd.data?.logs?.some((l) => l.acao === "produto.atualizar"));
}

// 8. Rejeição de payload inválido no checkout
const invalido = await json("/api/pedidos", {
  method: "POST",
  body: JSON.stringify({ dados: { nome: "X" }, pagamento: "PIX", itens: [{ id: "p1", cor: "Rosa Floral", tamanho: 33, qtd: 999 }] }),
});
check("checkout rejeita estoque/dados inválidos", invalido.status === 422, `status=${invalido.status}`);

// 9. LGPD: exclusão de dados em autosserviço com anonimização de pedidos
const cookiesAdmin = cookies;
cookies = new Map();
const emailLgpd = `lgpd.${Date.now()}@exemplo.invalid`;
const cadLgpd = await json("/api/auth/sign-up/email", {
  method: "POST",
  body: JSON.stringify({ name: "Cliente LGPD", email: emailLgpd, password: senha }),
});
check("cadastro de titular para exclusão LGPD", cadLgpd.status === 200, `status=${cadLgpd.status}`);
const pedidoLgpd = await json("/api/pedidos", {
  method: "POST",
  body: JSON.stringify({
    dados: { nome: "Cliente LGPD", cpf: "123.456.789-09", email: emailLgpd, telefone: "11 99999-8888", cep: "01310-100", rua: "Avenida Paulista", numero: "100", complemento: "", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" },
    pagamento: "Pix",
    neonUserId: cadLgpd.data?.user?.id,
    itens: [{ id: "p1", cor: "Rosa Floral", tamanho: 33, qtd: 1 }],
  }),
});
check("pedido criado antes da exclusão LGPD", pedidoLgpd.status === 201 && Boolean(pedidoLgpd.data?.numero));
const excluirLgpd = await json("/api/conta/dados", { method: "DELETE" });
check("DELETE /api/conta/dados (exclusão LGPD)", excluirLgpd.status === 200 && excluirLgpd.data?.ok === true, JSON.stringify(excluirLgpd.data));
const aposExcluir = await json("/api/conta/dados");
check("sessão invalidada após exclusão LGPD", aposExcluir.status === 401, `status=${aposExcluir.status}`);
const [restoUsuario] = await sql`select count(*)::int as n from usuarios where lower(email) = ${emailLgpd}`;
const [restoFavoritos] = await sql`select count(*)::int as n from favoritos where neon_user_id = ${cadLgpd.data?.user?.id ?? ""}`;
const [pedidoAnonimizado] = await sql`select nome, email, cpf, telefone, cep, neon_user_id from pedidos where numero = ${pedidoLgpd.data?.numero ?? ""}`;
check("dados cadastrais e favoritos apagados", restoUsuario.n === 0 && restoFavoritos.n === 0);
check("pedido anonimizado sem dados pessoais",
  pedidoAnonimizado?.nome === "Dados excluídos (LGPD)" && pedidoAnonimizado.email === "anonimizado@lgpd.invalid" && pedidoAnonimizado.cpf === "" && pedidoAnonimizado.telefone === "" && pedidoAnonimizado.cep === "" && pedidoAnonimizado.neon_user_id === null,
  JSON.stringify(pedidoAnonimizado));
await sql`update produto_variantes set estoque = ${vAntes.estoque} where produto_id = 'p1' and cor = 'Rosa Floral' and tamanho = 33`;
await sql`delete from movimentacoes_estoque where pedido_id = (select id from pedidos where numero = ${pedidoLgpd.data?.numero ?? ""})`;
await sql`delete from pagamentos where pedido_id = (select id from pedidos where numero = ${pedidoLgpd.data?.numero ?? ""})`;
await sql`delete from entregas where pedido_id = (select id from pedidos where numero = ${pedidoLgpd.data?.numero ?? ""})`;
await sql`delete from pedidos where numero = ${pedidoLgpd.data?.numero ?? ""}`;
cookies = cookiesAdmin;

await sql.end();
const falhas = resultados.filter((r) => !r.ok);
console.log(`\nTOTAL: ${resultados.length} | OK: ${resultados.length - falhas.length} | FALHAS: ${falhas.length}`);
if (falhas.length) {
  writeFileSync("C:/Users/nicol/AppData/Local/Temp/opencode/falhas-teste.json", JSON.stringify(falhas, null, 2));
  process.exitCode = 1;
}
