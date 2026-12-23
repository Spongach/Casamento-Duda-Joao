// ---------- Time do casamento (aba do painel) ----------
// Pais e avós: cadastrados aqui (tabela time_casamento, fotos no bucket público "site").
// Padrinhos: vêm sozinhos dos acessos criados na aba Padrinhos. O que aparece deles no site
// é SÓ a tabela padrinhos_site (pública): usuário, e-mail e as fotos da área deles não saem daqui.
import { CONTENT } from "../content.js";
import { supabase } from "./supabase.js";
import { $, el, ordena } from "./site.js";
import { abreImagem, reduz } from "./reduz-foto.js";
import { abreConfigPadrinho } from "./config-padrinho-admin.js";

const BUCKET = "site";
const FOTO = { lado: 800, qualidade: 0.85 };
const urlFoto = (bucket, caminho) => supabase.storage.from(bucket).getPublicUrl(caminho).data.publicUrl;
const GRUPOS = CONTENT.homenagens.grupos.filter((g) => g.id !== "padrinhos");
const DICA_SCHEMA = " (o schema.sql novo já foi rodado no Supabase?)";

let pessoas = [];
let editando = null;   // pessoa que está no formulário (null = nova)
let fotoNova = null;   // Blob reduzido, ainda não enviado
let removerFoto = false;
let recarregaPadrinhos = () => {};

const botao = (texto, onClick, classe = "sec", extra = {}) =>
  el("button", { type: "button", textContent: texto, className: classe, onclick: onClick, ...extra });
const aviso = (texto) => el("li", {}, el("div", { textContent: texto }));
const selo = (ok, texto) => el("span", { className: `badge ${ok ? "ativo" : "inativo"}`, textContent: texto });
const miniatura = (src) =>
  src ? el("img", { src, alt: "" }) : el("span", { className: "time-sem-foto", textContent: "Sem foto" });

// ---------- Formulário (pais e avós) ----------
function mostraFoto(src) {
  $("timeFotoPrevia").hidden = !src;
  if (src) $("timeFotoPrevia").src = src;
  $("timeFotoRotulo").textContent = src ? "Trocar foto" : "Enviar foto do computador ou celular";
  $("timeFotoRemover").hidden = !src;
}

function preencheForm(p) {
  editando = p;
  fotoNova = null;
  removerFoto = false;
  if (p) $("timeGrupo").value = p.grupo; // numa pessoa nova, fica o último grupo escolhido
  $("timeNome").value = p?.nome ?? "";
  $("timeRelacao").value = p?.relacao ?? "";
  $("timeTexto").value = p?.texto ?? "";
  $("timeVisivel").checked = p?.visivel ?? true;
  mostraFoto(p?.foto ? urlFoto(BUCKET, p.foto) : "");
  $("timeFormTitulo").textContent = p ? `Editando: ${p.nome}` : "Adicionar pai, mãe, avô ou avó";
  $("timeSalvar").textContent = p ? "Salvar alterações" : "Adicionar";
  $("timeCancelar").hidden = !p;
}

