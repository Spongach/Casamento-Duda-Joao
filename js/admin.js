import { CONFIG } from "../config.js";
import { supabase } from "./supabase.js";
import { $, el, ordena, faixaPreco } from "./site.js";
import { iniciaFinanceiro, carregaFinanceiro } from "./financeiro.js";
import { iniciaConvidados, carregaConvidados, atualizaRsvpsConvidados } from "./convidados.js";
import { iniciaGaleria, carregaGaleria } from "./galeria-admin.js";
import { iniciaAvisos, carregaAvisos } from "./avisos-admin.js";
import { iniciaAcesso, iniciaTrocaSenha, geraSenha } from "./auth.js";
import { iniciaQrCode } from "./qrcode-admin.js";
import { iniciaSobre, carregaSobre } from "./sobre-admin.js";
import { abreImagem, reduz } from "./reduz-foto.js";

const botao = (texto, onClick, classe = "") =>
  el("button", { type: "button", textContent: texto, className: classe, onclick: onClick });
const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");

// ---------- Login (só entra quem tem papel "casal" na tabela perfis) ----------
iniciaTrocaSenha();
iniciaAcesso({
  papel: "casal",
  aoEntrar: async (perfil) => {
    $("linkPlanilha").href = CONFIG.PLANILHA_URL;
    $("contaInfo").textContent = `Você entrou como ${perfil.nome} (${perfil.email}).`;
    $("linkPadrinhos").textContent = new URL("../padrinhos/", location.href).href;
    await Promise.all([
      carregaPadrinhos(), carregaOrientacoes(), carregaIdeias(), carregaPresentes(),
      carregaRsvp(), carregaRecados(), carregaAchados(), carregaFinanceiro(), carregaConvidados(), carregaGaleria(), carregaAvisos(), carregaSobre(),
    ]);
  },
});

iniciaFinanceiro();
iniciaConvidados();
iniciaGaleria();
iniciaQrCode();
iniciaAvisos();
iniciaSobre();

// ---------- Abas ----------
document.querySelectorAll(".abas button").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".abas button").forEach((x) => x.classList.toggle("ativa", x === b));
    document.querySelectorAll(".aba").forEach((a) => (a.hidden = a.id !== `aba-${b.dataset.aba}`));
  })
);

// ---------- Padrinhos (criar e gerir acessos) ----------
// Criar usuário exige a chave de administrador, que só existe no servidor:
// por isso tudo passa pela Edge Function "gerir-usuarios" (supabase/functions/gerir-usuarios).
async function gerir(acao, dados = {}) {
  const { data, error } = await supabase.functions.invoke("gerir-usuarios", { body: { acao, ...dados } });
  if (error) {
    console.error(error);
    return { ok: false, erro: "Não consegui falar com a função gerir-usuarios. Ela já foi publicada no Supabase? (veja o README)" };
  }
  return data ?? { ok: false, erro: "Resposta vazia do servidor." };
}

function mostraCredenciais(nome, email, senha) {
  const link = new URL("../padrinhos/", location.href).href;
  $("credenciaisTexto").textContent =
    `Olá, ${nome}! Este é o seu acesso à área dos padrinhos:\nLink: ${link}\nE-mail: ${email}\nSenha: ${senha}\n(Depois de entrar, você pode trocar a senha.)`;
  $("btnCopiar").textContent = "Copiar";
  $("credenciais").hidden = false;
  $("credenciais").scrollIntoView({ behavior: "smooth", block: "center" });
}

$("btnCopiar").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("credenciaisTexto").textContent);
    $("btnCopiar").textContent = "Copiado!";
  } catch {
    $("btnCopiar").textContent = "Selecione o texto e copie à mão";
  }
});

$("btnGerarSenha").addEventListener("click", () => { $("padSenha").value = geraSenha(); });

