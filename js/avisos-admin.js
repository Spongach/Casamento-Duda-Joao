// ---------- Avisos por e-mail (aba "Avisos" do painel) ----------
// O casal cadastra aqui quem recebe e-mail a cada RSVP e recado novo.
// Os e-mails ficam na tabela avisos_emails (só o casal lê). Quem envia é a
// Edge Function "avisar-noivos", chamada pelo próprio banco (ver schema.sql).
import { supabase } from "./supabase.js";
import { $, el } from "./site.js";

const botao = (texto, onClick, classe = "") =>
  el("button", { type: "button", textContent: texto, className: classe, onclick: onClick });

function msg(id, texto, tipo = "erro") {
  $(id).textContent = texto;
  $(id).className = tipo;
}

export function iniciaAvisos() {
  $("formAviso").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = $("avNome").value.trim();
    const email = $("avEmail").value.trim().toLowerCase();
    if (!$("avRsvp").checked && !$("avRecados").checked) return msg("avMsg", "Marque pelo menos um tipo de aviso.");
    const { error } = await supabase.from("avisos_emails").insert({
      nome, email, rsvp: $("avRsvp").checked, recados: $("avRecados").checked,
    });
    if (error) {
      console.error(error);
      return msg("avMsg", /duplicate|unique/i.test(error.message) ? "Esse e-mail já está cadastrado." : "Não consegui salvar. Confira o e-mail e tente de novo.");
    }
    e.target.reset();
    msg("avMsg", "E-mail cadastrado.", "sucesso");
    carregaAvisos();
  });

  $("btnTesteAviso").addEventListener("click", async () => {
    const b = $("btnTesteAviso");
    b.disabled = true;
    msg("avTesteMsg", "Enviando...", "");
    const { data, error } = await supabase.functions.invoke("avisar-noivos", { body: { acao: "teste" } });
    b.disabled = false;
    if (error) {
      console.error(error);
      return msg("avTesteMsg", "Não consegui falar com a função avisar-noivos. Ela já foi publicada no Supabase? (veja o README)");
    }
    if (!data?.ok) return msg("avTesteMsg", data?.erro ?? "Algo deu errado.");
    msg("avTesteMsg", `Enviado para ${data.enviados} ${data.enviados === 1 ? "e-mail" : "e-mails"}. Confira a caixa de entrada (e o spam, na primeira vez).`, "sucesso");
  });
}

async function altera(id, campos) {
  const { error } = await supabase.from("avisos_emails").update(campos).eq("id", id);
  if (error) alert("Não consegui salvar a mudança.");
  carregaAvisos();
}

export async function carregaAvisos() {
  const { data, error } = await supabase.from("avisos_emails").select("*").order("created_at");
  if (error) {
    $("listaAvisos").replaceChildren(el("li", { textContent: "Não consegui carregar a lista. Rodou o schema.sql de novo depois da atualização?" }));
    return;
  }
  if (!data.length) {
    $("listaAvisos").replaceChildren(el("li", { className: "vazio", textContent: "Nenhum e-mail cadastrado ainda." }));
    return;
  }
  $("listaAvisos").replaceChildren(
    ...data.map((a) => {
      const tipos = [a.rsvp && "RSVP", a.recados && "Recados"].filter(Boolean).join(" e ") || "nenhum aviso marcado";
      return el("li", {},
        el("div", {},
          el("strong", { textContent: a.nome + " " }),
          el("span", { className: `badge ${a.ativo ? "ativo" : "inativo"}`, textContent: a.ativo ? "Recebendo" : "Pausado" }),
          el("br"),
          el("span", { textContent: a.email }),
          el("br"),
          el("small", { textContent: `Avisos de: ${tipos}` })
        ),
        el("div", { className: "acoes" },
          botao(a.rsvp ? "Sem RSVP" : "Com RSVP", () => altera(a.id, { rsvp: !a.rsvp }), "sec"),
          botao(a.recados ? "Sem recados" : "Com recados", () => altera(a.id, { recados: !a.recados }), "sec"),
          botao(a.ativo ? "Pausar" : "Retomar", () => altera(a.id, { ativo: !a.ativo }), "sec"),
          botao("Excluir", async () => {
            if (!confirm(`Parar de enviar avisos para ${a.email} e excluir da lista?`)) return;
            const { error: e } = await supabase.from("avisos_emails").delete().eq("id", a.id);
            if (e) alert("Não consegui excluir.");
            carregaAvisos();
          })
        )
      );
    })
  );
}
