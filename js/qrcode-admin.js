// ---------- QR Code do convite (aba "QR Code" do painel) ----------
// Gerado aqui mesmo no navegador (sem serviço de fora), sempre com o endereço
// atual do site. Por isso fica "salvo" no painel: é só abrir a aba e baixar de novo.
// Três arquivos: cartão bordô completo (PNG), só o QR Code (PNG) e só o QR Code (SVG vetorial).
import qrcode from "./vendor/qrcode.mjs";
import { CONTENT } from "../content.js";
import { $ } from "./site.js";

const MARSALA = "#6a0b26";
const CREME = "#f8f1e3";
const ORN = "../assets/ornamentos/";

// Monta a matriz do QR (nível Q: aguenta ~25% de sujeira ou dobra no papel)
function matriz(url) {
  const qr = qrcode(0, "Q");
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  return { n, escuro: (l, c) => qr.isDark(l, c) };
}

// Os 3 quadrados dos cantos ganham bordas arredondadas (o resto fica quadrado, pra ler fácil)
const CANTOS = (n) => [[0, 0], [0, n - 7], [n - 7, 0]];
const ehCanto = (n, l, c) => CANTOS(n).some(([l0, c0]) => l >= l0 && l < l0 + 7 && c >= c0 && c < c0 + 7);

function retArred(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function desenhaQR(ctx, { n, escuro }, x, y, tam, cor, fundo) {
  const m = tam / n;
  ctx.fillStyle = cor;
  for (let l = 0; l < n; l++) {
    for (let c = 0; c < n; c++) {
      if (escuro(l, c) && !ehCanto(n, l, c)) {
        // arredonda pra pixel inteiro e sobrepõe 1px: sem fresta branca entre módulos
        const x0 = Math.floor(x + c * m), y0 = Math.floor(y + l * m);
        ctx.fillRect(x0, y0, Math.ceil(x + (c + 1) * m) - x0, Math.ceil(y + (l + 1) * m) - y0);
      }
    }
  }
  for (const [l0, c0] of CANTOS(n)) {
    const cx = x + c0 * m, cy = y + l0 * m;
    ctx.fillStyle = cor; retArred(ctx, cx, cy, 7 * m, 7 * m, 1.6 * m);
    ctx.fillStyle = fundo; retArred(ctx, cx + m, cy + m, 5 * m, 5 * m, 1 * m);
    ctx.fillStyle = cor; retArred(ctx, cx + 2 * m, cy + 2 * m, 3 * m, 3 * m, .7 * m);
  }
}

function svgQR({ n, escuro }) {
  const q = 4; // margem branca obrigatória (4 módulos)
  const t = n + 2 * q;
  let d = "";
  for (let l = 0; l < n; l++) {
    for (let c = 0; c < n; c++) {
      if (escuro(l, c) && !ehCanto(n, l, c)) d += `M${c + q} ${l + q}h1v1h-1z`;
    }
  }
  const cantos = CANTOS(n).map(([l0, c0]) => {
    const x = c0 + q, y = l0 + q;
    return `<rect x="${x}" y="${y}" width="7" height="7" rx="1.6" fill="${MARSALA}"/>` +
      `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="1" fill="${CREME}"/>` +
      `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".7" fill="${MARSALA}"/>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="${t * 20}" height="${t * 20}" shape-rendering="crispEdges">` +
    `<rect width="${t}" height="${t}" fill="${CREME}"/><path fill="${MARSALA}" d="${d}"/>${cantos}</svg>\n`;
}

const carrega = (src) => new Promise((ok, falha) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = falha;
  img.src = src;
});

// Moldura creme com arabescos: mesma imagem e mesmo "fatiamento" do site (border-image 150)
function moldura(ctx, img, x, y, w, h, b) {
  const s = 150, W = img.naturalWidth, H = img.naturalHeight;
  const pedacos = [
    [0, 0, s, s, x, y, b, b], [W - s, 0, s, s, x + w - b, y, b, b],
    [0, H - s, s, s, x, y + h - b, b, b], [W - s, H - s, s, s, x + w - b, y + h - b, b, b],
    [s, 0, W - 2 * s, s, x + b, y, w - 2 * b, b], [s, H - s, W - 2 * s, s, x + b, y + h - b, w - 2 * b, b],
    [0, s, s, H - 2 * s, x, y + b, b, h - 2 * b], [W - s, s, s, H - 2 * s, x + w - b, y + b, b, h - 2 * b],
  ];
  for (const p of pedacos) ctx.drawImage(img, ...p);
}

function texto(ctx, t, x, y, fonte, cor, espaco = "0px") {
  ctx.font = fonte;
  ctx.fillStyle = cor;
  ctx.letterSpacing = espaco;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(t, x, y);
  ctx.letterSpacing = "0px";
}

// Cartão completo: fundo bordô, flores nos cantos, cartão creme no meio. 2400 x 3000 px = 20 x 25 cm em 300 dpi
async function desenhaCartao(canvas, m) {
  const W = 2400, H = 3000;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  await Promise.all([
    document.fonts.load('170px "Cinzel Decorative"'),
    document.fonts.load('600 60px "Cinzel"'),
    document.fonts.load('italic 80px "EB Garamond"'),
  ]);
  const [fundo, flor, mold, arabesco, divisor] = await Promise.all(
    ["fundo-bordo.webp", "canto-floral.webp", "moldura-cartilha.webp", "arabesco.svg", "divisor.webp"].map((f) => carrega(ORN + f))
  );

  // Fundo bordô texturizado
  ctx.fillStyle = "#6b1622";
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(fundo, -300, 0, H, H);
  const brilho = ctx.createRadialGradient(W / 2, H * .3, 0, W / 2, H * .3, H * .7);
  brilho.addColorStop(0, "rgba(140,30,45,.45)"); brilho.addColorStop(1, "rgba(140,30,45,0)");
  ctx.fillStyle = brilho; ctx.fillRect(0, 0, W, H);

  // Ramos florais nos 4 cantos (a imagem é do canto superior esquerdo; espelha pros outros)
  const f = 820;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    ctx.save();
    ctx.translate(sx === 1 ? 0 : W, sy === 1 ? 0 : H);
    ctx.scale(sx, sy);
    ctx.drawImage(flor, 0, 0, f, f);
    ctx.restore();
  }

  // Cartão creme com a moldura do site
  const cx = 230, cy = 230, cw = W - 460, ch = H - 460;
  ctx.save();
  ctx.shadowColor = "rgba(20,0,5,.45)"; ctx.shadowBlur = 60; ctx.shadowOffsetY = 18;
  const creme = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, ch * .75);
  creme.addColorStop(0, "#fffaf0"); creme.addColorStop(.6, CREME); creme.addColorStop(1, "#f1e6d0");
  ctx.fillStyle = creme;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.restore();
  moldura(ctx, mold, cx, cy, cw, ch, 190);

  // Textos e QR
  const meio = W / 2;
  const aw = 560, ah = aw * arabesco.naturalHeight / arabesco.naturalWidth;
  ctx.drawImage(arabesco, meio - aw / 2, 430, aw, ah);
  texto(ctx, CONTENT.noivos, meio, 690, '170px "Cinzel Decorative"', MARSALA);
  texto(ctx, CONTENT.dataTexto.replace(/,.*$/, ""), meio, 805, 'italic 80px "EB Garamond"', "#2d1810");

  const tq = 1180, xq = meio - tq / 2, yq = 900, pad = 60;
  ctx.fillStyle = CREME;
  ctx.beginPath(); ctx.roundRect(xq - pad, yq - pad, tq + 2 * pad, tq + 2 * pad, 18); ctx.fill();
  ctx.strokeStyle = "rgba(106,11,38,.35)"; ctx.lineWidth = 4; ctx.stroke();
  desenhaQR(ctx, m, xq, yq, tq, MARSALA, CREME);

  texto(ctx, "APONTE A CÂMERA DO CELULAR", meio, 2290, '600 60px "Cinzel"', MARSALA, "6px");
  texto(ctx, "e visite o nosso site", meio, 2385, 'italic 76px "EB Garamond"', "#2d1810");
  const dw = 760, dh = dw * divisor.naturalHeight / divisor.naturalWidth;
  ctx.drawImage(divisor, meio - dw / 2, 2440, dw, dh);
}

