import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho } from "../site.js";
import { supabase } from "../supabase.js";

if (iniciaPagina("historia")) {
  const H = CONTENT.historia;
  cabecalho(H.titulo, H.texto);
  $("tituloHistoria").textContent = H.tituloHistoria;
  $("timeline").replaceChildren(
    ...H.linhaDoTempo.map((m) =>
      el("li", { className: "marco" },
        el("span", { className: "marco__data", textContent: m.data }),
        el("div", { className: "marco__corpo" },
          m.foto ? el("img", { src: m.foto, alt: m.titulo, loading: "lazy" }) : null,
          el("h3", { textContent: m.titulo }),
          el("p", { textContent: m.texto })
        )
      )
    )
  );

  // Sobre cada um + playlist: vêm do painel (tabela sobre_casal)
  if (supabase) {
    const { data } = await supabase.from("sobre_casal").select("*");
    const de = new Map((data ?? []).map((r) => [r.chave, r]));
    const urlFoto = (c) => supabase.storage.from("site").getPublicUrl(c).data.publicUrl;
    const cartoes = ["noivo", "noiva"].map((k) => de.get(k)).filter((r) => r && (r.nome || r.texto));
    if (cartoes.length) {
      $("sobreCadaUm").replaceChildren(
        ...cartoes.map((r) =>
          el("article", { className: "pessoa" },
            r.foto ? el("img", { src: urlFoto(r.foto), alt: r.nome || "", loading: "lazy" }) : null,
            r.nome ? el("h3", { textContent: r.nome }) : null,
            r.texto ? el("p", { className: "sobre__texto", textContent: r.texto }) : null
          )
        )
      );
      $("sobreCadaUm").hidden = false;
    }
    const link = de.get("playlist")?.link;
    if (link && /^https:\/\//i.test(link)) {
      $("tituloPlaylist").textContent = H.tituloPlaylist;
      $("textoPlaylist").textContent = H.textoPlaylist;
      $("linkPlaylist").href = link;
      $("linkPlaylist").textContent = H.botaoPlaylist;
      $("playlist").hidden = false;
    }
  }
}