async function salva(ev) {
  ev.preventDefault();
  const msg = $("timeMsg");
  const alvo = editando;
  const grupo = $("timeGrupo").value;
  const campos = {
    grupo,
    nome: $("timeNome").value.trim(),
    relacao: $("timeRelacao").value.trim() || null,
    texto: $("timeTexto").value.trim() || null,
    visivel: $("timeVisivel").checked,
    foto: removerFoto ? null : alvo?.foto ?? null,
  };
  msg.className = "erro";
  msg.textContent = "";
  if (!campos.nome) { msg.textContent = "Faltou o nome."; return; }
  if (alvo?.grupo !== grupo) {
    campos.ordem = Math.max(0, ...pessoas.filter((p) => p.grupo === grupo).map((p) => p.ordem)) + 10; // entra no fim do grupo
  }

  $("timeSalvar").disabled = $("timeCancelar").disabled = true;
  let enviada = null;
  try {
    if (fotoNova) {
      msg.className = "";
      msg.textContent = "Enviando a foto...";
      const caminho = `time/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(caminho, fotoNova, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (error) throw new Error("Não consegui enviar a foto: " + error.message + DICA_SCHEMA);
      campos.foto = enviada = caminho;
    }
    const { error } = alvo
      ? await supabase.from("time_casamento").update(campos).eq("id", alvo.id)
      : await supabase.from("time_casamento").insert(campos);
    if (error) throw new Error("Não foi possível salvar: " + error.message + DICA_SCHEMA);
    enviada = null;
    // foto trocada ou removida não fica ocupando espaço
    if (alvo?.foto && alvo.foto !== campos.foto) await supabase.storage.from(BUCKET).remove([alvo.foto]);
    preencheForm(null);
    msg.className = "sucesso";
    msg.textContent = campos.visivel ? `${campos.nome}: salvo! Já aparece no site.` : `${campos.nome}: salvo, mas escondido do site.`;
    await carregaTime();
  } catch (e) {
    if (enviada) await supabase.storage.from(BUCKET).remove([enviada]);
    msg.className = "erro";
    msg.textContent = e.message;
  } finally {
    $("timeSalvar").disabled = $("timeCancelar").disabled = false;
  }
}

// ---------- Listas de pais e avós ----------
async function move(p, passo) {
  const grupo = pessoas.filter((x) => x.grupo === p.grupo);
  const de = grupo.indexOf(p);
  grupo.splice(de, 1);
  grupo.splice(de + passo, 0, p);
  const respostas = await Promise.all(
    grupo.map((x, n) => (x.ordem === (n + 1) * 10 ? null : supabase.from("time_casamento").update({ ordem: (n + 1) * 10 }).eq("id", x.id)))
  );
  const falhou = respostas.find((r) => r?.error);
  if (falhou) alert("Não foi possível mudar a ordem: " + falhou.error.message);
  carregaTime();
}

function linhaPessoa(p, n, grupo) {
  return el("li", {},
    miniatura(p.foto && urlFoto(BUCKET, p.foto)),
    el("div", {},
      el("strong", { textContent: p.nome }), " ", selo(p.visivel, p.visivel ? "No site" : "Escondido"),
      p.relacao ? el("p", { textContent: p.relacao }) : null,
      p.texto ? el("small", { textContent: p.texto }) : null
    ),
    el("div", { className: "acoes" },
      botao("↑", () => move(p, -1), "sec", { disabled: n === 0, "aria-label": `Subir ${p.nome}` }),
      botao("↓", () => move(p, 1), "sec", { disabled: n === grupo.length - 1, "aria-label": `Descer ${p.nome}` }),
      botao("Editar", () => {
        preencheForm(p);
        $("timeMsg").textContent = "";
        $("formTime").scrollIntoView({ behavior: "smooth", block: "start" });
      }),
      botao("Excluir", async () => {
        if (!confirm(`Excluir ${p.nome} da página Time do casamento?`)) return;
        const { error } = await supabase.from("time_casamento").delete().eq("id", p.id);
        if (error) return alert("Não foi possível excluir: " + error.message);
        if (p.foto) await supabase.storage.from(BUCKET).remove([p.foto]);
        if (editando?.id === p.id) preencheForm(null);
        carregaTime();
      })
    )
  );
}

export async function carregaTime() {
  const { data, error } = await supabase.from("time_casamento").select("*").order("ordem").order("created_at");
  if (error) {
    $("timeListas").replaceChildren(el("p", { className: "erro", textContent: "Não consegui carregar os pais e avós: " + error.message + DICA_SCHEMA }));
    return;
  }
  pessoas = data;
  $("timeListas").replaceChildren(
    ...GRUPOS.flatMap((g) => {
      const grupo = pessoas.filter((p) => p.grupo === g.id);
      return [
        el("h3", { textContent: g.titulo }),
        el("ul", { className: "lista" }, ...(grupo.length ? grupo.map(linhaPessoa) : [aviso("Ninguém ainda. Este grupo só aparece no site quando tiver alguém.")])),
      ];
    })
  );
}

// ---------- Padrinhos (casais = a mesma lista da aba Padrinhos) ----------
function linhaPadrinho(casal) {
  const { perfil, site } = casal;
  const mostrando = Boolean(site?.visivel && !site.oculto_pelo_casal);
  const situacao = !perfil.ativo ? "Acesso desativado" : mostrando ? "No site" : "Escondido";
  return el("li", {},
    miniatura(site?.foto && urlFoto("padrinhos", site.foto)),
    el("div", {},
      el("strong", { textContent: site?.nome || casal.nome }), " ", selo(perfil.ativo && mostrando, situacao),
      site?.relacao ? el("p", { textContent: site.relacao }) : null,
      site?.texto ? el("small", { textContent: site.texto }) : null
    ),
    el("div", { className: "acoes" },
      botao("Foto e texto", () => abreConfigPadrinho(casal, { peloTime: true })),
      botao(mostrando ? "Esconder" : "Mostrar no site", async () => {
        const { error } = await supabase.from("padrinhos_site").upsert({
          id: perfil.id, nome: site?.nome || casal.nome, visivel: !mostrando, oculto_pelo_casal: mostrando,
        });
        if (error) return alert("Não foi possível alterar: " + error.message);
        recarregaPadrinhos();
      }, mostrando ? "sec" : "ok")
    )
  );
}

export function desenhaPadrinhosTime(casais) {
  $("timePadrinhos").replaceChildren(
    ...(casais.length
      ? ordena(casais, (c) => c.site?.nome || c.nome).map(linhaPadrinho)
      : [aviso("Nenhum acesso criado ainda. Criem na aba Padrinhos e eles aparecem aqui sozinhos.")])
  );
}

export function iniciaTime(doPainel) {
  recarregaPadrinhos = doPainel.recarregaPadrinhos;
  $("timeGrupo").replaceChildren(...GRUPOS.map((g) => el("option", { value: g.id, textContent: g.titulo })));
  preencheForm(null);
  $("formTime").addEventListener("submit", salva);
  $("timeCancelar").addEventListener("click", () => { preencheForm(null); $("timeMsg").textContent = ""; });
  $("timeFotoRemover").addEventListener("click", () => { fotoNova = null; removerFoto = true; mostraFoto(""); });
  $("timeFoto").addEventListener("change", async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    const alvo = editando;
    const msg = $("timeMsg");
    try {
      const imagem = await abreImagem(arquivo);
      const blob = await reduz(imagem, FOTO);
      imagem.close?.();
      if (editando !== alvo) return; // trocou de pessoa enquanto a foto era preparada
      fotoNova = blob;
      removerFoto = false;
      mostraFoto(URL.createObjectURL(blob));
      msg.className = "";
      msg.textContent = `Foto escolhida. Clique em "${$("timeSalvar").textContent}" pra ela ir pro site.`;
    } catch {
      msg.className = "erro";
      msg.textContent = "Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.";
    }
  });
}