// Só o QR, 2400 x 2400 px com a margem branca de 4 módulos (8 cm em 300 dpi)
function desenhaSimples(canvas, m) {
  const T = 2400, q = 4;
  canvas.width = T; canvas.height = T;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = CREME;
  ctx.fillRect(0, 0, T, T);
  const mod = T / (m.n + 2 * q);
  desenhaQR(ctx, m, mod * q, mod * q, mod * m.n, MARSALA, CREME);
}

function baixa(nome, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const baixaCanvas = (canvas, nome) => canvas.toBlob((b) => baixa(nome, b), "image/png");

export function iniciaQrCode() {
  // Endereço padrão: a raiz do site em que o painel está aberto (o painel fica em /admin/)
  const padrao = new URL("../", location.href).href;
  $("qrUrl").value = padrao;
  $("qrLocal").hidden = !/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname);

  let m = null;
  let pronto = Promise.resolve();
  const gera = () => {
    const url = $("qrUrl").value.trim();
    $("qrErro").textContent = "";
    if (!/^https?:\/\/\S+$/.test(url)) { $("qrErro").textContent = "Coloque um endereço começando com https://"; return; }
    m = matriz(url);
    $("qrDestino").textContent = url;
    pronto = desenhaCartao($("qrCartao"), m).catch(() => { $("qrErro").textContent = "Não consegui montar o cartão. Recarregue a página e tente de novo."; });
    desenhaSimples($("qrSimples"), m);
  };

  $("formQr").addEventListener("submit", (ev) => { ev.preventDefault(); gera(); });
  $("qrRestaurar").addEventListener("click", () => { $("qrUrl").value = padrao; gera(); });
  $("qrBaixarCartao").addEventListener("click", async () => { await pronto; baixaCanvas($("qrCartao"), "qrcode-cartao-maria-e-joao.png"); });
  $("qrBaixarPng").addEventListener("click", () => baixaCanvas($("qrSimples"), "qrcode-maria-e-joao.png"));
  $("qrBaixarSvg").addEventListener("click", () => m && baixa("qrcode-maria-e-joao.svg", new Blob([svgQR(m)], { type: "image/svg+xml" })));

  // Só desenha quando a aba é aberta pela primeira vez (o cartão é grande)
  let feito = false;
  document.querySelector('.abas button[data-aba="qrcode"]').addEventListener("click", () => { if (!feito) { feito = true; gera(); } });
}