$("formPadrinho").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const msg = $("padMsg");
  msg.textContent = "";
  msg.className = "erro";
  const enviar = ev.target.querySelector("button[type=submit]");
  enviar.disabled = true;

  const nome = $("padNome").value.trim();
  const email = $("padEmail").value.trim().toLowerCase();
  const senha = $("padSenha").value;
  const r = await gerir("criar", { nome, email, senha });
  enviar.disabled = false;
  if (!r.ok) { msg.textContent = r.erro; return; }

  ev.target.reset();
  mostraCredenciais(nome, email, senha);
  carregaPadrinhos();
});

async function carregaPadrinhos() {
  const [{ data, error }, { data: sites }] = await Promise.all([
    supabase.from("perfis").select("*").eq("papel", "padrinho").order("nome"),
    supabase.from("padrinhos_site").select("id, nome, visivel, oculto_pelo_casal, instagram, foto"),
  ]);
  if (error) return;
  const siteDe = new Map((sites ?? []).map((s) => [s.id, s]));
  const statusSite = (s) =>
    !s ? "Perfil no site: ainda não preencheu"
      : s.oculto_pelo_casal ? "Perfil no site: escondido por vocês"
      : !s.visivel ? "Perfil no site: preenchido, mas a pessoa escolheu não mostrar"
      : `Perfil no site: aparece como "${s.nome}"${s.instagram ? ` (Instagram ${s.instagram})` : ""}`;
  if (!data.length) {
    $("listaPadrinhos").replaceChildren(el("li", {}, el("div", { textContent: "Nenhum acesso criado ainda." })));
    return;
  }
  $("listaPadrinhos").replaceChildren(
    ...ordena(data, (p) => p.nome).map((p) =>
      el("li", {},
        siteDe.get(p.id)?.foto ? el("img", { src: urlFotoPadrinho(siteDe.get(p.id).foto), alt: "" }) : null,
        el("div", {},
          el("strong", { textContent: p.nome }),
          " ",
          el("span", { className: `badge ${p.ativo ? "ativo" : "inativo"}`, textContent: p.ativo ? "Ativo" : "Desativado" }),
          el("p", { textContent: p.email }),
          el("small", { textContent: `Criado em ${dataBR(p.created_at)}` }),
          el("p", { className: "dica", textContent: statusSite(siteDe.get(p.id)) })
        ),
        el("div", { className: "acoes" },
          botaoFotoPadrinho(p, siteDe.get(p.id)),
          siteDe.has(p.id)
            ? botao(siteDe.get(p.id).oculto_pelo_casal ? "Mostrar no site" : "Esconder do site", async () => {
                const s = siteDe.get(p.id);
                const { error: e } = await supabase.from("padrinhos_site").update({ oculto_pelo_casal: !s.oculto_pelo_casal }).eq("id", p.id);
                if (e) return alert("Não foi possível alterar: " + e.message);
                carregaPadrinhos();
              }, "sec")
            : null,
          botao(p.ativo ? "Desativar" : "Reativar", async () => {
            if (p.ativo && !confirm(`Desativar o acesso de ${p.nome}? A pessoa deixa de conseguir entrar (dá pra reativar depois).`)) return;
            const r = await gerir("definir_ativo", { id: p.id, ativo: !p.ativo });
            if (!r.ok) return alert(r.erro);
            carregaPadrinhos();
          }, "sec"),
          botao("Nova senha", async () => {
            const digitada = prompt(`Nova senha para ${p.nome} (mín. 8 caracteres).\nDeixe em branco para gerar uma automaticamente:`);
            if (digitada === null) return;
            const senha = digitada === "" ? geraSenha() : digitada;
            const r = await gerir("redefinir_senha", { id: p.id, senha });
            if (!r.ok) return alert(r.erro);
            mostraCredenciais(p.nome, p.email, senha);
          }, "sec"),
          botao("Excluir", async () => {
            if (!confirm(`Excluir o acesso de ${p.nome}? Isso não dá pra desfazer.`)) return;
            const r = await gerir("excluir", { id: p.id });
            if (!r.ok) return alert(r.erro);
            carregaPadrinhos();
          }, "sec")
        )
      )
    )
  );
}

// Foto do padrinho no site: os noivos também podem enviar (o arquivo vai pro
// Storage, bucket "padrinhos", reduzido aqui no navegador). O padrinho pode trocar depois.
const urlFotoPadrinho = (caminho) => supabase.storage.from("padrinhos").getPublicUrl(caminho).data.publicUrl;

