// Ícones de traço fino (estilo gravura) usados nas caixinhas da página principal.
// A cor vem do CSS (currentColor). Para trocar o ícone de uma caixinha, mude o
// campo "icone" em content.js para um dos nomes abaixo.
const folha = (x, y, r) =>
  `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0c2-2.6 6-2.6 8 0-2 2.6-6 2.6-8 0Z"/>`;
const ramo = (lado) => lado === "e"
  ? `<path d="M15 52c-5-6-6-14-2-21"/>${folha(13, 46, -120)}${folha(12, 39, -100)}${folha(13, 32, -75)}`
  : `<path d="M49 52c5-6 6-14 2-21"/>${folha(51, 46, -60)}${folha(52, 39, -80)}${folha(51, 32, -105)}`;
const florzinha = (x, y) =>
  `<g transform="translate(${x} ${y})"><circle r="1.4"/><path d="M0-1.6c-1.6-3 1.6-3 0 0M1.6 0c3-1.6 3 1.6 0 0M0 1.6c1.6 3-1.6 3 0 0M-1.6 0c-3 1.6-3-1.6 0 0"/></g>`;

const DESENHOS = {
  local: `
    <path d="M32 6c-9 0-15 6.5-15 15 0 11 15 27 15 27s15-16 15-27c0-8.5-6-15-15-15Z"/>
    <circle cx="32" cy="21" r="8"/>
    <path d="M32 12.5l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2Z"/>
    <path d="M23 55c0-1.8 4-3 9-3s9 1.2 9 3-4 3-9 3-9-1.2-9-3Z"/>
    ${ramo("e")}${ramo("d")}`,
  convite: `
    <path d="M18 30V10h28v20"/>
    <text x="32" y="22" text-anchor="middle" font-size="7" font-family="Georgia, serif" letter-spacing=".5" fill="currentColor" stroke="none">RSVP</text>
    <path d="M10 26h44v28H10Z"/>
    <path d="M10 26l22 16 22-16M10 54l16-13M54 54L38 41"/>
    <circle cx="32" cy="43" r="4.2" fill="currentColor" fill-opacity=".22"/>
    ${folha(4, 40, -110)}${folha(5, 33, -80)}${folha(60, 40, -70)}${folha(59, 33, -100)}`,
  presente: `
    <path d="M15 31h34v23H15Z"/>
    <path d="M12 24h40v7H12Z"/>
    <path d="M32 24v30M28 24v30M36 24v30" stroke-width="1"/>
    <path d="M32 24c-3-7-13-10-14-5-.8 4 7 5 14 5Zm0 0c3-7 13-10 14-5 .8 4-7 5-14 5Z"/>
    <path d="M32 24l-6 7M32 24l6 7"/>
    ${folha(8, 52, -100)}${folha(56, 52, -80)}`,
  traje: `
    <path d="M14 8v4M14 8c0-2 3-2 3 0"/>
    <path d="M11 13h7l-1 9h-5Z"/>
    <path d="M12 22L4 54h23l-6-32"/>
    <path d="M8 40c4 2 10 2 14 0M6 47c5 2 13 2 18 0" stroke-width="1"/>
    <path d="M48 7v4M48 7c0-2 3-2 3 0" transform="translate(-2 0)"/>
    <path d="M38 12h20l4 6-4 36H38l-4-36Z"/>
    <path d="M42 12l6 14 6-14M48 26v28"/>
    <path d="M46 14l2 3 2-3" stroke-width="1"/>
    <circle cx="48" cy="34" r=".9" fill="currentColor"/><circle cx="48" cy="40" r=".9" fill="currentColor"/>`,
  camera: `
    <rect x="9" y="22" width="44" height="28" rx="4"/>
    <path d="M21 22l3-6h14l3 6"/>
    <circle cx="31" cy="36" r="9"/><circle cx="31" cy="36" r="5"/>
    <path d="M9 30h13M40 30h13" stroke-width="1"/>
    <rect x="44" y="25" width="5" height="3" rx="1"/>
    ${florzinha(53, 16)}${florzinha(58, 24)}${folha(46, 16, -150)}${folha(56, 30, 60)}`,
  cidade: `
    <path d="M5 54h54"/>
    <path d="M9 54V30h10v24M9 30l5-7 5 7"/>
    <path d="M23 54V33h18v21"/>
    <path d="M23 33c0-10 18-10 18 0M32 23v-6M30 19h4"/>
    <path d="M29 54v-6c0-4 6-4 6 0v6"/>
    <path d="M45 54V26h10v28M45 26l5-9 5 9"/>
    <path d="M12 35h4M12 41h4M12 47h4M48 32h4M48 38h4M48 44h4M26 39h3M35 39h3" stroke-width="1"/>`,
  carta: `
    <g transform="rotate(-8 26 40)">
      <path d="M6 28h38v24H6Z"/>
      <path d="M6 28l19 14 19-14"/>
      <circle cx="25" cy="42" r="4.2" fill="currentColor" fill-opacity=".22"/>
    </g>
    <path d="M58 6C46 10 38 22 36 40"/>
    <path d="M58 6c-1 10-8 21-19 28M58 6c-9 2-17 11-20 24" stroke-width="1"/>
    <path d="M36 40l-1 4"/>
    <path d="M40 48c4 2 10 1 14-2" stroke-width="1"/>`,
  fotos: `
    <g transform="rotate(-9 24 32)"><rect x="10" y="14" width="28" height="34" rx="1"/><rect x="14" y="18" width="20" height="20"/></g>
    <g transform="rotate(8 40 32)"><rect x="26" y="16" width="28" height="34" rx="1" fill="#fbf6ea"/><rect x="30" y="20" width="20" height="20"/><path d="M30 36l6-6 5 5 3-3 6 6"/></g>`,
  lupa: `
    <circle cx="27" cy="27" r="14"/><circle cx="27" cy="27" r="10" stroke-width="1"/>
    <path d="M37 37l15 15" stroke-width="4"/>
    <path d="M20 22c2-3 5-4 8-4" stroke-width="1"/>`,
};

export function icone(nome) {
  const d = DESENHOS[nome];
  if (!d) return "";
  return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
