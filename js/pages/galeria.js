import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho } from "../site.js";

if (iniciaPagina("galeria")) {
  const G = CONTENT.galeria;
  cabecalho(G.titulo, G.texto);

  // ---------- Foto ampliada ----------
  const caixa = $("lightbox");
  let fotos = []; // fotos (figures) da seção aberta
  let atual = 0;

  function mostra(i) {
    atual = (i + fotos.length) % fotos.length;
    const { src, legenda } = fotos[atual].dataset;
    $("lbImg").src = src;
    $("lbImg").alt = legenda || "";
    $("lbLegenda").textContent = legenda || "";
    $("lbContador").textContent = `${atual + 1} / ${fotos.length}`;
    const varias = fotos.length > 1;
    $("lbAnt").hidden = !varias;
    $("lbProx").hidden = !varias;
  }

  $("lbFechar").addEventListener("click", () => caixa.close());
  $("lbAnt").addEventListener("click", () => mostra(atual - 1));
  $("lbProx").addEventListener("click", () => mostra(atual + 1));
  caixa.addEventListener("click", (ev) => { if (ev.target === caixa) caixa.close(); }); // clique no fundo escuro
  caixa.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowLeft") mostra(atual - 1);
    if (ev.key === "ArrowRight") mostra(atual + 1);
  });

  // ---------- Seções (uma embaixo da outra) ----------
  function secao(s) {
    const base = s.pasta ? `${s.pasta.replace(/\/$/, "")}/` : "";
    const grade = el("div", { className: "galeria" });
    const vazio = el("p", { className: "texto-centro galeria__vazio", textContent: G.vazio, hidden: true });
    const confereVazio = () => { vazio.hidden = grade.children.length > 0; };

    for (const f of s.fotos) {
      const { arquivo, legenda = "" } = typeof f === "string" ? { arquivo: f } : f;
      const fig = el("figure", { className: "foto" });
      fig.dataset.src = /^(https?:)?\/\//.test(arquivo) ? arquivo : base + arquivo;
      fig.dataset.legenda = legenda;

      const img = el("img", { src: fig.dataset.src, alt: legenda, loading: "lazy" });
      img.addEventListener("error", () => { fig.remove(); confereVazio(); }); // arquivo não encontrado: some
      const botao = el("button", { type: "button", className: "foto__btn", "aria-label": legenda ? `Ampliar: ${legenda}` : "Ampliar foto" }, img);
      botao.addEventListener("click", () => {
        fotos = [...grade.querySelectorAll("figure")];
        mostra(fotos.indexOf(fig));
        caixa.showModal();
      });
      fig.append(botao);
      if (legenda) fig.append(el("figcaption", { textContent: legenda }));
      grade.append(fig);
    }
    confereVazio();

    return el("section", { id: s.id, className: "grupo" },
      el("h2", { textContent: s.titulo }),
      s.data ? el("p", { className: "galeria__data texto-centro", textContent: s.data }) : null,
      s.texto ? el("p", { className: "texto-centro", textContent: s.texto }) : null,
      grade,
      vazio
    );
  }

  $("secoes").replaceChildren(...G.secoes.map(secao));
}