function botaoFotoPadrinho(p, site) {
  const entrada = el("input", { type: "file", accept: "image/*", hidden: true });
  const rotulo = site?.foto ? "Trocar foto" : "Enviar foto";
  const b = botao(rotulo, () => entrada.click(), "sec");
  entrada.addEventListener("change", async () => {
    const arquivo = entrada.files[0];
    if (!arquivo) return;
    b.disabled = true;
    b.textContent = "Enviando...";
    try {
      const imagem = await abreImagem(arquivo);
      const blob = await reduz(imagem, { lado: 800, qualidade: 0.82 });
      imagem.close?.();
      const caminho = `${p.id}/${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from("padrinhos").upload(caminho, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (up.error) throw up.error;
      const { error } = site
        ? await supabase.from("padrinhos_site").update({ foto: caminho }).eq("id", p.id)
        : await supabase.from("padrinhos_site").insert({ id: p.id, nome: p.nome, foto: caminho });
      if (error) { await supabase.storage.from("padrinhos").remove([caminho]); throw error; }
      if (site?.foto) await supabase.storage.from("padrinhos").remove([site.foto]);
      carregaPadrinhos();
    } catch (e) {
      alert("Não foi possível enviar a foto: " + (e.message || e));
      b.disabled = false;
      b.textContent = rotulo;
    }
  });
  return el("span", {}, b, entrada);
}

// ---------- Orientações para os padrinhos ----------
// Fotos ficam no bucket PRIVADO "orientacoes" (só casal e padrinhos logados veem, por link temporário).
const BUCKET_ORI = "orientacoes";
let orientacaoEditando = null; // id da orientação que está no formulário (null = nova)
let oriFotosSalvas = [];       // caminhos já salvos da orientação em edição
let oriFotosNovas = [];        // [{ blob, url }] reduzidas aqui, ainda não enviadas

async function linksFotos(caminhos) {
  if (!caminhos?.length) return new Map();
  const { data } = await supabase.storage.from(BUCKET_ORI).createSignedUrls(caminhos, 3600);
  return new Map((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}

async function desenhaFotosForm() {
  const links = await linksFotos(oriFotosSalvas);
  const item = (src, remover) =>
    el("li", {}, el("img", { src: src || "", alt: "" }), botao("✕", remover, "sec"));
  $("oriFotos").replaceChildren(
    ...oriFotosSalvas.map((c) => item(links.get(c), () => { oriFotosSalvas = oriFotosSalvas.filter((x) => x !== c); desenhaFotosForm(); })),
    ...oriFotosNovas.map((f) => item(f.url, () => { oriFotosNovas = oriFotosNovas.filter((x) => x !== f); desenhaFotosForm(); }))
  );
}

$("oriArquivos").addEventListener("change", async (ev) => {
  const msg = $("oriMsg");
  msg.className = "";
  for (const arquivo of ev.target.files) {
    try {
      const imagem = await abreImagem(arquivo);
      const blob = await reduz(imagem, { lado: 1600, qualidade: 0.85 });
      imagem.close?.();
      oriFotosNovas.push({ blob, url: URL.createObjectURL(blob) });
    } catch {
      msg.className = "erro";
      msg.textContent = `Não consegui abrir "${arquivo.name}". Tente uma foto JPG ou PNG.`;
    }
  }
  ev.target.value = "";
  desenhaFotosForm();
});

function limpaFormOrientacao() {
  orientacaoEditando = null;
  oriFotosSalvas = [];
  oriFotosNovas = [];
  $("formOrientacao").reset();
  $("oriFotos").replaceChildren();
  $("oriSalvar").textContent = "Salvar rascunho";
  $("oriCancelar").hidden = true;
}
$("oriCancelar").addEventListener("click", () => { limpaFormOrientacao(); $("oriMsg").textContent = ""; });

async function carregaOrientacoes() {
  const { data, error } = await supabase.from("orientacoes").select("*").order("ordem").order("created_at");
  if (error) return;
  const links = await linksFotos(data.flatMap((o) => o.fotos ?? []));
  const render = (publicado) =>
    data.filter((o) => o.publicado === publicado).map((o) =>
      el("li", {},
        el("div", {},
          el("strong", { textContent: o.titulo }),
          el("p", { className: "texto-pre", textContent: o.texto || "" }),
          o.fotos?.length
            ? el("div", { className: "ori-miniaturas" },
                ...o.fotos.map((c) => el("a", { href: links.get(c) || "#", target: "_blank", rel: "noopener" }, el("img", { src: links.get(c) || "", alt: "" }))))
            : null,
          el("small", { textContent: `Ordem ${o.ordem}${o.fotos?.length ? ` · ${o.fotos.length} foto${o.fotos.length > 1 ? "s" : ""}` : ""}` })
        ),
        el("div", { className: "acoes" },
          botao(publicado ? "Despublicar" : "Publicar", async () => {
            const { error: e } = await supabase.from("orientacoes").update({ publicado: !publicado }).eq("id", o.id);
            if (e) return alert("Não foi possível alterar: " + e.message);
            carregaOrientacoes();
          }, publicado ? "sec" : "ok"),
          botao("Editar", () => {
            limpaFormOrientacao();
            orientacaoEditando = o.id;
            oriFotosSalvas = [...(o.fotos ?? [])];
            $("oriTitulo").value = o.titulo;
            $("oriTexto").value = o.texto || "";
            $("oriOrdem").value = o.ordem;
            $("oriSalvar").textContent = "Salvar alterações";
            $("oriCancelar").hidden = false;
            $("oriMsg").textContent = "";
            desenhaFotosForm();
            $("formOrientacao").scrollIntoView({ behavior: "smooth", block: "center" });
          }, "sec"),
          botao("Excluir", async () => {
            if (!confirm("Excluir esta orientação?")) return;
            const { error: e } = await supabase.from("orientacoes").delete().eq("id", o.id);
            if (e) return alert("Não foi possível excluir: " + e.message);
            if (o.fotos?.length) await supabase.storage.from(BUCKET_ORI).remove(o.fotos);
            if (orientacaoEditando === o.id) limpaFormOrientacao();
            carregaOrientacoes();
          }, "sec")
        )
      )
    );
  $("listaOriRascunhos").replaceChildren(...render(false));
  $("listaOriPublicadas").replaceChildren(...render(true));
}

$("formOrientacao").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const msg = $("oriMsg");
  const salvar = $("oriSalvar");
  salvar.disabled = true;
  const enviadas = [];
  try {
    // 1) sobe as fotos novas
    for (const [n, f] of oriFotosNovas.entries()) {
      msg.className = "";
      msg.textContent = `Enviando foto ${n + 1} de ${oriFotosNovas.length}...`;
      const caminho = `${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET_ORI).upload(caminho, f.blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error("Não consegui enviar a foto: " + error.message + " (o schema.sql novo já foi rodado no Supabase?)");
      enviadas.push(caminho);
    }
    // 2) salva a orientação
    const campos = {
      titulo: $("oriTitulo").value.trim(),
      texto: $("oriTexto").value.trim() || null,
      ordem: Number($("oriOrdem").value) || 0,
      fotos: [...oriFotosSalvas, ...enviadas],
    };
    let antigas = [];
    if (orientacaoEditando) {
      const { data: atual } = await supabase.from("orientacoes").select("fotos").eq("id", orientacaoEditando).maybeSingle();
      antigas = (atual?.fotos ?? []).filter((c) => !campos.fotos.includes(c));
    }
    const { error } = orientacaoEditando
      ? await supabase.from("orientacoes").update(campos).eq("id", orientacaoEditando)
      : await supabase.from("orientacoes").insert({ ...campos, publicado: false });
    if (error) throw new Error("Não foi possível salvar: " + error.message);
    // 3) fotos tiradas da orientação não ficam ocupando espaço
    if (antigas.length) await supabase.storage.from(BUCKET_ORI).remove(antigas);
    limpaFormOrientacao();
    msg.className = "sucesso";
    msg.textContent = "Orientação salva!";
    carregaOrientacoes();
  } catch (e) {
    if (enviadas.length) await supabase.storage.from(BUCKET_ORI).remove(enviadas);
    msg.className = "erro";
    msg.textContent = e.message;
  } finally {
    salvar.disabled = false;
  }
});

// ---------- Ideias ----------
async function carregaIdeias() {
  const { data, error } = await supabase.from("ideias").select("*").order("created_at", { ascending: false });
  if (error) return;
  $("listaIdeias").replaceChildren(
    ...ordena(data, (i) => i.titulo).map((i) =>
      el("li", {},
        el("div", {}, el("strong", { textContent: i.titulo }), el("p", { textContent: i.descricao || "" }),
          el("small", { textContent: `${i.autor || ""} · ${dataBR(i.created_at)}` })),
        botao("Excluir", async () => {
          if (!confirm("Excluir esta ideia?")) return;
          await supabase.from("ideias").delete().eq("id", i.id);
          carregaIdeias();
        }, "sec")
      )
    )
  );
}

$("formIdeia").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const { data } = await supabase.auth.getUser();
  const { error } = await supabase.from("ideias").insert({
    titulo: $("ideiaTitulo").value.trim(),
    descricao: $("ideiaDescricao").value.trim() || null,
    autor: data.user?.email ?? null,
  });
  if (!error) { ev.target.reset(); carregaIdeias(); }
});

