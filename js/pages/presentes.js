import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, ordena } from "../site.js";
import { supabase } from "../supabase.js";

if (iniciaPagina("presentes")) {
  const P = CONTENT.presentes;
  cabecalho(P.titulo, P.textoIntro);
  $("presentesPresencial").textContent = P.textoPresencial;

  const reais = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const urlOk = (u) => /^https?:\/\//i.test(String(u ?? "")); // só http(s): nunca javascript:
  const lista = (v) => (Array.isArray(v) ? v : []);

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

  // ---------- "Presentear" (janela com as opções de compra) ----------
  const caixa = $("presentear");
  $("pFechar").addEventListener("click", () => caixa.close());
  caixa.addEventListener("click", (ev) => { if (ev.target === caixa) caixa.close(); });

  const mostra = (id, texto) => { $(id).textContent = texto || ""; $(id).hidden = !texto; };

  function presentear(p) {
    $("pTitulo").textContent = p.nome;
    mostra("pPreco", p.preco != null ? reais(p.preco) : "");
    mostra("pMotivo", p.motivo);
    mostra("pCor", p.cor ? `🎨 Cor que queremos: ${p.cor}` : "");
    mostra("pDica", p.nao_gostamos ? `💡 Uma dica dos noivos: ${p.nao_gostamos}` : "");

    const links = lista(p.links).filter((l) => urlOk(l.url));
    if (!links.length && urlOk(p.link_url)) links.push({ loja: "Ver na loja", url: p.link_url }); // presente antigo (1 link só)
    const lojas = lista(p.lojas_fisicas).filter((l) => l.nome);

    const partes = [];
    if (links.length) {
      partes.push(
        el("h3", { textContent: "Onde comprar online" }),
        el("div", { className: "botoes botoes--coluna" },
          ...ordena(links, (l) => l.loja).map((l) =>
            el("a", { className: "botao", href: l.url, target: "_blank", rel: "noopener noreferrer sponsored", textContent: l.loja || "Abrir link" })
          )
        ),
        el("p", { className: "modal__aviso", textContent: P.avisoAfiliados })
      );
    }
    if (lojas.length) {
      partes.push(
        el("h3", { textContent: "Lojas físicas" }),
        el("ul", { className: "lojas" },
          ...ordena(lojas, (l) => l.nome).map((l) => {
            const consulta = encodeURIComponent([l.nome, l.endereco].filter(Boolean).join(" "));
            return el("li", {},
              el("strong", { textContent: l.nome }),
              l.endereco ? el("span", { textContent: l.endereco }) : null,
              el("a", { href: `https://www.google.com/maps/search/?api=1&query=${consulta}`, target: "_blank", rel: "noopener noreferrer", textContent: "Ver no mapa →" })
            );
          })
        )
      );
    }
    if (!partes.length) partes.push(el("p", { className: "texto-centro", textContent: P.semOpcoes }));
    $("pCorpo").replaceChildren(...partes);
    caixa.showModal();
  }

  // ---------- Lista de presentes (ordem alfabética) ----------
  const vazio = () => { $("vazio").textContent = P.vazio; $("vazio").hidden = false; };

  if (!supabase) vazio();
  else {
    const { data, error } = await supabase
      .from("presentes")
      .select("nome, descricao, motivo, imagem_url, link_url, preco, cor, nao_gostamos, links, lojas_fisicas")
      .eq("publicado", true);

    if (error || !data?.length) vazio();
    else {
      const presentes = ordena(data, (p) => p.nome);
      $("gridPresentes").replaceChildren(
        ...presentes.map((p) => {
          const botao = el("button", { type: "button", className: "presente-card__botao", textContent: P.botaoPresentear });
          botao.addEventListener("click", () => presentear(p));
          return el("article", { className: "presente-card" },
            el("div", { className: "presente-card__foto" },
              p.imagem_url ? el("img", { src: p.imagem_url, alt: p.nome, loading: "lazy", onerror() { this.style.visibility = "hidden"; } }) : null
            ),
            el("h3", { textContent: p.nome }),
            p.descricao ? el("p", { className: "presente-card__desc", textContent: p.descricao }) : null,
            p.preco != null ? el("p", { className: "presente-card__preco", textContent: reais(p.preco) }) : null,
            botao
          );
        })
      );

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
  }
}
