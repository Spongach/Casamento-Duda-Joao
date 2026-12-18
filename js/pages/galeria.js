import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, iconeRede } from "../site.js";
import { supabase } from "../supabase.js";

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
  // Tudo vem do Supabase: os noivos enviam as fotos pela aba "Galeria" do painel.
  const urlFoto = (caminho) => supabase.storage.from("galeria").getPublicUrl(caminho).data.publicUrl;
  const ancora = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  function secao(s, lista) {
    const grade = el("div", { className: "galeria" });
    const vazio = el("p", { className: "texto-centro galeria__vazio", textContent: G.vazio, hidden: true });
    const confereVazio = () => { vazio.hidden = grade.children.length > 0; };

    for (const f of lista) {
      const legenda = f.legenda || "";
      const fig = el("figure", { className: "foto" });
      fig.dataset.src = urlFoto(f.caminho);
      fig.dataset.legenda = legenda;

      const img = el("img", { src: urlFoto(f.miniatura || f.caminho), alt: legenda, loading: "lazy" });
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

    return el("section", { id: ancora(s.titulo), className: "grupo" },
      el("h2", { textContent: s.titulo }),
      s.data_texto ? el("p", { className: "galeria__data texto-centro", textContent: s.data_texto }) : null,
      s.texto ? el("p", { className: "texto-centro", textContent: s.texto }) : null,
      grade,
      vazio,
      /^https:\/\//i.test(s.drive_url || "")
        ? el("a", { className: "caixinha caixinha--drive", href: s.drive_url, target: "_blank", rel: "noopener noreferrer" },
            el("div", { className: "icone" }, iconeRede("download")),
            el("h3", { textContent: G.drive.titulo }),
            el("p", { textContent: G.drive.texto }))
        : null
    );
  }

  const semFotos = () => $("secoes").replaceChildren(el("p", { className: "texto-centro galeria__vazio", textContent: G.vazio }));

  if (!supabase) semFotos();
  else {
    const [s, f] = await Promise.all([
      supabase.from("galeria_secoes").select("*").order("ordem").order("created_at"),
      supabase.from("galeria_fotos").select("secao_id, caminho, miniatura, legenda").eq("publicado", true).order("ordem").order("created_at"),
    ]);
    if (s.error || f.error || !s.data.length) semFotos();
    else {
      $("secoes").replaceChildren(...s.data.map((sec) => secao(sec, f.data.filter((x) => x.secao_id === sec.id))));
      // abriu com #ancora (ex: galeria.html#cha-de-panela): rola até a seção depois de montar
      if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    }
  }
}
