import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, ordena, linkRede, urlRede } from "../site.js";
import { supabase } from "../supabase.js";

// Botõezinhos das redes sociais de uma pessoa (vale pro content.js e pro perfil dos padrinhos)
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

// Perfis que os próprios padrinhos preencheram na área deles
async function padrinhosDoBanco() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("padrinhos_site")
    .select("nome, relacao, texto, foto, instagram, tiktok, facebook, outro_link")
    .eq("visivel", true)
    .eq("oculto_pelo_casal", false);
  if (error || !data) return [];
  return data.map((p) => ({
    ...p,
    foto: p.foto ? supabase.storage.from("padrinhos").getPublicUrl(p.foto).data.publicUrl : "",
  }));
}

if (iniciaPagina("homenagens")) {
  const H = CONTENT.homenagens;
  cabecalho(H.titulo, H.intro);
  const doBanco = await padrinhosDoBanco();

  $("grupos").replaceChildren(
    ...H.grupos.map((g) => {
      let pessoas = g.pessoas;
      if (g.id === "padrinhos" && doBanco.length) {
        // Os perfis do banco entram junto com quem já está preenchido no content.js
        // (os exemplos com [COLCHETES] somem assim que o primeiro padrinho se cadastra)
        pessoas = [...doBanco, ...g.pessoas.filter((p) => !String(p.nome).startsWith("["))];
      }
      return el("section", { id: g.id, className: "grupo" },
        el("h2", { textContent: g.titulo }),
        el("div", { className: "pessoas" }, ...ordena(pessoas, (p) => p.nome).map(cartao))
      );
    })
  );
  // Se a pessoa chegou por um link com #padrinhos, rola até lá depois de desenhar
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
