import { CONTENT } from "../../content.js";
import { $, el, fase, iniciaPagina, linkOk, linkExterno } from "../site.js";
// Ícones ilustrados em assets/icones/ (o nome vem do campo "icone" em content.js)
const ICONES = {
  local: "local.webp", convite: "convite.webp", presente: "presente.webp", traje: "traje.webp",
  camera: "camera.webp", cidade: "cidade.webp", carta: "carta.webp",
  "cha-de-panela": "cha-de-panela.webp", jantar: "jantar.webp", historia: "historia.webp",
};

if (iniciaPagina("casamento")) {
  const botaoLink = (id, url) => {
    const a = $(id);
    if (linkOk(url)) { a.href = url; a.target = "_blank"; a.rel = "noopener"; a.hidden = false; }
  };

  // Capa
  $("frase").textContent = CONTENT.frase;
  if (CONTENT.fraseReferencia) {
    $("fraseReferencia").textContent = CONTENT.fraseReferencia;
    $("fraseReferencia").hidden = false;
  }
  $("noivos").textContent = CONTENT.noivos;
  $("data").textContent = CONTENT.dataTexto;

  // Adicionar à agenda: Google Agenda por link; iPhone/Outlook pelo arquivo .ics
  const A = CONTENT.agenda;
  if (A && fase === "antes") {
    const utc = (iso) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const L0 = CONTENT.local;
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: A.titulo,
      details: A.descricao,
      location: `${L0.nome}, ${L0.endereco}`,
      ctz: "America/Sao_Paulo",
    });
    $("agendaGoogle").href = `https://calendar.google.com/calendar/render?${p}&dates=${utc(CONTENT.dataISO)}/${utc(CONTENT.dataISO)}`; // sem horário de fim: início = fim
    $("agendaIcs").href = A.icsUrl;
    $("agenda").hidden = false;
  }
  // Nomes (antes da linha em branco), um por linha, em destaque com a fonte dos subtítulos.
  // Depois da linha em branco vem o texto corrido do convite.
  const [nomes, ...resto] = CONTENT.textoBoasVindas.split(/\n\s*\n/);
  $("boasVindas").replaceChildren(
    el("span", { className: "boas-vindas__nomes" },
      ...nomes.split("\n").map((linha) => el("span", { className: linha.trim() === "&" ? "boas-vindas__e" : "", textContent: linha.trim() }))
    ),
    resto.length ? el("span", { className: "boas-vindas__texto", textContent: resto.join("\n\n") }) : null
  );

  // Contador (antes) ou agradecimento (depois)
  if (fase === "depois") {
    $("contagem").hidden = true;
    $("agradecimento").hidden = false;
    $("agradecimento").textContent = CONTENT.textoAgradecimento;
    $("boasVindas").parentElement.hidden = true;
  } else {
    const alvo = new Date(CONTENT.dataISO).getTime();
    const atualiza = () => {
      let falta = alvo - Date.now();
      if (falta <= 0) { $("contador").textContent = "É hoje!"; return; }
      const d = Math.floor(falta / 86400000); falta %= 86400000;
      const h = Math.floor(falta / 3600000); falta %= 3600000;
      const m = Math.floor(falta / 60000);
      const s = Math.floor((falta % 60000) / 1000);
      $("contador").replaceChildren(
        ...[["dias", d], ["horas", h], ["min", m], ["seg", s]].map(([rotulo, n]) =>
          el("div", { className: "contador__quadro" }, el("strong", { textContent: String(n).padStart(2, "0") }), el("span", { textContent: rotulo }))
        )
      );
    };
    atualiza();
    setInterval(atualiza, 1000);
  }

  // Local
  const L = CONTENT.local;
  $("localNome").textContent = L.nome;
  $("localEndereco").textContent = L.endereco;
  $("localFoto").src = L.foto;
  if (L.aviso) { $("localAviso").textContent = L.aviso; $("localAviso").hidden = false; }
  botaoLink("btnMaps", L.mapsUrl);
  botaoLink("btnWaze", L.wazeUrl);

  // Caixinhas
  const rsvpEncerrado = Date.now() > new Date(CONTENT.rsvp.dataLimiteISO).getTime();
  $("caixinhas").replaceChildren(
    ...CONTENT.caixinhas
      .filter((c) => c.fases.includes(fase))
      .map((c) => (rsvpEncerrado && c.url === "rsvp.html" ? { ...c, texto: CONTENT.rsvp.caixinhaEncerrado } : c))
      .map((c) => {
        const conteudo = [
          ICONES[c.icone] ? el("div", { className: "icone" }, el("img", { src: `assets/icones/${ICONES[c.icone]}`, alt: "", loading: "lazy" })) : null,
          el("h3", { textContent: c.titulo }),
          el("p", { textContent: c.texto }),
        ];
        return linkOk(c.url)
          ? linkExterno(c.url, { className: "caixinha" }, ...conteudo)
          : el("div", { className: "caixinha" }, ...conteudo);
      })
  );

  // Traje
  const T = CONTENT.traje;
  if (fase === "depois") {
    $("traje").hidden = true;
  } else {
    $("trajeTitulo").textContent = T.titulo;
    if (T.tipo) { $("trajeTipo").textContent = T.tipo; $("trajeTipo").hidden = false; }
    $("trajeTexto").textContent = T.texto;
    if (T.evitar) { $("trajeEvitar").textContent = T.evitar; $("trajeEvitar").hidden = false; }
    botaoLink("trajePinterest", T.pinterestUrl);
  }
}
