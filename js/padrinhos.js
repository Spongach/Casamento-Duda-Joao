import { supabase } from "./supabase.js";
import { $, el } from "./site.js";
import { iniciaAcesso, iniciaTrocaSenha } from "./auth.js";
import { abreImagem, reduz } from "./reduz-foto.js";
import { limpaRede } from "./redes.js";

const BUCKET = "padrinhos";
const FOTO = { lado: 800, qualidade: 0.82 };
const urlFoto = (caminho) => supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;

let eu = null;          // perfil (tabela perfis)
let fotoAtual = null;   // caminho da foto já salva
let fotoNova = null;    // Blob reduzido, ainda não enviado
let removerFoto = false;

iniciaTrocaSenha();

iniciaAcesso({
  papel: "padrinho",
  aoEntrar: async (perfil) => {
    eu = perfil;
    $("saudacao").textContent = `Olá, ${perfil.nome}!`;
    await Promise.all([carregaOrientacoes(), carregaPerfil()]);
  },
});

async function carregaOrientacoes() {
  const { data, error } = await supabase
    .from("orientacoes")
    .select("id, titulo, texto, fotos")
    .eq("publicado", true)
    .order("ordem")
    .order("created_at");

  if (error) {
    $("orientacoesStatus").textContent = "Não foi possível carregar as orientações agora. Tente recarregar a página.";
    return;
  }
  $("orientacoesStatus").textContent = data.length ? "" : "Em breve os noivos vão colocar as orientações aqui.";
  // Fotos ficam num bucket privado: o link é temporário (1 hora) e só funciona logado
  const caminhos = data.flatMap((o) => o.fotos ?? []);
  const links = new Map();
  if (caminhos.length) {
    const { data: assinados } = await supabase.storage.from("orientacoes").createSignedUrls(caminhos, 3600);
    for (const a of assinados ?? []) if (a.signedUrl) links.set(a.path, a.signedUrl);
  }
  $("listaOrientacoes").replaceChildren(
    ...data.map((o) => {
      const fotos = (o.fotos ?? []).filter((c) => links.has(c));
      return el("li", {},
        el("h4", { textContent: o.titulo }),
        o.texto ? el("p", { textContent: o.texto }) : null,
        fotos.length
          ? el("div", { className: "ori-galeria" },
              ...fotos.map((c) => el("a", { href: links.get(c), target: "_blank", rel: "noopener", title: "Abrir a foto inteira" },
                el("img", { src: links.get(c), alt: `Foto: ${o.titulo}`, loading: "lazy" }))))
          : null
      );
    })
  );
}

// ---------- Meu perfil no site ----------
function mostraFoto(src) {
  const img = $("perfilFotoPrevia");
  img.hidden = !src;
  if (src) img.src = src;
  $("perfilFotoRotulo").textContent = src ? "Trocar foto" : "Escolher foto";
  $("perfilFotoRemover").hidden = !src;
}

async function carregaPerfil() {
  const { data, error } = await supabase.from("padrinhos_site").select("*").eq("id", eu.id).maybeSingle();
  if (error) {
    $("perfilMsg").className = "erro";
    $("perfilMsg").textContent = "Não foi possível carregar o seu perfil agora. Tente recarregar a página.";
    return;
  }
  const p = data ?? {};
  $("perfilNome").value = p.nome ?? eu.nome;
  $("perfilRelacao").value = p.relacao ?? "";
  $("perfilTexto").value = p.texto ?? "";
  $("perfilInstagram").value = p.instagram ?? "";
  $("perfilTiktok").value = p.tiktok ?? "";
  $("perfilFacebook").value = p.facebook ?? "";
  $("perfilOutro").value = p.outro_link ?? "";
  $("perfilVisivel").checked = p.visivel ?? true;
  fotoAtual = p.foto ?? null;
  fotoNova = null;
  removerFoto = false;
  mostraFoto(fotoAtual ? urlFoto(fotoAtual) : "");
  if (p.oculto_pelo_casal) {
    $("perfilMsg").className = "";
    $("perfilMsg").textContent = "Os noivos deixaram o seu perfil escondido do site por enquanto. Você pode continuar editando.";
  }
}

$("perfilFoto").addEventListener("change", async (ev) => {
  const arquivo = ev.target.files[0];
  if (!arquivo) return;
  const msg = $("perfilMsg");
  try {
    const imagem = await abreImagem(arquivo);
    fotoNova = await reduz(imagem, FOTO);
    imagem.close?.();
    removerFoto = false;
    mostraFoto(URL.createObjectURL(fotoNova));
    msg.className = "";
    msg.textContent = "Foto escolhida. Clique em \"Salvar meu perfil\" pra ela ir pro site.";
  } catch {
    msg.className = "erro";
    msg.textContent = "Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.";
  }
  ev.target.value = "";
});

$("perfilFotoRemover").addEventListener("click", () => {
  fotoNova = null;
  removerFoto = true;
  mostraFoto("");
});

$("formPerfil").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const msg = $("perfilMsg");
  msg.className = "erro";
  msg.textContent = "";

  const redes = {};
  for (const [campo, id, rotulo] of [
    ["instagram", "perfilInstagram", "Instagram"],
    ["tiktok", "perfilTiktok", "TikTok"],
    ["facebook", "perfilFacebook", "Facebook"],
  ]) {
    const r = limpaRede(campo, $(id).value);
    if (r === false) { msg.textContent = `O ${rotulo} não parece certo. Cole o link do perfil ou escreva só o @.`; return; }
    redes[campo] = r;
  }
  let outro = $("perfilOutro").value.trim().replace(/^http:\/\//i, "https://");
  if (outro && !/^https:\/\//i.test(outro)) outro = `https://${outro}`;

  const salvar = $("perfilSalvar");
  salvar.disabled = true;
  try {
    let foto = removerFoto ? null : fotoAtual;
    const antiga = fotoAtual;
    if (fotoNova) {
      const caminho = `${eu.id}/${crypto.randomUUID()}.jpg`;
      msg.className = "";
      msg.textContent = "Enviando a foto...";
      const { error } = await supabase.storage.from(BUCKET).upload(caminho, fotoNova, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (error) throw new Error("Não consegui enviar a foto: " + error.message);
      foto = caminho;
    }

    const { error } = await supabase.from("padrinhos_site").upsert({
      id: eu.id,
      nome: $("perfilNome").value.trim(),
      relacao: $("perfilRelacao").value.trim() || null,
      texto: $("perfilTexto").value.trim() || null,
      foto,
      ...redes,
      outro_link: outro || null,
      visivel: $("perfilVisivel").checked,
    });
    if (error) throw new Error("Não foi possível salvar: " + error.message);

    // foto antiga (trocada ou removida) não fica ocupando espaço
    if (antiga && antiga !== foto) await supabase.storage.from(BUCKET).remove([antiga]);
    fotoAtual = foto;
    fotoNova = null;
    removerFoto = false;
    msg.className = "sucesso";
    msg.textContent = $("perfilVisivel").checked
      ? "Perfil salvo! Ele já aparece na página Time do casamento."
      : "Perfil salvo! Ele está escondido do site (marque \"Mostrar meu perfil no site\" quando quiser).";
  } catch (e) {
    msg.className = "erro";
    msg.textContent = e.message;
  } finally {
    salvar.disabled = false;
  }
});
