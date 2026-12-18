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

// Preço do presente: valor fixo ("R$ 50,00") ou faixa ("R$ 10,00 a R$ 30,00")
export const reais = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function faixaPreco(min, max) {
  const temMin = min != null, temMax = max != null;
  if (temMin && temMax && Number(max) > Number(min)) return `${reais(min)} a ${reais(max)}`;
  if (temMin) return reais(min);
  if (temMax) return `até ${reais(max)}`;
  return "";
}

// Link só vale se existir e não for placeholder [COLCHETES]
export const linkOk = (url) => Boolean(url) && !String(url).startsWith("[");

export function linkExterno(url, props = {}, ...filhos) {
  const externo = /^https?:/.test(url);
  return el("a", { href: url, ...(externo ? { target: "_blank", rel: "noopener" } : {}), ...props }, ...filhos);
}

// ---------- Redes sociais (ícones de traço, sem emoji) ----------
const SVG = "http://www.w3.org/2000/svg";
const ICONES_REDE = {
  instagram: [["rect", { x: 3, y: 3, width: 18, height: 18, rx: 5 }], ["circle", { cx: 12, cy: 12, r: 4 }], ["circle", { cx: 17.3, cy: 6.7, r: .6 }]],
  facebook: [["path", { d: "M14.5 8.5h2.5V5h-2.5A3.5 3.5 0 0 0 11 8.5V11H8.5v3.5H11V21h3.5v-6.5H17l.5-3.5h-3V9a.5.5 0 0 1 .5-.5z" }]],
  tiktok: [["path", { d: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.3 5 4.5" }]],
  mapa: [["path", { d: "M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z" }], ["circle", { cx: 12, cy: 10, r: 2.3 }]],
  whatsapp: [["path", { d: "M4.5 19.5l1.2-3.6A7.8 7.8 0 1 1 8.4 18.4z" }], ["path", { d: "M9.3 8.6c-.2 1.6 1.9 4.6 4.3 5.4.6.2 1.2-.1 1.5-.6l.3-.6-1.6-.9-.7.7c-.9-.4-1.8-1.3-2.2-2.2l.7-.7-.9-1.6-.6.3c-.4.2-.7.6-.8 1.2z" }]],
  site: [["circle", { cx: 12, cy: 12, r: 8.5 }], ["path", { d: "M3.5 12h17M12 3.5c2.4 2.4 3.4 5.3 3.4 8.5s-1 6.1-3.4 8.5M12 3.5C9.6 5.9 8.6 8.8 8.6 12s1 6.1 3.4 8.5" }]],
  download: [["path", { d: "M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" }]],
  link: [["path", { d: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" }]],
};
export function iconeRede(tipo) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icone-rede");
  svg.setAttribute("aria-hidden", "true");
  for (const [tag, attrs] of ICONES_REDE[tipo] ?? ICONES_REDE.link) {
    const f = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) f.setAttribute(k, v);
    svg.append(f);
  }
  return svg;
}

// Aceita "@usuario", "usuario" ou o link inteiro. Devolve o link (ou "" se inválido).
export function urlRede(tipo, valor) {
  const v = String(valor ?? "").trim();
  if (!v || v.startsWith("[")) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (tipo === "whatsapp") {
    // número com DDD (com ou sem +55, espaços, traço, parênteses) vira link do wa.me
    let n = v.replace(/\D/g, "");
    if (n.length === 10 || n.length === 11) n = `55${n}`;
    return n.length >= 12 && n.length <= 13 ? `https://wa.me/${n}` : "";
  }
  if (tipo === "site") return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v) ? `https://${v}` : ""; // "www.lugar.com.br" sem https
  if (/[\s/:]/.test(v)) return ""; // não é um @ válido
  const user = v.replace(/^@/, "");
  if (!user) return "";
  if (tipo === "instagram") return `https://www.instagram.com/${encodeURIComponent(user)}/`;
  if (tipo === "tiktok") return `https://www.tiktok.com/@${encodeURIComponent(user)}`;
  if (tipo === "facebook") return `https://www.facebook.com/${encodeURIComponent(user)}`;
  return "";
}

// Botãozinho com ícone + texto (ex: Instagram, Ver no mapa)
export function linkRede(tipo, url, texto) {
  return el("a", { className: "link-rede", href: url, target: "_blank", rel: "noopener noreferrer" }, iconeRede(tipo), el("span", { textContent: texto }));
}

// ---------- Menu ----------
const AMBAS = ["antes", "depois"];
const MENU = [
  { id: "casamento", rotulo: "Casamento", href: "index.html", fases: AMBAS },
  { id: "historia", rotulo: "Sobre o casal", href: "historia.html", fases: AMBAS },
  {
    id: "homenagens", rotulo: "Time do casamento", href: "homenagens.html", fases: AMBAS,
    sub: CONTENT.homenagens.grupos.map((g) => ({ rotulo: g.titulo, href: `homenagens.html#${g.id}` })),
  },
  // Galeria sem submenu: as seções agora vêm do banco (painel > Galeria)
  { id: "galeria", rotulo: "Galeria", href: "galeria.html", fases: AMBAS },
  { id: "jantar", rotulo: "Jantar de noivado", href: "jantar.html", fases: ["antes"] },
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
  // Marca: nomes + monograma MJ desenhado (assets/mj-topo.webp)
  const nomesTopo = CONTENT.noivosTopo || CONTENT.noivos;
  const raiz = new URL("../", import.meta.url).href; // funciona também em /admin e /padrinhos
  const marca = el("a", { className: "marca", href: "index.html", "aria-label": `${nomesTopo}: início` },
    el("span", { className: "marca__nomes", textContent: nomesTopo }),
    el("span", { className: "marca__mono", "aria-hidden": "true" }, el("img", { src: `${raiz}assets/mj-topo.webp`, alt: "" })));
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
  if (rodape) {
    rodape.replaceChildren(
      el("p", { className: "rodape__texto", textContent: CONTENT.rodape }),
      CONTENT.rodapeReferencia ? el("p", { className: "rodape__ref", textContent: CONTENT.rodapeReferencia }) : null
    );
  }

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