// ---------- Presentes ----------
// Cadastrou = já aparece na lista dos convidados (a menos que desmarque "Mostrar na lista").
// Aqui no painel aparecem todos, visíveis ou ocultos.
let presenteEditando = null; // id do presente que está no formulário (null = novo)
const urlHttp = (u) => /^https?:\/\//i.test(u);
const nomeDoSite = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "Loja"; } };

const CAMPOS_LINK = [
  { classe: "rep-loja", chave: "loja", placeholder: "Loja (ex: Amazon)", max: 60 },
  { classe: "rep-url", chave: "url", placeholder: "https://link-do-produto", tipo: "url", max: 800 },
];
const CAMPOS_LOJA = [
  { classe: "rep-nome", chave: "nome", placeholder: "Loja (ex: Magazine Luiza)", max: 80 },
  { classe: "rep-endereco", chave: "endereco", placeholder: "Endereço, shopping ou cidade", max: 160 },
];

function linhaRepetidor(container, campos, valores = {}) {
  const linha = el("div", { className: "linha-campo repetidor__linha" },
    ...campos.map((c) => el("input", { className: c.classe, placeholder: c.placeholder, type: c.tipo || "text", maxLength: c.max, value: valores[c.chave] || "" })),
    botao("✕", () => linha.remove(), "sec")
  );
  container.append(linha);
}
const leRepetidor = (container, campos) =>
  [...container.querySelectorAll(".repetidor__linha")].map((l) =>
    Object.fromEntries(campos.map((c) => [c.chave, l.querySelector(`.${c.classe}`).value.trim()]))
  );

