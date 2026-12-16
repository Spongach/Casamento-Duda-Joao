// ---------- Galeria de fotos (aba "Galeria" do painel) ----------
// Fluxo: escolhe a seção, seleciona as fotos, o navegador reduz cada uma
// (foto grande + miniatura), sobe pro Storage (bucket "galeria") e grava uma
// linha em galeria_fotos. A página galeria.html lê essas linhas e mostra.
import { supabase } from "./supabase.js";
import { $, el } from "./site.js";

const BUCKET = "galeria";
const GRANDE = { lado: 1600, qualidade: 0.82 }; // abre ampliada (~300 KB)
const MINI = { lado: 600, qualidade: 0.75 };    // grade da página (~60 KB)

const botao = (texto, onClick, classe = "") =>
  el("button", { type: "button", textContent: texto, className: classe, onclick: onClick });
const urlPublica = (caminho) => supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;

let secoes = [];
let fotos = [];
let secaoEditando = null;

// ---------- Reduzir a foto no navegador ----------
async function abreImagem(arquivo) {
  // createImageBitmap já respeita a rotação do celular (EXIF)
  if ("createImageBitmap" in window) {
    try { return await createImageBitmap(arquivo, { imageOrientation: "from-image" }); } catch { /* tenta do outro jeito */ }
  }
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function reduz(imagem, { lado, qualidade }) {
  const w = imagem.width, h = imagem.height;
  const escala = Math.min(1, lado / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * escala);
  canvas.height = Math.round(h * escala);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // PNG com fundo transparente vira branco no JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, erro) =>
    canvas.toBlob((b) => (b ? ok(b) : erro(new Error("não consegui converter"))), "image/jpeg", qualidade)
  );
}

// ---------- Seções ----------
function preencheSelects() {
  const opcoes = () => secoes.map((s) => el("option", { value: s.id, textContent: s.titulo }));
  const escolhida = $("galSecao").value;
  const vendo = $("galVer").value;
  $("galSecao").replaceChildren(...opcoes());
  $("galVer").replaceChildren(...opcoes());
  if (secoes.some((s) => s.id === escolhida)) $("galSecao").value = escolhida;
  if (secoes.some((s) => s.id === vendo)) $("galVer").value = vendo;
  $("galEnviar").disabled = !secoes.length;
  if (!secoes.length) $("galMsg").textContent = "Crie uma seção primeiro (lá embaixo, em \"Seções da galeria\").";
}

function limpaFormSecao() {
  secaoEditando = null;
  $("formSecao").reset();
  $("secSalvar").textContent = "Criar seção";
  $("secCancelar").hidden = true;
}

function desenhaSecoes() {
  if (!secoes.length) {
    $("listaSecoes").replaceChildren(el("li", {}, el("div", { textContent: "Nenhuma seção ainda." })));
    return;
  }
  $("listaSecoes").replaceChildren(
    ...secoes.map((s) => {
      const qtd = fotos.filter((f) => f.secao_id === s.id).length;
      return el("li", {},
        el("div", {},
          el("strong", { textContent: s.titulo }),
          el("p", { textContent: [s.data_texto, `${qtd} foto${qtd === 1 ? "" : "s"}`, `ordem ${s.ordem}`].filter(Boolean).join(" · ") }),
          s.texto ? el("small", { textContent: s.texto }) : null
        ),
        el("div", { className: "acoes" },
          botao("Editar", () => {
            secaoEditando = s.id;
            $("secTitulo").value = s.titulo;
            $("secData").value = s.data_texto || "";
            $("secOrdem").value = s.ordem;
            $("secTexto").value = s.texto || "";
            $("secSalvar").textContent = "Salvar alterações";
            $("secCancelar").hidden = false;
            $("secMsg").textContent = "";
            $("formSecao").scrollIntoView({ behavior: "smooth", block: "center" });
          }, "sec"),
          botao("Excluir", async () => {
            if (qtd) return alert(`A seção "${s.titulo}" ainda tem ${qtd} foto(s). Apague as fotos antes.`);
            if (!confirm(`Excluir a seção "${s.titulo}"?`)) return;
            const { error } = await supabase.from("galeria_secoes").delete().eq("id", s.id);
            if (error) return alert("Não foi possível excluir: " + error.message);
            if (secaoEditando === s.id) limpaFormSecao();
            carregaGaleria();
          }, "sec")
        )
      );
    })
  );
}

