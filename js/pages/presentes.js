import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, ordena } from "../site.js";
import { montaListaPresentes } from "../lista-presentes.js";

if (iniciaPagina("presentes")) {
  const P = CONTENT.presentes;
  cabecalho(P.titulo, P.textoIntro);
  $("presentesPresencial").textContent = P.textoPresencial;

  // ---------- Abas ----------
  const painelLista = $("painelLista");
  const painelEvitar = $("painelEvitar");
  const abas = [
    { id: "lista", rotulo: P.abas.lista, painel: painelLista },
    { id: "evitar", rotulo: P.abas.evitar, painel: painelEvitar },
  ];
  function abre(id) {
    for (const a of abas) {
      a.painel.hidden = a.id !== id;
      a.botao.setAttribute("aria-selected", String(a.id === id));
      a.botao.classList.toggle("ativa", a.id === id);
    }
  }
  $("abasPresentes").replaceChildren(
    ...abas.map((a) => {
      a.botao = el("button", { type: "button", role: "tab", className: "aba-pagina", textContent: a.rotulo });
      a.botao.addEventListener("click", () => abre(a.id));
      return a.botao;
    })
  );
  abre(location.hash === "#evitar" ? "evitar" : "lista");

  // ---------- Aba "o que preferimos evitar" ----------
  $("evitarTitulo").textContent = P.evitar.titulo;
  $("evitarTexto").textContent = P.evitar.texto;
  $("evitarLista").replaceChildren(...ordena(P.evitar.itens, (t) => t).map((t) => el("li", { textContent: t })));
  if (!P.evitar.itens.length) $("evitarLista").hidden = true;

  // ---------- Lista (cartões + "Presentear"): js/lista-presentes.js ----------
  const presentes = await montaListaPresentes("casamento");

  // Dicas por presente, também na aba discreta
  const comDica = presentes.filter((p) => p.nao_gostamos);
  if (comDica.length) {
    $("evitarPorPresente").replaceChildren(
      el("h3", { className: "texto-centro", textContent: "Sobre alguns presentes da lista" }),
      el("ul", { className: "lista-evitar" },
        ...comDica.map((p) => el("li", {}, el("strong", { textContent: `${p.nome}: ` }), p.nao_gostamos))
      )
    );
  }
}
