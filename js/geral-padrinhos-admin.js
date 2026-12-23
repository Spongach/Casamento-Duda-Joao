// ---------- O que é igual pra todos os padrinhos (painel, aba Padrinhos) ----------
// Localização do casamento e almoço do dia seguinte. Tabela padrinhos_geral, uma
// linha pra cada. Enquanto a localização não for salva aqui, vale a da página inicial.
import { CONTENT } from "../content.js";
import { supabase } from "./supabase.js";
import { $ } from "./site.js";

const FORMS = {
  local: { id: "formGeralLocal", salvo: "Localização salva! Já aparece pra todos os padrinhos." },
  almoco: { id: "formGeralAlmoco", salvo: "Almoço salvo! Já aparece pra todos os padrinhos." },
};
const CAMPOS = ["quando", "nome", "endereco", "maps_url", "texto"]; // = atributo name dos campos

export function localPadrao() {
  const L = CONTENT.local;
  return { nome: L.nome, endereco: L.endereco, maps_url: L.mapsUrl, texto: L.aviso };
}

export async function carregaGeralPadrinhos() {
  const { data, error } = await supabase.from("padrinhos_geral").select("*");
  const de = new Map((error ? [] : data).map((r) => [r.chave, r]));
  for (const [chave, { id }] of Object.entries(FORMS)) {
    const valores = de.get(chave) ?? (chave === "local" ? localPadrao() : {});
    for (const campo of CAMPOS) {
      const input = $(id).elements[campo];
      if (input) input.value = valores[campo] ?? "";
    }
  }
}

export function iniciaGeralPadrinhos() {
  for (const [chave, { id, salvo }] of Object.entries(FORMS)) {
    $(id).addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const form = ev.target;
      const msg = form.querySelector("[role=alert]");
      const salvar = form.querySelector("button[type=submit]");
      const linha = { chave };
      for (const campo of CAMPOS) if (form.elements[campo]) linha[campo] = form.elements[campo].value.trim() || null;
      msg.className = "erro";
      msg.textContent = "";
      if (linha.maps_url && !/^https:\/\//i.test(linha.maps_url)) {
        msg.textContent = "O link do Google Maps precisa começar com https://";
        return;
      }
      salvar.disabled = true;
      const { error } = await supabase.from("padrinhos_geral").upsert(linha);
      salvar.disabled = false;
      if (error) {
        msg.textContent = "Não foi possível salvar: " + error.message + " (o schema.sql novo já foi rodado no Supabase?)";
        return;
      }
      msg.className = "sucesso";
      msg.textContent = salvo;
    });
  }
}
