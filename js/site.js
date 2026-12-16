import { CONTENT } from "../content.js";

export const $ = (id) => document.getElementById(id);
export const fase = CONTENT.fase;

// Cria elemento com segurança (textContent, nunca innerHTML)
export function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("aria-") || k === "role") e.setAttribute(k, v);
    else e[k] = v;
  }
  e.append(...filhos.filter((f) => f !== null && f !== undefined && f !== false));
  return e;
}

// Ordem alfabética em português (ignora maiúsculas e acentos): ordena(lista, (x) => x.nome)
export const ordena = (lista, chave = (x) => x) =>
  [...lista].sort((a, b) => String(chave(a) ?? "").localeCompare(String(chave(b) ?? ""), "pt-BR", { sensitivity: "base", numeric: true }));

// Link só vale se existir e não for placeholder [COLCHETES]
export const linkOk = (url) => Boolean(url) && !String(url).startsWith("[");

export function linkExterno(url, props = {}, ...filhos) {
  const externo = /^https?:/.test(url);
  return el("a", { href: url, ...(externo ? { target: "_blank", rel: "noopener" } : {}), ...props }, ...filhos);
}

// ---------- Menu ----------
const AMBAS = ["antes", "depois"];
const MENU = [
  { id: "casamento", rotulo: "Casamento", href: "index.html", fases: AMBAS },
  { id: "historia", rotulo: "Nossa história", href: "historia.html", fases: AMBAS },
  {
    id: "homenagens", rotulo: "Time do casamento", href: "homenagens.html", fases: AMBAS,
    sub: CONTENT.homenagens.grupos.map((g) => ({ rotulo: g.titulo, href: `homenagens.html#${g.id}` })),
  },
  // Galeria sem submenu: as seções agora vêm do banco (painel > Galeria)
  { id: "galeria", rotulo: "Galeria", href: "galeria.html", fases: AMBAS },
  { id: "guia", rotulo: "Guia da cidade", href: "guia.html", fases: ["antes"] },
  { id: "presentes", rotulo: "Presentes", href: "presentes.html", fases: ["antes"] },
  { id: "mural", rotulo: "Mural de recados", href: "mural.html", fases: AMBAS },
  { id: "fotos", rotulo: "Fotos", href: "fotos.html", fases: ["depois"] },
  { id: "achados", rotulo: "Achados e perdidos", href: "achados.html", fases: ["depois"] },
  // Sem href: o rótulo vira um botão que só abre o submenu. A proteção das áreas é o login (RLS), não o link.
  {
    id: "acesso", rotulo: "Acesso", fases: AMBAS, subDireita: true,
    sub: [
      { rotulo: "Área dos padrinhos", href: "padrinhos/index.html" },
      { rotulo: "Área dos noivos", href: "admin/index.html" },
    ],
  },
  { id: "rsvp", rotulo: "Confirmar presença", href: "rsvp.html", fases: ["antes"], cta: true },
];

function montaNav(paginaId) {
  const header = el("header", { className: "topo" });
  // Marca: nomes + monograma (iniciais tiradas de CONTENT.noivos, ex: "Maria & João" -> "MJ")
  const iniciais = CONTENT.noivos.split("&").map((n) => n.trim()[0] || "").join("");
  const marca = el("a", { className: "marca", href: "index.html", "aria-label": `${CONTENT.noivos}: início` },
    el("span", { className: "marca__nomes", textContent: CONTENT.noivos }),
    el("span", { className: "marca__mono", "aria-hidden": "true", textContent: iniciais }));
  const hamb = el("button", { type: "button", className: "hamb", "aria-label": "Abrir menu", "aria-expanded": "false" },
    el("span"), el("span"), el("span"));
  const cantos = ["se", "sd", "ie", "id"].map((c) => el("span", { className: `topo__canto topo__canto--${c}`, "aria-hidden": "true" }));
  const ul = el("ul", { className: "menu" });

  for (const item of MENU.filter((m) => m.fases.includes(fase))) {
    const li = el("li", { className: item.sub ? "tem-sub" : "" });
    const abreSub = (ev) => { ev.stopPropagation(); li.classList.toggle("aberto"); };
    const sub = item.sub
      ? el("ul", { className: `sub${item.subDireita ? " sub--direita" : ""}` },
          ...item.sub.map((s) => el("li", {}, el("a", { href: s.href, textContent: s.rotulo }))))
      : null;

    if (item.href) {
      const a = el("a", { href: item.href, textContent: item.rotulo, className: item.cta ? "cta" : "" });
      if (item.id === paginaId) a.setAttribute("aria-current", "page");
      li.append(a);
      if (sub) {
        const caret = el("button", { type: "button", className: "caret", textContent: "▾", "aria-label": `Abrir submenu ${item.rotulo}` });
        caret.addEventListener("click", abreSub);
        li.append(caret, sub);
      }
    } else {
      const rotulo = el("button", { type: "button", className: "rotulo-sub", textContent: `${item.rotulo} ▾`, "aria-haspopup": "true" });
      rotulo.addEventListener("click", abreSub);
      li.append(rotulo, sub);
    }
    ul.append(li);
  }

  hamb.addEventListener("click", () => {
    const aberto = header.classList.toggle("aberto");
    hamb.setAttribute("aria-expanded", String(aberto));
    hamb.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
  });
  document.addEventListener("click", () => document.querySelectorAll(".tem-sub.aberto").forEach((x) => x.classList.remove("aberto")));

  header.append(...cantos, marca, hamb, ul);

  // No computador o topo recolhe a linha dos nomes ao rolar (com folga pra não piscar)
  let compacto = false;
  const aoRolar = () => {
    const y = window.scrollY;
    if (!compacto && y > 140) compacto = true;
    else if (compacto && y < 40) compacto = false;
    header.classList.toggle("compacto", compacto);
  };
  window.addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();
  return header;
}

// Chamar no começo de cada página. Retorna false se a página não existe na fase atual.
export function iniciaPagina(paginaId) {
  // Páginas fora do menu (ex.: 404) usam um item próprio, visível nas duas fases
  const item = MENU.find((m) => m.id === paginaId) || { rotulo: paginaId, fases: AMBAS };
  document.title = `${item.rotulo} — ${CONTENT.noivos}`;
  $("nav").replaceChildren(montaNav(paginaId));
  const rodape = $("rodape");
  if (rodape) rodape.textContent = CONTENT.rodape;

  if (!item.fases.includes(fase)) {
    $("conteudo").replaceChildren(
      el("p", { className: "texto-centro", textContent: "Esta página não está disponível no momento." }),
      el("p", { className: "texto-centro" }, el("a", { href: "index.html", textContent: "Voltar ao início" }))
    );
    return false;
  }
  return true;
}

// Cabeçalho padrão das páginas internas
export function cabecalho(titulo, texto) {
  const h = $("titulo");
  if (h) h.textContent = titulo;
  const p = $("texto");
  if (p) p.textContent = texto || "";
}