// ---------- Fotos ----------
function desenhaFotos() {
  const id = $("galVer").value;
  const daSecao = fotos.filter((f) => f.secao_id === id);
  const visiveis = daSecao.filter((f) => f.publicado).length;
  $("galContagem").textContent = daSecao.length
    ? `${daSecao.length} foto${daSecao.length === 1 ? "" : "s"} (${visiveis} no site, ${daSecao.length - visiveis} oculta${daSecao.length - visiveis === 1 ? "" : "s"})`
    : "";
  if (!daSecao.length) {
    $("listaGaleria").replaceChildren(el("li", { className: "gal-vazio", textContent: "Nenhuma foto nesta seção ainda." }));
    return;
  }

  $("listaGaleria").replaceChildren(
    ...daSecao.map((f, i) => {
      const legenda = el("input", { value: f.legenda || "", placeholder: "Legenda (opcional)", maxLength: 200, "aria-label": "Legenda" });
      legenda.addEventListener("change", async () => {
        const nova = legenda.value.trim() || null;
        const { error } = await supabase.from("galeria_fotos").update({ legenda: nova }).eq("id", f.id);
        if (error) return alert("Não foi possível salvar a legenda: " + error.message);
        f.legenda = nova;
        legenda.classList.add("salvo");
        setTimeout(() => legenda.classList.remove("salvo"), 1200);
      });

      const move = (delta) => async () => {
        const outra = daSecao[i + delta];
        if (!outra) return;
        // troca as duas de lugar e renumera a seção (10, 20, 30...)
        const nova = [...daSecao];
        [nova[i], nova[i + delta]] = [outra, f];
        const r = await Promise.all(
          nova.map((x, n) => (x.ordem === (n + 1) * 10 ? null : supabase.from("galeria_fotos").update({ ordem: (n + 1) * 10 }).eq("id", x.id)))
            .filter(Boolean)
        );
        const erro = r.find((x) => x.error);
        if (erro) return alert("Não foi possível mudar a ordem: " + erro.error.message);
        carregaGaleria();
      };

      const subir = botao("‹", move(-1), "sec");
      subir.setAttribute("aria-label", "Mover para antes");
      subir.title = "Mover para antes";
      subir.disabled = i === 0;
      const descer = botao("›", move(1), "sec");
      descer.setAttribute("aria-label", "Mover para depois");
      descer.title = "Mover para depois";
      descer.disabled = i === daSecao.length - 1;

      return el("li", { className: `gal-item${f.publicado ? "" : " gal-item--oculta"}` },
        el("img", { src: urlPublica(f.miniatura || f.caminho), alt: f.legenda || "", loading: "lazy" }),
        f.publicado ? null : el("span", { className: "badge inativo gal-item__selo", textContent: "Oculta" }),
        legenda,
        el("div", { className: "gal-item__acoes" },
          subir,
          descer,
          botao(f.publicado ? "Ocultar" : "Mostrar", async () => {
            const { error } = await supabase.from("galeria_fotos").update({ publicado: !f.publicado }).eq("id", f.id);
            if (error) return alert("Não foi possível alterar: " + error.message);
            carregaGaleria();
          }, f.publicado ? "sec" : "ok"),
          botao("Excluir", async () => {
            if (!confirm("Excluir esta foto do site? Não dá pra desfazer.")) return;
            const arquivos = [f.caminho, f.miniatura].filter(Boolean);
            const { error: eArq } = await supabase.storage.from(BUCKET).remove(arquivos);
            if (eArq) console.warn("Arquivo não removido do Storage:", eArq);
            const { error } = await supabase.from("galeria_fotos").delete().eq("id", f.id);
            if (error) return alert("Não foi possível excluir: " + error.message);
            carregaGaleria();
          }, "sec")
        )
      );
    })
  );
}

export async function carregaGaleria() {
  const [s, f] = await Promise.all([
    supabase.from("galeria_secoes").select("*").order("ordem").order("created_at"),
    supabase.from("galeria_fotos").select("*").order("ordem").order("created_at"),
  ]);
  if (s.error || f.error) {
    $("galMsg").className = "erro";
    $("galMsg").textContent = "Não consegui carregar a galeria. Já rodou o schema.sql novo no Supabase? (" + (s.error || f.error).message + ")";
    return;
  }
  secoes = s.data;
  fotos = f.data;
  preencheSelects();
  desenhaSecoes();
  desenhaFotos();
}

