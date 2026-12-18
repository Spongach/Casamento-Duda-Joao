// ---------- Pix "copia e cola" + QR Code (padrão BR Code do Banco Central) ----------
// Monta o código que qualquer app de banco entende. Com valor, o app já abre preenchido.
import qrcode from "./vendor/qrcode.mjs";

// Campo EMV: id (2 dígitos) + tamanho (2 dígitos) + conteúdo
const campo = (id, valor) => `${id}${String(valor.length).padStart(2, "0")}${valor}`;

// Nome e cidade vão sem acento e com tamanho limitado (regra do Pix)
const limpa = (t, max) =>
  String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").trim().slice(0, max);

function crc16(texto) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// Celular precisa vir com +55 (ex: +5562999999999). CPF/CNPJ: fica só com os números.
// E-mail e chave aleatória vão como estão.
function normalizaChave(chave) {
  const c = String(chave ?? "").trim();
  if (/^\+?[\d\s().-]+$/.test(c)) return (c.startsWith("+") ? "+" : "") + c.replace(/\D/g, "");
  return c;
}

export function pixOk(pix) {
  return Boolean(pix?.chave) && !String(pix.chave).startsWith("[") && !String(pix.nome ?? "").startsWith("[");
}

export function codigoPix(pix, valor) {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", normalizaChave(pix.chave));
  let s =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    (valor > 0 ? campo("54", Number(valor).toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", limpa(pix.nome, 25) || "NOIVOS") +
    campo("60", limpa(pix.cidade, 15) || "BRASIL") +
    campo("62", campo("05", "***")) +
    "6304";
  return s + crc16(s);
}

// QR Code em SVG (nítido em qualquer tela), na cor do site
export function svgPix(codigo, cor = "#6a0b26") {
  const qr = qrcode(0, "M");
  qr.addData(codigo);
  qr.make();
  const n = qr.getModuleCount();
  const q = 3;
  let d = "";
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (qr.isDark(l, c)) d += `M${c + q} ${l + q}h1v1h-1z`;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${n + 2 * q} ${n + 2 * q}`);
  svg.setAttribute("class", "pix__qr");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "QR Code do Pix");
  const fundo = document.createElementNS(NS, "rect");
  fundo.setAttribute("width", "100%");
  fundo.setAttribute("height", "100%");
  fundo.setAttribute("fill", "#fff");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", d);
  p.setAttribute("fill", cor);
  p.setAttribute("shape-rendering", "crispEdges");
  svg.append(fundo, p);
  return svg;
}
