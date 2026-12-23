import { CONTENT } from "../content.js";
import { supabase } from "./supabase.js";
import { $, el } from "./site.js";
import { iniciaAcesso } from "./auth.js";
import { loginDoUsuario } from "./usuario-padrinho.js";
import { localPadrao } from "./geral-padrinhos-admin.js";

let eu = null; // perfil (tabela perfis)

iniciaAcesso({
  papel: "padrinho",
  paraEmail: loginDoUsuario,
  erroLogin: "Usuário ou senha incorretos.",
  aoEntrar: async (perfil) => {
    eu = perfil;
    $("telaPainel").hidden = true; // só abre depois do e-mail de contato
    // Tudo aqui é só leitura: quem escreve são os noivos, pelo painel (aba Padrinhos > Configuração)
    const { data: area, error } = await supabase.from("padrinhos_area").select("*").eq("id", perfil.id).maybeSingle();
    const nome = area?.nome || perfil.nome;
    $("saudacao").textContent = `Olá, ${nome}!`;
    await pedeContato(nome);
    $("telaPainel").hidden = false;
    await Promise.all([mostraFotos(nome, area), carregaOrientacoes(nome, area?.orientacoes, error), carregaGeral()]);
  },
});

// ---------- Primeiro acesso: e-mail de contato (obrigatório) ----------
// É a única coisa que os padrinhos preenchem. Vai pra tabela padrinhos_contato e
// aparece pros noivos no painel. Só termina quando o e-mail está salvo.
async function pedeContato(nome) {
  const { data, error } = await supabase.from("padrinhos_contato").select("email").eq("id", eu.id).maybeSingle();
  if (data) return;
  $("contatoSaudacao").textContent = `Olá, ${nome}!`;
  if (error) $("contatoErro").textContent = "Não foi possível carregar agora. Tente recarregar a página.";
  $("telaContato").hidden = false;
  $("contatoSaudacao").focus({ preventScroll: true });
  window.scrollTo({ top: 0 });

  await new Promise((pronto) => {
    $("formContato").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const botao = ev.target.querySelector("button[type=submit]");
      const email = $("contatoEmail").value.trim();
      $("contatoErro").textContent = "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        $("contatoErro").textContent = "Confira o e-mail: parece que falta alguma coisa.";
        return;
      }
      botao.disabled = true;
      const { error: e } = await supabase.from("padrinhos_contato").insert({ id: eu.id, email });
      botao.disabled = false;
      // 23505 = já tinha sido salvo (ex: outro celular do casal ao mesmo tempo)
      if (e && e.code !== "23505") {
        $("contatoErro").textContent = "Não foi possível salvar agora. Tente de novo em instantes.";
        return;
      }
      pronto();
    });
  });
  $("telaContato").hidden = true;
  window.scrollTo({ top: 0 });
}

// ---------- Fotos e texto dos noivos pra este casal ----------
// No topo vai a foto do Time do casamento. Se não tiver, vai a primeira da Configuração
// (que então sai do recado, pra não aparecer duas vezes).
async function mostraFotos(nome, area) {
  const { data: site } = await supabase.from("padrinhos_site").select("foto").eq("id", eu.id).maybeSingle();
  let links = [];
  if (area?.fotos?.length) {
    // Bucket privado: o link é temporário (1 hora) e só este casal consegue gerar
    const { data } = await supabase.storage.from("padrinhos-area").createSignedUrls(area.fotos, 3600);
    links = (data ?? []).map((a) => a.signedUrl).filter(Boolean);
  }
  const topo = site?.foto ? supabase.storage.from("padrinhos").getPublicUrl(site.foto).data.publicUrl : links.shift();
  if (topo) {
    $("fotoTopo").src = topo;
    $("fotoTopo").alt = `Foto de ${nome}`;
    $("fotoTopo").hidden = false;
  }
  if (!area?.mensagem && !links.length) return;
  $("recadoFotos").classList.toggle("recado-noivos__fotos--uma", links.length === 1);
  $("recadoFotos").replaceChildren(
    ...links.map((url, n) => el("a", { href: url, target: "_blank", rel: "noopener", title: "Abrir a foto inteira" },
      el("img", { src: url, alt: `Foto ${n + 1} enviada pelos noivos` })))
  );
  $("recadoTexto").textContent = area?.mensagem ?? "";
  $("recadoNoivos").hidden = false;
}

// Primeiro as orientações só deste casal, depois as que valem pra todos
async function carregaOrientacoes(nome, doCasal, erroCasal) {
  const { data, error } = await supabase
    .from("orientacoes")
    .select("id, titulo, texto, fotos")
    .eq("publicado", true)
    .order("ordem")
    .order("created_at");

  const itemCasal = doCasal ? [el("li", {}, el("h4", { textContent: `Para ${nome}` }), el("p", { textContent: doCasal }))] : [];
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

// ---------- Localização e almoço do dia seguinte (iguais pra todos os padrinhos) ----------
async function carregaGeral() {
  const { data } = await supabase.from("padrinhos_geral").select("*");
  const de = new Map((data ?? []).map((r) => [r.chave, r]));
  const local = de.get("local") ?? localPadrao();
  // A foto é a do local da página inicial: se os noivos trocarem o local, ela sai
  desenhaLugar($("geralLocal"), "Localização", local, local.nome === CONTENT.local.nome ? `../${CONTENT.local.foto}` : "");
  desenhaLugar($("geralAlmoco"), "Almoço do dia seguinte", de.get("almoco"));
}

function desenhaLugar(secao, titulo, d, foto = "") {
  if (!d || ![d.quando, d.nome, d.endereco, d.maps_url, d.texto].some(Boolean)) return;
  const busca = encodeURIComponent([d.nome, d.endereco].filter(Boolean).join(", "));
  const maps = d.maps_url || (d.endereco ? `https://www.google.com/maps/search/?api=1&query=${busca}` : "");
  const waze = d.endereco === CONTENT.local.endereco ? CONTENT.local.wazeUrl : d.endereco ? `https://waze.com/ul?q=${busca}&navigate=yes` : "";
  const link = (href, texto, classe) => (href ? el("a", { href, className: classe, textContent: texto, target: "_blank", rel: "noopener" }) : null);
  secao.replaceChildren(
    el("h3", { textContent: titulo }),
    el("div", { className: "geral-padrinhos__cartao" },
      foto ? el("img", { src: foto, alt: `Foto: ${d.nome}`, loading: "lazy" }) : null,
      d.quando ? el("p", { className: "geral-padrinhos__quando", textContent: d.quando }) : null,
      d.nome ? el("h4", { textContent: d.nome }) : null,
      d.endereco ? el("p", { textContent: d.endereco }) : null,
      maps || waze ? el("div", { className: "botoes" }, link(maps, "Abrir no Google Maps", "botao"), link(waze, "Abrir no Waze", "botao sec")) : null,
      d.texto ? el("p", { className: "geral-padrinhos__texto", textContent: d.texto }) : null)
  );
  secao.hidden = false;
}
