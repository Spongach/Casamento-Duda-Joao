import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, linkOk, linkRede, urlRede } from "../site.js";

// Link do Google Maps: usa o "url" do item; se não tiver, busca pelo nome do lugar.
const urlMapa = (i) =>
  linkOk(i.url) ? i.url : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(i.busca || i.nome)}`;

if (iniciaPagina("guia")) {
  const G = CONTENT.guia;
  cabecalho(G.titulo, G.intro);
  $("categorias").replaceChildren(
    // Categoria só com exemplos [COLCHETES] fica escondida até ser preenchida
    ...G.categorias.filter((c) => c.itens.some((i) => !String(i.nome).startsWith("["))).map((c) =>
      el("section", { className: "grupo" },
        el("h2", { textContent: c.titulo }),
        el("div", { className: "caixinhas" },
          // Fica na ordem escrita no content.js (dá pra escolher quem aparece primeiro)
          ...c.itens.map((i) => {
            const insta = urlRede("instagram", i.instagram);
            const zap = urlRede("whatsapp", i.whatsapp);
            const site = urlRede("site", i.site);
            const placeholder = String(i.nome).startsWith("[");
            return el("div", { className: "caixinha caixinha--guia" },
              linkOk(i.foto)
                ? el("img", { className: "guia-foto", src: i.foto, alt: i.nome, loading: "lazy", referrerPolicy: "no-referrer", onerror() { this.remove(); } })
                : null,
              el("h3", { textContent: i.nome }),
              i.descricao ? el("p", { textContent: i.descricao }) : null,
              placeholder ? null : el("div", { className: "links-rede" },
                linkRede("mapa", urlMapa(i), "Ver no mapa"),
                insta ? linkRede("instagram", insta, "Instagram") : null,
                zap ? linkRede("whatsapp", zap, "WhatsApp") : null,
                site ? linkRede("site", site, "Site") : null
              )
            );
          })
        )
      )
    )
  );
}