function limpaFormPresente() {
  presenteEditando = null;
  $("formPresente").reset();
  $("presLinks").replaceChildren();
  $("presLojas").replaceChildren();
  linhaRepetidor($("presLinks"), CAMPOS_LINK);
  linhaRepetidor($("presLojas"), CAMPOS_LOJA);
  $("presSalvar").textContent = "Cadastrar presente";
  $("presCancelar").hidden = true;
}
$("btnAddLink").addEventListener("click", () => linhaRepetidor($("presLinks"), CAMPOS_LINK));
$("btnAddLoja").addEventListener("click", () => linhaRepetidor($("presLojas"), CAMPOS_LOJA));
$("presCancelar").addEventListener("click", () => { limpaFormPresente(); $("presMsg").textContent = ""; });
limpaFormPresente();

function editaPresente(p) {
  limpaFormPresente();
  presenteEditando = p.id;
  $("presNome").value = p.nome;
  $("presSubtitulo").value = p.subtitulo || "";
  $("presLista").value = p.lista || "casamento";
  $("presPreco").value = p.preco ?? "";
  $("presPrecoMax").value = p.preco_max ?? "";
  $("presCor").value = p.cor || "";
  $("presImagem").value = p.imagem_url || "";
  $("presDescricao").value = p.descricao || "";
  $("presMotivo").value = p.motivo || "";
  $("presNaoGostamos").value = p.nao_gostamos || "";
  $("presPublicado").checked = p.publicado;
  $("presLinks").replaceChildren();
  $("presLojas").replaceChildren();
  const links = p.links?.length ? p.links : p.link_url ? [{ loja: "", url: p.link_url }] : [{}];
  links.forEach((l) => linhaRepetidor($("presLinks"), CAMPOS_LINK, l));
  (p.lojas_fisicas?.length ? p.lojas_fisicas : [{}]).forEach((l) => linhaRepetidor($("presLojas"), CAMPOS_LOJA, l));
  $("presSalvar").textContent = "Salvar alterações";
  $("presCancelar").hidden = false;
  $("presMsg").textContent = "";
  $("formPresente").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function carregaPresentes() {
  const { data, error } = await supabase.from("presentes").select("*");
  if (error) return;
  const visiveis = data.filter((p) => p.publicado).length;
  $("presContagem").textContent = data.length ? `(${data.length}: ${visiveis} na lista, ${data.length - visiveis} ocultos)` : "";
  if (!data.length) {
    $("listaPresentes").replaceChildren(el("li", {}, el("div", { textContent: "Nenhum presente cadastrado ainda." })));
    return;
  }
  $("listaPresentes").replaceChildren(
    ...ordena(data, (p) => p.nome).map((p) => {
      const detalhes = [
        faixaPreco(p.preco, p.preco_max) || null,
        p.links?.length ? `${p.links.length} link${p.links.length > 1 ? "s" : ""}` : null,
        p.lojas_fisicas?.length ? `${p.lojas_fisicas.length} loja${p.lojas_fisicas.length > 1 ? "s" : ""}` : null,
        p.cor ? `cor: ${p.cor}` : null,
      ].filter(Boolean).join(" · ");
      return el("li", {},
        p.imagem_url ? el("img", { src: p.imagem_url, alt: "" }) : null,
        el("div", {},
          el("strong", { textContent: p.nome }),
          " ",
          el("span", { className: `badge ${p.publicado ? "ativo" : "inativo"}`, textContent: p.publicado ? "Na lista" : "Oculto" }),
          p.lista === "jantar" ? el("span", { className: "badge inativo", textContent: "Jantar" }) : null,
          detalhes ? el("p", { textContent: detalhes }) : null,
          p.nao_gostamos ? el("small", { textContent: `Dica: ${p.nao_gostamos}` }) : null
        ),
        el("div", { className: "acoes" },
          botao("Editar", () => editaPresente(p), "sec"),
          botao(p.publicado ? "Ocultar" : "Mostrar na lista", async () => {
            const { error: e } = await supabase.from("presentes").update({ publicado: !p.publicado }).eq("id", p.id);
            if (e) return alert("Não foi possível alterar: " + e.message);
            carregaPresentes();
          }, p.publicado ? "sec" : "ok"),
          botao("Excluir", async () => {
            if (!confirm(`Excluir o presente "${p.nome}"?`)) return;
            await supabase.from("presentes").delete().eq("id", p.id);
            if (presenteEditando === p.id) limpaFormPresente();
            carregaPresentes();
          }, "sec")
        )
      );
    })
  );
}

$("formPresente").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const msg = $("presMsg");
  msg.className = "erro";
  msg.textContent = "";

  const links = leRepetidor($("presLinks"), CAMPOS_LINK).filter((l) => l.url);
  const ruim = links.find((l) => !urlHttp(l.url));
  if (ruim) { msg.textContent = `O link "${ruim.url}" precisa começar com http:// ou https://`; return; }
  links.forEach((l) => { l.loja = l.loja || nomeDoSite(l.url); });
  const lojas = leRepetidor($("presLojas"), CAMPOS_LOJA).filter((l) => l.nome);

  const numero = (id) => ($(id).value === "" ? null : Number($(id).value));
  let preco = numero("presPreco");
  let precoMax = numero("presPrecoMax");
  if (preco == null && precoMax != null) [preco, precoMax] = [precoMax, null]; // só o "até": vira preço fixo
  if (preco != null && precoMax != null && precoMax < preco) [preco, precoMax] = [precoMax, preco]; // digitou invertido
  if (precoMax === preco) precoMax = null;

  const campos = {
    nome: $("presNome").value.trim(),
    subtitulo: $("presSubtitulo").value.trim() || null,
    lista: $("presLista").value,
    preco,
    preco_max: precoMax,
    cor: $("presCor").value.trim() || null,
    imagem_url: $("presImagem").value.trim() || null,
    descricao: $("presDescricao").value.trim() || null,
    motivo: $("presMotivo").value.trim() || null,
    nao_gostamos: $("presNaoGostamos").value.trim() || null,
    links,
    lojas_fisicas: lojas,
    publicado: $("presPublicado").checked,
  };
  const { error } = presenteEditando
    ? await supabase.from("presentes").update(campos).eq("id", presenteEditando)
    : await supabase.from("presentes").insert(campos);
  if (error) { msg.textContent = "Não foi possível salvar: " + error.message; return; }

  limpaFormPresente();
  msg.className = "sucesso";
  msg.textContent = "Presente salvo!";
  carregaPresentes();
});

