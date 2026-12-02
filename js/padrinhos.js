import { supabase } from "./supabase.js";
import { $, el } from "./site.js";
import { iniciaAcesso, iniciaTrocaSenha } from "./auth.js";

iniciaTrocaSenha();

iniciaAcesso({
  papel: "padrinho",
  aoEntrar: async (perfil) => {
    $("saudacao").textContent = `Olá, ${perfil.nome}!`;
    await carregaOrientacoes();
  },
});

async function carregaOrientacoes() {
  const { data, error } = await supabase
    .from("orientacoes")
    .select("id, titulo, texto")
    .eq("publicado", true)
    .order("ordem")
    .order("created_at");

  if (error) {
    $("orientacoesStatus").textContent = "Não foi possível carregar as orientações agora. Tente recarregar a página.";
    return;
  }
  $("orientacoesStatus").textContent = data.length ? "" : "Em breve os noivos vão colocar as orientações aqui. 💛";
  $("listaOrientacoes").replaceChildren(
    ...data.map((o) =>
      el("li", {},
        el("h4", { textContent: o.titulo }),
        o.texto ? el("p", { textContent: o.texto }) : null
      )
    )
  );
}
