import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, ordena, linkRede, urlRede } from "../site.js";
import { supabase } from "../supabase.js";

// Botõezinhos das redes sociais de uma pessoa (só os padrinhos têm)
function redesDe(p) {
  const links = [
    ["instagram", urlRede("instagram", p.instagram), "Instagram"],
    ["tiktok", urlRede("tiktok", p.tiktok), "TikTok"],
    ["facebook", urlRede("facebook", p.facebook), "Facebook"],
    ["link", /^https:\/\//i.test(p.outro_link ?? "") ? p.outro_link : "", "Link"],
  ].filter(([, url]) => url);
  return links.length ? el("div", { className: "links-rede" }, ...links.map(([t, url, texto]) => linkRede(t, url, texto))) : null;
}

function cartao(p) {
  return el("article", { className: "pessoa" },
    p.foto ? el("img", { src: p.foto, alt: p.nome, loading: "lazy", onerror() { this.style.visibility = "hidden"; } }) : el("span", { className: "pessoa__sem-foto", "aria-hidden": "true" }),
    el("h3", { textContent: p.nome }),
    p.relacao ? el("small", { textContent: p.relacao }) : null,
    p.texto ? el("p", { textContent: p.texto }) : null,
    redesDe(p)
  );
}

const urlFoto = (bucket, caminho) => (caminho ? supabase.storage.from(bucket).getPublicUrl(caminho).data.publicUrl : "");

// Pais e avós: cadastrados no painel, na ordem que os noivos escolheram
async function familia() {
  const { data } = await supabase
    .from("time_casamento")
    .select("grupo, nome, relacao, texto, foto")
    .eq("visivel", true)
    .order("ordem").order("created_at");
  return (data ?? []).map((p) => ({ ...p, foto: urlFoto("site", p.foto) }));
}

// Padrinhos: todo acesso ativo tem uma linha em padrinhos_site (só o que é público)
async function padrinhos() {
  const { data } = await supabase
    .from("padrinhos_site")
    .select("nome, relacao, texto, foto, instagram, tiktok, facebook, outro_link")
    .eq("visivel", true)
    .eq("oculto_pelo_casal", false);
  return ordena(data ?? [], (p) => p.nome).map((p) => ({ ...p, grupo: "padrinhos", foto: urlFoto("padrinhos", p.foto) }));
}

if (iniciaPagina("homenagens")) {
  const H = CONTENT.homenagens;
  cabecalho(H.titulo, H.intro);
  const pessoas = supabase ? (await Promise.all([familia(), padrinhos()])).flat() : [];

  const grupos = H.grupos
    .map((g) => ({ ...g, pessoas: pessoas.filter((p) => p.grupo === g.id) }))
    .filter((g) => g.pessoas.length);
  $("grupos").replaceChildren(
    ...(grupos.length
      ? grupos.map((g) =>
          el("section", { id: g.id, className: "grupo" },
            el("h2", { textContent: g.titulo }),
            el("div", { className: "pessoas" }, ...g.pessoas.map(cartao))
          ))
      : [el("p", { className: "texto-centro", textContent: "Em breve, as pessoas do nosso time vão aparecer aqui." })])
  );
  // Se a pessoa chegou por um link com #padrinhos, rola até lá depois de desenhar
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