// ---------- Confirmações (RSVP) ----------
let rsvpsCache = [];
let rsvpBusca = "";
const linhaRsvp = (r) =>
  el("li", {},
    el("div", {},
      el("strong", { textContent: r.nome }), " ", el("span", { className: `badge ${r.vai ? "sit-vai" : "sit-nao"}`, textContent: r.vai ? "Vai" : "Não vai" }),
      r.acompanhantes.length ? el("p", { textContent: `Acompanhantes: ${r.acompanhantes.join(", ")}` }) : null,
      r.restricao ? el("p", { textContent: `Restrição: ${r.restricao}` }) : null,
      el("small", { textContent: `Respondeu em ${new Date(r.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` })
    ),
    botao("Excluir", async () => {
      if (!confirm(`Excluir a resposta de ${r.nome}?`)) return;
      await supabase.from("rsvps").delete().eq("id", r.id);
      carregaRsvp();
    }, "sec")
  );

function desenhaRsvp() {
  const data = rsvpsCache;
  const confirmados = data.filter((r) => r.vai);
  const pessoas = confirmados.reduce((n, r) => n + 1 + r.acompanhantes.length, 0);
  $("resumoRsvp").replaceChildren(
    el("div", {}, el("strong", { textContent: String(pessoas) }), "pessoas confirmadas"),
    el("div", {}, el("strong", { textContent: String(confirmados.length) }), "respostas “vou”"),
    el("div", {}, el("strong", { textContent: String(data.length - confirmados.length) }), "não vão")
  );
  const q = rsvpBusca.toLowerCase();
  const passa = (r) => !q || [r.nome, ...r.acompanhantes].some((n) => n.toLowerCase().includes(q));
  const vao = ordena(confirmados.filter(passa), (r) => r.nome);
  const nao = ordena(data.filter((r) => !r.vai && passa(r)), (r) => r.nome);
  const vazio = (t) => [el("li", {}, el("div", { textContent: t }))];
  $("listaRsvp").replaceChildren(...(vao.length ? vao.map(linhaRsvp) : vazio(q ? "Ninguém com esse nome." : "Ainda ninguém confirmou.")));
  $("listaRsvpNao").replaceChildren(...(nao.length ? nao.map(linhaRsvp) : vazio("Ninguém por aqui.")));
  $("rsvpTituloVao").textContent = `Confirmaram presença (${vao.length})`;
  $("rsvpTituloNaoVao").textContent = `Não vão (${nao.length})`;
}

