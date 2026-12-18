// ---------- "Link da foto" OU enviar a foto do computador/celular ----------
// Coloca, embaixo de um campo de link de imagem, um botão "Enviar foto do
// computador ou celular" e uma prévia. A foto é reduzida aqui no navegador,
// sobe pro bucket público "site" (pasta indicada) e o link dela é colocado
// no próprio campo. Assim o resto do formulário continua salvando só o link.
import { supabase } from "./supabase.js";
import { el } from "./site.js";
import { abreImagem, reduz } from "./reduz-foto.js";

const BUCKET = "site";
const campos = new Map(); // id do campo -> função que atualiza a prévia

export function ligaUploadFoto(campo, pasta, { lado = 1200, qualidade = 0.85 } = {}) {
  const previa = el("img", { className: "foto-url__previa", alt: "Prévia da foto", hidden: true });
  const arquivo = el("input", { type: "file", accept: "image/*" });
  const rotulo = el("span", { textContent: "Enviar foto do computador ou celular" });
  const limpar = el("button", { type: "button", className: "sec", textContent: "Remover foto", hidden: true });
  const msg = el("small", { className: "foto-url__msg", role: "status" });

  const atualiza = () => {
    const url = campo.value.trim();
    previa.hidden = !/^https?:\/\//i.test(url);
    if (!previa.hidden) previa.src = url;
    limpar.hidden = !url;
  };
  campo.addEventListener("input", atualiza);
  campos.set(campo.id, atualiza);

  limpar.addEventListener("click", () => { campo.value = ""; msg.textContent = ""; atualiza(); });

  arquivo.addEventListener("change", async () => {
    const f = arquivo.files[0];
    arquivo.value = "";
    if (!f) return;
    msg.className = "foto-url__msg";
    msg.textContent = "Enviando a foto...";
    try {
      const imagem = await abreImagem(f);
      const blob = await reduz(imagem, { lado, qualidade });
      imagem.close?.();
      const caminho = `${pasta}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (error) throw new Error(error.message + " (o schema.sql novo já foi rodado no Supabase?)");
      campo.value = supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
      atualiza();
      msg.textContent = "Foto enviada! Agora é só salvar.";
    } catch (e) {
      msg.className = "foto-url__msg erro";
      msg.textContent = "Não consegui enviar a foto: " + (e.message || e);
    }
  });

  campo.placeholder = "Link da foto (ou use o botão abaixo pra enviar do seu aparelho)";
  campo.after(
    el("div", { className: "foto-url" },
      previa,
      el("label", { className: "perfil-foto__escolher" }, rotulo, arquivo),
      limpar,
      msg
    )
  );
  atualiza();
}

// Chame depois de preencher/limpar o campo por código (editar, cancelar, reset)
export function atualizaPreviaFoto(id) {
  campos.get(id)?.();
}
