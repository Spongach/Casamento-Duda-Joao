import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho, linkOk } from "../site.js";
import { montaListaPresentes } from "../lista-presentes.js";

if (iniciaPagina("jantar")) {
  const J = CONTENT.jantar;
  cabecalho(J.titulo);
  if (J.subtitulo) $("titulo").append(el("span", { className: "titulo-pagina__linha2", textContent: J.subtitulo }));
  if (J.data && !J.data.startsWith("[")) { $("jantarData").textContent = J.data; $("jantarData").hidden = false; }
  $("jantarHorario").textContent = J.horario;
  $("jantarTextoHorario").textContent = J.textoHorario;

  const L = J.local;
  $("jantarFoto").src = L.foto;
  $("jantarLocalNome").textContent = L.nome;
  $("jantarEndereco").textContent = L.endereco;
  for (const [id, url] of [["jantarMaps", L.mapsUrl], ["jantarWaze", L.wazeUrl]]) {
    if (linkOk(url)) $(id).href = url; else $(id).hidden = true;
  }

  $("jantarTrajeTitulo").textContent = J.traje.titulo;
  $("jantarTrajeTipo").textContent = J.traje.tipo;
  $("jantarTrajeTexto").textContent = J.traje.texto;

  $("jantarPresentesTitulo").textContent = J.presentes.titulo;
  $("jantarPresentesTexto").textContent = J.presentes.texto;
  await montaListaPresentes("jantar", J.presentes.vazio);
}