// ---------- Envio ----------
async function enviaFotos(ev) {
  ev.preventDefault();
  const msg = $("galMsg");
  const arquivos = [...$("galArquivos").files];
  const secaoId = $("galSecao").value;
  if (!arquivos.length || !secaoId) return;

  const barra = $("galProgresso");
  $("galEnviar").disabled = true;
  barra.hidden = false;
  barra.max = arquivos.length;
  barra.value = 0;
  msg.className = "";

  // novas fotos entram no fim da seção
  let ordem = Math.max(0, ...fotos.filter((f) => f.secao_id === secaoId).map((f) => f.ordem + 10));
  const falhas = [];
  let enviadas = 0;

  for (const arquivo of arquivos) {
    msg.textContent = `Enviando ${enviadas + falhas.length + 1} de ${arquivos.length}...`;
    const base = `${secaoId}/${crypto.randomUUID()}`;
    try {
      if (!arquivo.type.startsWith("image/") && !/\.(jpe?g|png|webp|heic|heif)$/i.test(arquivo.name)) throw new Error("não é imagem");
      const imagem = await abreImagem(arquivo);
      const [grande, mini] = [await reduz(imagem, GRANDE), await reduz(imagem, MINI)];
      imagem.close?.();

      const opcoes = { contentType: "image/jpeg", cacheControl: "31536000", upsert: false };
      const up1 = await supabase.storage.from(BUCKET).upload(`${base}.jpg`, grande, opcoes);
      if (up1.error) throw up1.error;
      const up2 = await supabase.storage.from(BUCKET).upload(`${base}-mini.jpg`, mini, opcoes);
      if (up2.error) throw up2.error;

      const { error } = await supabase.from("galeria_fotos").insert({
        secao_id: secaoId, caminho: `${base}.jpg`, miniatura: `${base}-mini.jpg`, ordem,
      });
      if (error) {
        await supabase.storage.from(BUCKET).remove([`${base}.jpg`, `${base}-mini.jpg`]);
        throw error;
      }
      ordem += 10;
      enviadas++;
    } catch (e) {
      console.error(arquivo.name, e);
      falhas.push(`${arquivo.name} (${e.message || e})`);
    }
    barra.value = enviadas + falhas.length;
  }

  barra.hidden = true;
  $("galEnviar").disabled = false;
  $("galArquivos").value = "";
  $("galVer").value = secaoId;
  if (falhas.length) {
    msg.className = "erro";
    msg.textContent = `${enviadas} enviada(s). Não deu certo: ${falhas.join("; ")}. ` +
      "Se for foto HEIC do iPhone no computador, exporte como JPEG antes ou envie pelo próprio celular.";
  } else {
    msg.className = "sucesso";
    msg.textContent = `${enviadas} foto${enviadas === 1 ? "" : "s"} enviada${enviadas === 1 ? "" : "s"}! Já estão na galeria do site.`;
  }
  carregaGaleria();
}

export function iniciaGaleria() {
  $("formGaleria").addEventListener("submit", enviaFotos);
  $("galVer").addEventListener("change", desenhaFotos);
  $("galSecao").addEventListener("change", () => { $("galVer").value = $("galSecao").value; desenhaFotos(); });
  $("secCancelar").addEventListener("click", () => { limpaFormSecao(); $("secMsg").textContent = ""; });

  $("formSecao").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const msg = $("secMsg");
    msg.className = "erro";
    const ordemDigitada = $("secOrdem").value;
    const campos = {
      titulo: $("secTitulo").value.trim(),
      data_texto: $("secData").value.trim() || null,
      texto: $("secTexto").value.trim() || null,
      ordem: ordemDigitada === "" ? Math.max(0, ...secoes.map((s) => s.ordem)) + 1 : Number(ordemDigitada),
    };
    const { error } = secaoEditando
      ? await supabase.from("galeria_secoes").update(campos).eq("id", secaoEditando)
      : await supabase.from("galeria_secoes").insert(campos);
    if (error) { msg.textContent = "Não foi possível salvar: " + error.message; return; }
    limpaFormSecao();
    msg.className = "sucesso";
    msg.textContent = "Seção salva!";
    carregaGaleria();
  });
}
