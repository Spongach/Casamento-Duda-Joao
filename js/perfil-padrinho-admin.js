// ---------- Perfil de cada padrinho no site (só os noivos configuram) ----------
// Aparece na página "Time do casamento". Tabela padrinhos_site, foto no bucket
// público "padrinhos" (padrinhos/<id do padrinho>/...), reduzida aqui no navegador.
// Os padrinhos não editam nada: na área deles só veem como o perfil ficou.
import { supabase } from "./supabase.js";
import { $ } from "./site.js";
import { abreImagem, reduz } from "./reduz-foto.js";
import { limpaRede } from "./redes.js";

const BUCKET = "padrinhos";
const FOTO = { lado: 800, qualidade: 0.82 };
export const urlFotoPadrinho = (caminho) => supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;

let atual = null;      // { id, nome } do padrinho em edição
let fotoAtual = null;  // caminho da foto já salva
let fotoNova = null;   // Blob reduzido, ainda não enviado
let removerFoto = false;
let depoisDeSalvar = () => {};

function mostraFoto(src) {
  const img = $("ppFotoPrevia");
  img.hidden = !src;
  if (src) img.src = src;
  $("ppFotoRotulo").textContent = src ? "Trocar foto" : "Enviar foto do computador ou celular";
  $("ppFotoRemover").hidden = !src;
}

function fecha() {
  atual = null;
  $("perfilPadrinhoBox").hidden = true;
  $("formPerfilPadrinho").reset();
  $("ppMsg").textContent = "";
}

// perfil = linha de "perfis" (id, nome); site = linha de padrinhos_site (ou null)
export function abrePerfilPadrinho(perfil, site, aviso = "") {
  atual = { id: perfil.id, nome: perfil.nome };
  const s = site ?? {};
  $("ppTitulo").textContent = `Perfil de ${perfil.nome} no site`;
  $("ppNome").value = s.nome ?? perfil.nome;
  $("ppRelacao").value = s.relacao ?? "";
  $("ppTexto").value = s.texto ?? "";
  $("ppInstagram").value = s.instagram ?? "";
  $("ppTiktok").value = s.tiktok ?? "";
  $("ppFacebook").value = s.facebook ?? "";
  $("ppOutro").value = s.outro_link ?? "";
  $("ppVisivel").checked = site ? s.visivel && !s.oculto_pelo_casal : true;
  fotoAtual = s.foto ?? null;
  fotoNova = null;
  removerFoto = false;
  mostraFoto(fotoAtual ? urlFotoPadrinho(fotoAtual) : "");
  $("ppMsg").className = "sucesso";
  $("ppMsg").textContent = aviso;
  $("perfilPadrinhoBox").hidden = false;
  $("perfilPadrinhoBox").scrollIntoView({ behavior: "smooth", block: "start" });
}

export function iniciaPerfilPadrinho(aoSalvar) {
  depoisDeSalvar = aoSalvar;

  $("ppFoto").addEventListener("change", async (ev) => {
    const arquivo = ev.target.files[0];
    ev.target.value = "";
    if (!arquivo) return;
    const msg = $("ppMsg");
    try {
      const imagem = await abreImagem(arquivo);
      fotoNova = await reduz(imagem, FOTO);
      imagem.close?.();
      removerFoto = false;
      mostraFoto(URL.createObjectURL(fotoNova));
      msg.className = "";
      msg.textContent = "Foto escolhida. Clique em \"Salvar perfil\" pra ela ir pro site.";
    } catch {
      msg.className = "erro";
      msg.textContent = "Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.";
    }
  });

  $("ppFotoRemover").addEventListener("click", () => {
    fotoNova = null;
    removerFoto = true;
    mostraFoto("");
  });

  $("ppCancelar").addEventListener("click", fecha);

  $("formPerfilPadrinho").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!atual) return;
    const msg = $("ppMsg");
    msg.className = "erro";
    msg.textContent = "";

    const redes = {};
    for (const [campo, id, rotulo] of [
      ["instagram", "ppInstagram", "Instagram"],
      ["tiktok", "ppTiktok", "TikTok"],
      ["facebook", "ppFacebook", "Facebook"],
    ]) {
      const r = limpaRede(campo, $(id).value);
      if (r === false) { msg.textContent = `O ${rotulo} não parece certo. Cole o link do perfil ou escreva só o @.`; return; }
      redes[campo] = r;
    }
    let outro = $("ppOutro").value.trim().replace(/^http:\/\//i, "https://");
    if (outro && !/^https:\/\//i.test(outro)) outro = `https://${outro}`;

    const salvar = $("ppSalvar");
    salvar.disabled = true;
    let enviada = null;
    try {
      let foto = removerFoto ? null : fotoAtual;
      const antiga = fotoAtual;
      if (fotoNova) {
        enviada = `${atual.id}/${crypto.randomUUID()}.jpg`;
        msg.className = "";
        msg.textContent = "Enviando a foto...";
        const { error } = await supabase.storage.from(BUCKET).upload(enviada, fotoNova, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
        if (error) { enviada = null; throw new Error("Não consegui enviar a foto: " + error.message); }
        foto = enviada;
      }

      const mostrar = $("ppVisivel").checked;
      const { error } = await supabase.from("padrinhos_site").upsert({
        id: atual.id,
        nome: $("ppNome").value.trim(),
        relacao: $("ppRelacao").value.trim() || null,
        texto: $("ppTexto").value.trim() || null,
        foto,
        ...redes,
        outro_link: outro || null,
        visivel: mostrar,
        oculto_pelo_casal: !mostrar,
      });
      if (error) throw new Error("Não foi possível salvar: " + error.message + " (o schema.sql novo já foi rodado no Supabase?)");
      enviada = null;

      // foto antiga (trocada ou removida) não fica ocupando espaço
      if (antiga && antiga !== foto) await supabase.storage.from(BUCKET).remove([antiga]);
      const nome = $("ppNome").value.trim();
      fecha();
      depoisDeSalvar(mostrar
        ? `Perfil de ${nome} salvo! Já aparece na página Time do casamento.`
        : `Perfil de ${nome} salvo, mas escondido do site.`);
    } catch (e) {
      if (enviada) await supabase.storage.from(BUCKET).remove([enviada]);
      msg.className = "erro";
      msg.textContent = e.message;
    } finally {
      salvar.disabled = false;
    }
  });
}
