import { CONTENT } from "../../content.js";
import { $, fase, iniciaPagina, cabecalho } from "../site.js";

iniciaPagina("Página não encontrada");
cabecalho(CONTENT.pagina404.titulo, CONTENT.pagina404.texto);
$("assinatura").textContent = CONTENT.noivos;
if (fase !== "antes") $("link404Rsvp").hidden = true;
