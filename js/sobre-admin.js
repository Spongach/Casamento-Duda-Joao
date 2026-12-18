// ---------- Sobre o casal (aba do painel) ----------
// Textos e fotos de cada um + link da playlist do Spotify. Tabela sobre_casal,
// fotos no bucket público "site" (reduzidas aqui no navegador).
import { supabase } from "./supabase.js";
import { $ } from "./site.js";
import { abreImagem, reduz } from "./reduz-foto.js";

const BUCKET = "site";
const urlFoto = (c) => supabase.storage.from(BUCKET).getPublicUrl(c).data.publicUrl;
const PESSOAS = [
  { chave: "noivo", id: "sobreNoivo" },
  { chave: "noiva", id: "sobreNoiva" },
];
const estado = { noivo: { foto: null, nova: null }, noiva: { foto: null, nova: null } };

function previa(id, src) {
  const img = $(`${id}Previa`);
  img.hidden = !src;
  if (src) img.src = src;
}

export async function carregaSobre() {
  const { data, error } = await supabase.from("sobre_casal").select("*");
  if (error) return;
  const de = new Map(data.map((r) => [r.chave, r]));
  for (const { chave, id } of PESSOAS) {
    const r = de.get(chave) ?? {};
    $(`${id}Nome`).value = r.nome ?? "";
    $(`${id}Texto`).value = r.texto ?? "";
    estado[chave] = { foto: r.foto ?? null, nova: null };
    previa(id, r.foto ? urlFoto(r.foto) : "");
  }
  $("sobrePlaylist").value = de.get("playlist")?.link ?? "";
}

export function iniciaSobre() {
  for (const { chave, id } of PESSOAS) {
    $(`${id}Foto`).addEventListener("change", async (ev) => {
      const arquivo = ev.target.files[0];
      if (!arquivo) return;
      try {
        const imagem = await abreImagem(arquivo);
        estado[chave].nova = await reduz(imagem, { lado: 1000, qualidade: 0.85 });
        imagem.close?.();
        previa(id, URL.createObjectURL(estado[chave].nova));
        $("sobreMsg").className = "";
        $("sobreMsg").textContent = "Foto escolhida. Clique em Salvar pra ela ir pro site.";
      } catch {
        $("sobreMsg").className = "erro";
        $("sobreMsg").textContent = "Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.";
      }
      ev.target.value = "";
    });
  }

  $("formSobre").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const msg = $("sobreMsg");
    msg.className = "erro";
    let link = $("sobrePlaylist").value.trim().replace(/^http:\/\//i, "https://");
    if (link && !/^https:\/\//i.test(link)) { msg.textContent = "O link da playlist precisa começar com https://"; return; }

    const salvar = $("sobreSalvar");
    salvar.disabled = true;
    const antigas = [];
    try {
      const linhas = [];
      for (const { chave, id } of PESSOAS) {
        let foto = estado[chave].foto;
        if (estado[chave].nova) {
          const caminho = `sobre/${chave}-${crypto.randomUUID()}.jpg`;
          const { error } = await supabase.storage.from(BUCKET).upload(caminho, estado[chave].nova, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
          if (error) throw new Error("Não consegui enviar a foto: " + error.message + " (o schema.sql novo já foi rodado?)");
          if (foto) antigas.push(foto);
          foto = caminho;
        }
        linhas.push({ chave, nome: $(`${id}Nome`).value.trim() || null, texto: $(`${id}Texto`).value.trim() || null, foto, updated_at: new Date().toISOString() });
      }
      linhas.push({ chave: "playlist", link: link || null, updated_at: new Date().toISOString() });
      const { error } = await supabase.from("sobre_casal").upsert(linhas);
      if (error) throw new Error("Não foi possível salvar: " + error.message);
      if (antigas.length) await supabase.storage.from(BUCKET).remove(antigas);
      msg.className = "sucesso";
      msg.textContent = "Salvo! Já aparece na página Sobre o casal.";
      carregaSobre();
    } catch (e) {
      msg.textContent = e.message;
    } finally {
      salvar.disabled = false;
    }
  });
}