async function carregaRsvp() {
  const { data, error } = await supabase.from("rsvps").select("*").order("created_at", { ascending: false });
  if (error) return;
  rsvpsCache = data;
  desenhaRsvp();
  atualizaRsvpsConvidados(data);
  $("rsvpAtualizado").textContent = `Atualizado às ${new Date().toLocaleTimeString("pt-BR", { timeStyle: "short" })}. A lista se atualiza sozinha a cada 30 segundos.`;
}
$("rsvpBusca").addEventListener("input", (e) => { rsvpBusca = e.target.value.trim(); desenhaRsvp(); });
$("rsvpAtualizar").addEventListener("click", carregaRsvp);
// Novas confirmações aparecem sozinhas enquanto a aba está aberta
setInterval(() => { if ((!$("aba-rsvp").hidden || !$("aba-convidados").hidden) && !document.hidden) carregaRsvp(); }, 30000);

// Texto vindo de convidados pode começar com = + - @ (fórmula no Excel): neutraliza
const celulaCsv = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
};

$("btnCsv").addEventListener("click", () => {
  const linhas = [["Nome", "Vai?", "Acompanhantes", "Total de pessoas", "Restrição alimentar", "Data"]];
  for (const r of ordena(rsvpsCache, (x) => x.nome)) {
    linhas.push([
      r.nome, r.vai ? "Sim" : "Não", r.acompanhantes.join(" | "),
      r.vai ? 1 + r.acompanhantes.length : 0, r.restricao, dataBR(r.created_at),
    ]);
  }
  // ; como separador e BOM pra abrir certinho no Excel em português
  const csv = "﻿" + linhas.map((l) => l.map(celulaCsv).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = el("a", { href: url, download: "confirmacoes.csv" });
  a.click();
  URL.revokeObjectURL(url);
});

// ---------- Recados ----------
async function carregaRecados() {
  const { data, error } = await supabase.from("recados").select("*").order("created_at", { ascending: false });
  if (error) return;
  const render = (aprovado) =>
    data.filter((r) => r.aprovado === aprovado).map((r) =>
      el("li", {},
        el("div", {}, el("p", { textContent: r.mensagem }), el("small", { textContent: `— ${r.nome} · ${dataBR(r.created_at)}` })),
        el("div", { className: "acoes" },
          botao(aprovado ? "Ocultar" : "Aprovar", async () => {
            await supabase.from("recados").update({ aprovado: !aprovado }).eq("id", r.id);
            carregaRecados();
          }, aprovado ? "sec" : "ok"),
          botao("Excluir", async () => {
            if (!confirm("Excluir este recado?")) return;
            await supabase.from("recados").delete().eq("id", r.id);
            carregaRecados();
          }, "sec")
        )
      )
    );
  $("listaRecadosPendentes").replaceChildren(...render(false));
  $("listaRecadosAprovados").replaceChildren(...render(true));
}

// ---------- Achados e perdidos ----------
async function carregaAchados() {
  const { data, error } = await supabase.from("achados").select("*").order("created_at", { ascending: false });
  if (error) return;
  const render = (entregue) =>
    ordena(data.filter((i) => i.entregue === entregue), (i) => i.titulo).map((i) =>
      el("li", {},
        i.imagem_url ? el("img", { src: i.imagem_url, alt: "" }) : null,
        el("div", {}, el("strong", { textContent: i.titulo }), el("p", { textContent: i.descricao || "" })),
        el("div", { className: "acoes" },
          botao(entregue ? "Voltar pro site" : "Marcar entregue", async () => {
            await supabase.from("achados").update({ entregue: !entregue }).eq("id", i.id);
            carregaAchados();
          }, entregue ? "sec" : "ok"),
          botao("Excluir", async () => {
            if (!confirm("Excluir este item?")) return;
            await supabase.from("achados").delete().eq("id", i.id);
            carregaAchados();
          }, "sec")
        )
      )
    );
  $("listaAchadosAbertos").replaceChildren(...render(false));
  $("listaAchadosEntregues").replaceChildren(...render(true));
}

$("formAchado").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const { error } = await supabase.from("achados").insert({
    titulo: $("achTitulo").value.trim(),
    imagem_url: $("achImagem").value.trim() || null,
    descricao: $("achDescricao").value.trim() || null,
  });
  if (!error) { ev.target.reset(); carregaAchados(); }
});
