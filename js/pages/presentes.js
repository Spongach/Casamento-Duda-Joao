import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, ordena, faixaPreco } from "../site.js";
import { supabase } from "../supabase.js";
import { pixOk, codigoPix, svgPix } from "../pix.js";

if (iniciaPagina("presentes")) {
  const P = CONTENT.presentes;
  cabecalho(P.titulo, P.textoIntro);
  $("presentesPresencial").textContent = P.textoPresencial;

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
    mostra("pSubtitulo", p.subtitulo);
    mostra("pPreco", faixaPreco(p.preco, p.preco_max));
    mostra("pMotivo", p.motivo);
    mostra("pCor", p.cor ? `Cor que queremos: ${p.cor}` : "");
    mostra("pDica", p.nao_gostamos ? `Uma dica dos noivos: ${p.nao_gostamos}` : "");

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
        )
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
    if (pixOk(P.pix)) partes.push(...blocoPix(p));
    if (!partes.length) partes.push(el("p", { className: "texto-centro", textContent: P.semOpcoes }));
    $("pCorpo").replaceChildren(...partes);
    caixa.showModal();
  }

  // ---------- Pix no valor do presente ----------
  // Preço fixo: o QR Code já vai com o valor. Faixa de preço: a pessoa digita o valor no app.
  function botaoCopiar(rotulo, texto) {
    const b = el("button", { type: "button", className: "botao sec", textContent: rotulo });
    b.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(texto);
        b.textContent = "Copiado!";
      } catch {
        prompt("Copie aqui:", texto);
      }
      setTimeout(() => (b.textContent = rotulo), 2000);
    });
    return b;
  }

  function blocoPix(p) {
    const X = P.pix;
    const fixo = p.preco != null && p.preco_max == null ? Number(p.preco) : 0;
    const codigo = codigoPix(X, fixo);
    return [
      el("h3", { textContent: "Presentear com Pix" }),
      X.texto ? el("p", { className: "texto-centro pix__texto", textContent: X.texto }) : null,
      el("div", { className: "pix" },
        svgPix(codigo),
        el("p", { className: "pix__valor", textContent: fixo ? `Valor: ${faixaPreco(fixo)}` : faixaPreco(p.preco, p.preco_max) ? `Valor sugerido: ${faixaPreco(p.preco, p.preco_max)}` : "" }),
        el("p", { className: "pix__chave" },
          "Chave Pix: ", el("strong", { textContent: X.chave }),
          el("br"), `${X.nome}${X.banco ? ` · ${X.banco}` : ""}`
        ),
        el("div", { className: "botoes botoes--coluna" },
          botaoCopiar("Copiar código Pix", codigo),
          botaoCopiar("Copiar só a chave", X.chave)
        ),
        el("p", { className: "modal__aviso", textContent: "No app do banco, escolha Pix > Pix copia e cola (ou leia o QR Code)." })
      ),
    ];
  }

  // ---------- Lista de presentes (ordem alfabética) ----------
  const vazio = () => { $("vazio").textContent = P.vazio; $("vazio").hidden = false; };

  if (!supabase) vazio();
  else {
    const { data, error } = await supabase
      .from("presentes")
      .select("nome, subtitulo, descricao, motivo, imagem_url, link_url, preco, preco_max, cor, nao_gostamos, links, lojas_fisicas")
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
            p.subtitulo ? el("p", { className: "presente-card__sub", textContent: p.subtitulo }) : null,
            p.descricao ? el("p", { className: "presente-card__desc", textContent: p.descricao }) : null,
            faixaPreco(p.preco, p.preco_max) ? el("p", { className: "presente-card__preco", textContent: faixaPreco(p.preco, p.preco_max) }) : null,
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
