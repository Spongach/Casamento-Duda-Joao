import { supabase } from "./supabase.js";
import { $, el } from "./site.js";
import { iniciaAcesso } from "./auth.js";

const BUCKET = "padrinhos";
const urlFoto = (caminho) => supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;

let eu = null; // perfil (tabela perfis)

iniciaAcesso({
  papel: "padrinho",
  aoEntrar: async (perfil) => {
    eu = perfil;
    // Tudo aqui é só leitura: quem escreve são os noivos, pelo painel (aba Padrinhos > Configuração)
    const { data: area, error } = await supabase.from("padrinhos_area").select("*").eq("id", perfil.id).maybeSingle();
    $("saudacao").textContent = `Olá, ${area?.nome || perfil.nome}!`;
    await Promise.all([mostraRecado(area), carregaOrientacoes(area?.orientacoes, error), carregaPerfil()]);
  },
});

// ---------- Fotos e texto dos noivos pra este casal ----------
async function mostraRecado(area) {
  if (!area?.mensagem && !area?.fotos?.length) return;
  let links = [];
  if (area.fotos?.length) {
    // Bucket privado: o link é temporário (1 hora) e só este casal consegue gerar
    const { data } = await supabase.storage.from("padrinhos-area").createSignedUrls(area.fotos, 3600);
    links = (data ?? []).map((a) => a.signedUrl).filter(Boolean);
  }
  if (!area.mensagem && !links.length) return;
  $("recadoFotos").classList.toggle("recado-noivos__fotos--uma", links.length === 1);
  $("recadoFotos").replaceChildren(
    ...links.map((url, n) => el("a", { href: url, target: "_blank", rel: "noopener", title: "Abrir a foto inteira" },
      el("img", { src: url, alt: `Foto ${n + 1} enviada pelos noivos` })))
  );
  $("recadoTexto").textContent = area.mensagem ?? "";
  $("recadoNoivos").hidden = false;
}

// Primeiro as orientações só deste casal, depois as que valem pra todos
async function carregaOrientacoes(doCasal, erroCasal) {
  const { data, error } = await supabase
    .from("orientacoes")
    .select("id, titulo, texto, fotos")
    .eq("publicado", true)
    .order("ordem")
    .order("created_at");

  const itemCasal = doCasal ? [el("li", {}, el("h4", { textContent: "Para vocês" }), el("p", { textContent: doCasal }))] : [];
  if (error || erroCasal) {
    $("listaOrientacoes").replaceChildren(...itemCasal);
    $("orientacoesStatus").textContent = "Não foi possível carregar as orientações agora. Tente recarregar a página.";
    return;
  }
  $("orientacoesStatus").textContent = data.length || doCasal ? "" : "Em breve os noivos vão colocar as orientações aqui.";
  // Fotos ficam num bucket privado: o link é temporário (1 hora) e só funciona logado
  const caminhos = data.flatMap((o) => o.fotos ?? []);
  const links = new Map();
  if (caminhos.length) {
    const { data: assinados } = await supabase.storage.from("orientacoes").createSignedUrls(caminhos, 3600);
    for (const a of assinados ?? []) if (a.signedUrl) links.set(a.path, a.signedUrl);
  }
  $("listaOrientacoes").replaceChildren(
    ...itemCasal,
    ...data.map((o) => {
      const fotos = (o.fotos ?? []).filter((c) => links.has(c));
      return el("li", {},
        el("h4", { textContent: o.titulo }),
        o.texto ? el("p", { textContent: o.texto }) : null,
        fotos.length
          ? el("div", { className: "ori-galeria" },
              ...fotos.map((c) => el("a", { href: links.get(c), target: "_blank", rel: "noopener", title: "Abrir a foto inteira" },
                el("img", { src: links.get(c), alt: `Foto: ${o.titulo}`, loading: "lazy" }))))
          : null
      );
    })
  );
}

// ---------- O casal na página Time do casamento (só leitura: quem configura são os noivos) ----------
async function carregaPerfil() {
  const { data: p, error } = await supabase.from("padrinhos_site").select("*").eq("id", eu.id).maybeSingle();
  const caixa = $("meuPerfil");
  if (error) {
    caixa.replaceChildren(el("p", { className: "erro", textContent: "Não foi possível carregar o perfil de vocês agora. Tente recarregar a página." }));
    return;
  }
  if (!p) {
    caixa.replaceChildren(el("p", { className: "dica", textContent: "Os noivos ainda vão montar o perfil de vocês. Logo ele aparece aqui." }));
    return;
  }
  const redes = [p.instagram && `Instagram: ${p.instagram}`, p.tiktok && `TikTok: ${p.tiktok}`, p.facebook && `Facebook: ${p.facebook}`, p.outro_link && p.outro_link].filter(Boolean);
  caixa.replaceChildren(
    ...(p.foto ? [el("img", { src: urlFoto(p.foto), alt: `Foto de ${p.nome}` })] : []),
    el("div", {},
      el("strong", { textContent: p.nome }),
      p.relacao ? el("p", { className: "meu-perfil__relacao", textContent: p.relacao }) : null,
      p.texto ? el("p", { textContent: p.texto }) : null,
      redes.length ? el("p", { className: "dica", textContent: redes.join(" · ") }) : null,
      !p.visivel || p.oculto_pelo_casal ? el("p", { className: "dica", textContent: "Por enquanto o perfil de vocês está escondido do site." }) : null
    )
  );
}
