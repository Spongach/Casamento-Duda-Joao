import { CONTENT } from "../../content.js";
import { $, el, iniciaPagina, cabecalho } from "../site.js";
import { supabase } from "../supabase.js";

if (iniciaPagina("rsvp")) {
  const R = CONTENT.rsvp;
  cabecalho(R.titulo, R.texto);

  // Depois da data limite: no lugar do formulário, um recado carinhoso dos noivos
  const mostraEncerrado = () => {
    $("texto").hidden = true;
    $("formRsvp").replaceWith(
      el("div", { className: "aviso-carinho", role: "status" },
        el("h2", { textContent: R.msgEncerradoTitulo }),
        el("p", { textContent: R.msgEncerrado }),
        el("p", { textContent: R.msgEncerradoMural }),
        el("p", { className: "assinatura", textContent: CONTENT.noivos }),
        el("div", { className: "botoes" },
          el("a", { className: "botao", href: "mural.html", textContent: "Deixar um recado" }),
          el("a", { className: "botao sec", href: "index.html", textContent: "Voltar ao início" })))
    );
  };

  const encerrado = Date.now() > new Date(R.dataLimiteISO).getTime();
  if (encerrado) {
    mostraEncerrado();
  } else {
    $("texto").textContent = `${R.texto} (até ${R.dataLimiteTexto})`;

    // Acompanhantes
    const sel = $("qtdAcomp");
    for (let i = 0; i <= R.maxAcompanhantes; i++) {
      sel.append(el("option", { value: String(i), textContent: i === 0 ? "Vou sozinho(a)" : `${i} acompanhante${i > 1 ? "s" : ""}` }));
    }
    const desenhaNomes = () => {
      const n = Number(sel.value);
      $("nomesAcomp").replaceChildren(
        ...Array.from({ length: n }, (_, i) =>
          el("input", { className: "nomeAcomp", placeholder: `Nome do acompanhante ${i + 1}`, maxLength: 100, required: true })
        )
      );
    };
    sel.addEventListener("change", desenhaNomes);

    document.querySelectorAll('input[name="vai"]').forEach((r) =>
      r.addEventListener("change", () => { $("blocoAcomp").hidden = r.value !== "sim" || !r.checked; })
    );

    $("formRsvp").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const status = $("rsvpStatus");
      status.textContent = "";
      if ($("rsvpSite").value) return; // isca anti-robô preenchida
      if (!supabase) { status.textContent = "A confirmação ainda não está configurada."; return; }

      const vai = document.querySelector('input[name="vai"]:checked').value === "sim";
      const acompanhantes = vai ? [...document.querySelectorAll(".nomeAcomp")].map((i) => i.value.trim()).filter(Boolean) : [];

      const btn = ev.target.querySelector("button[type=submit]");
      btn.disabled = true;
      const { error } = await supabase.from("rsvps").insert({
        nome: $("rsvpNome").value.trim(),
        vai,
        acompanhantes,
        restricao: $("rsvpRestricao").value.trim() || null,
      });
      btn.disabled = false;

      // O banco também recusa depois da data limite (caso o relógio do celular esteja errado)
      if (error && /encerrad/i.test(error.message || "")) { mostraEncerrado(); return; }
      if (error) { status.textContent = "Não foi possível enviar. Tente de novo em instantes."; return; }
      ev.target.reset();
      $("blocoAcomp").hidden = true;
      $("nomesAcomp").replaceChildren();
      status.textContent = R.msgSucesso;
    });
  }
}
