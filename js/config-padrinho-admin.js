// ---------- Configuração de cada casal de padrinhos (painel, aba Padrinhos) ----------
// Fotos, texto e orientações ficam na tabela padrinhos_area e no bucket PRIVADO
// "padrinhos-area" (<id do login>/...): só os noivos e o próprio casal veem.
// Na área deles (/padrinhos/) é tudo só leitura.
import { supabase } from "./supabase.js";
import { $, el } from "./site.js";
import { geraSenha } from "./auth.js";
import { usuarioDoLogin } from "./usuario-padrinho.js";
import { abreImagem, reduz } from "./reduz-foto.js";
import { iniciaPerfilPadrinho, preenchePerfilPadrinho } from "./perfil-padrinho-admin.js";

const BUCKET = "padrinhos-area";
const FOTO = { lado: 1600, qualidade: 0.85 };
const MAX_FOTOS = 10;

let casal = null;       // { perfil, area, site, contato, nome } do cadastro aberto
let fotosSalvas = [];   // [{ caminho, url }]
let fotosNovas = [];    // [{ blob, url }] reduzidas aqui, ainda não enviadas
let mudouArea = false;  // tem algo digitado/escolhido e não salvo?
let mudouSite = false;
let veioDoTime = false; // aberto pela aba Time do casamento? (ao fechar, volta pra lá)
let acoes = {};         // { gerir, mostraCredenciais, recarrega } vindos do admin.js

const botao = (texto, onClick) => el("button", { type: "button", className: "sec", textContent: texto, onclick: onClick });

function desenhaFotos() {
  const item = (foto, tirar) =>
    el("li", {},
      el("img", { src: foto.url, alt: "" }),
      el("button", { type: "button", className: "sec", textContent: "✕", "aria-label": "Tirar esta foto", onclick: () => { tirar(); mudouArea = true; desenhaFotos(); } }));
  $("cfgFotos").replaceChildren(
    ...fotosSalvas.map((f) => item(f, () => { fotosSalvas = fotosSalvas.filter((x) => x !== f); })),
    ...fotosNovas.map((f) => item(f, () => { fotosNovas = fotosNovas.filter((x) => x !== f); }))
  );
}

// E-mail que eles informaram no primeiro acesso (tabela padrinhos_contato)
function desenhaContato() {
  const { contato, perfil } = casal;
  if (!contato) {
    $("cfgContato").replaceChildren(el("span", { textContent: "E-mail de contato: ainda não informado. Eles preenchem no primeiro acesso." }));
    return;
  }
  $("cfgContato").replaceChildren(
    el("span", {}, "E-mail de contato: ", el("a", { href: `mailto:${contato}`, textContent: contato })),
    botao("Pedir de novo", async () => {
      if (!confirm(`Apagar o e-mail ${contato}? No próximo acesso, ${casal.nome} vai precisar informar outro.`)) return;
      const alvo = casal;
      const { error } = await supabase.from("padrinhos_contato").delete().eq("id", perfil.id);
      if (error) return alert("Não foi possível apagar: " + error.message);
      alvo.contato = null;
      if (casal === alvo) desenhaContato();
      acoes.recarrega();
    })
  );
}

function desenhaAcesso() {
  const { perfil } = casal;
  $("cfgAcesso").textContent = `Usuário: ${usuarioDoLogin(perfil.email)}. ${perfil.ativo ? "Acesso ativo." : "Acesso desativado: eles não conseguem entrar."}`;
  $("cfgAcoes").replaceChildren(
    botao("Nova senha", async () => {
      const digitada = prompt(`Nova senha para ${casal.nome} (mín. 8 caracteres).\nDeixe em branco para gerar uma automaticamente:`);
      if (digitada === null) return;
      const senha = digitada === "" ? geraSenha() : digitada;
      const r = await acoes.gerir("redefinir_senha", { id: perfil.id, senha });
      if (!r.ok) return alert(r.erro);
      acoes.mostraCredenciais(casal.nome, usuarioDoLogin(perfil.email), senha);
    }),
    botao(perfil.ativo ? "Desativar acesso" : "Reativar acesso", async () => {
      if (perfil.ativo && !confirm(`Desativar o acesso de ${casal.nome}? Eles deixam de conseguir entrar (dá pra reativar depois).`)) return;
      const r = await acoes.gerir("definir_ativo", { id: perfil.id, ativo: !perfil.ativo });
      if (!r.ok) return alert(r.erro);
      perfil.ativo = !perfil.ativo;
      desenhaAcesso();
      acoes.recarrega();
    }),
    botao("Excluir acesso", async () => {
      if (!confirm(`Excluir ${casal.nome}? O acesso, as fotos, os textos e o e-mail de contato deles somem. Isso não dá pra desfazer.`)) return;
      const { nome } = casal;
      // Lista os arquivos do casal nos dois buckets antes, pra não sobrar foto perdida
      const arquivos = await Promise.all([BUCKET, "padrinhos"].map(async (bucket) => {
        const { data } = await supabase.storage.from(bucket).list(perfil.id);
        return { bucket, caminhos: (data ?? []).map((f) => `${perfil.id}/${f.name}`) };
      }));
      const r = await acoes.gerir("excluir", { id: perfil.id });
      if (!r.ok) return alert(r.erro);
      await Promise.all(arquivos.filter((a) => a.caminhos.length).map((a) => supabase.storage.from(a.bucket).remove(a.caminhos)));
      fecha();
      $("credenciais").hidden = true;
      $("padAviso").textContent = `${nome}: acesso excluído.`;
      acoes.recarrega();
    })
  );
}

function fecha() {
  casal = null;
  $("padConfig").hidden = true;
  $("padLista").hidden = false;
  if (veioDoTime) mostraAba("time");
  veioDoTime = false;
}

const mostraAba = (aba) => document.querySelector(`.abas [data-aba="${aba}"]`).click();

export async function abreConfigPadrinho(dados, { peloTime = false } = {}) {
  if (casal && (mudouArea || mudouSite) && !confirm(`Tem coisa de ${casal.nome} que ainda não foi salva. Abrir ${dados.nome} mesmo assim?`)) return;
  if (peloTime) mostraAba("padrinhos");
  veioDoTime = peloTime;
  $("cfgVoltarTexto").textContent = peloTime ? "Voltar pro Time do casamento" : "Voltar pra lista";
  casal = dados;
  const { perfil, area, site } = dados;
  $("credenciais").hidden = true; // pode ser de outro casal
  $("padAviso").textContent = "";
  $("cfgTitulo").textContent = dados.nome;
  $("cfgNome").value = dados.nome;
  $("cfgMensagem").value = area?.mensagem ?? "";
  $("cfgOrientacoes").value = area?.orientacoes ?? "";
  $("cfgMsg").textContent = "";
  fotosSalvas = (area?.fotos ?? []).map((caminho) => ({ caminho, url: "" }));
  fotosNovas = [];
  mudouArea = mudouSite = false;
  desenhaFotos();
  preenchePerfilPadrinho({ id: perfil.id, nome: dados.nome }, site);
  desenhaContato();
  desenhaAcesso();
  $("padConfig").querySelectorAll("details").forEach((d) => { d.open = false; });
  $("padLista").hidden = true;
  $("padConfig").hidden = false;
  $("cfgTitulo").focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
  if (peloTime) {
    $("cfgPerfilSite").open = true;
    $("cfgPerfilSite").scrollIntoView({ block: "start" });
  }

  if (fotosSalvas.length) {
    const destas = fotosSalvas;
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(destas.map((f) => f.caminho), 3600);
    const links = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
    for (const f of destas) f.url = links.get(f.caminho) || "";
    if (casal === dados) desenhaFotos(); // pode ter aberto outro casal enquanto carregava
  }
}

async function salvaArea(ev) {
  ev.preventDefault();
  if (!casal) return;
  const alvo = casal;
  const msg = $("cfgMsg");
  const salvar = $("cfgSalvar");
  const voltar = $("cfgVoltar");
  salvar.disabled = voltar.disabled = true;
  const enviadas = [];
  try {
    for (const [n, f] of fotosNovas.entries()) {
      msg.className = "";
      msg.textContent = `Enviando foto ${n + 1} de ${fotosNovas.length}...`;
      const caminho = `${alvo.perfil.id}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(caminho, f.blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error("Não consegui enviar a foto: " + error.message + " (o schema.sql novo já foi rodado no Supabase?)");
      enviadas.push({ caminho, url: f.url });
    }
    const fotos = [...fotosSalvas, ...enviadas];
    const area = {
      id: alvo.perfil.id,
      nome: $("cfgNome").value.trim() || null,
      mensagem: $("cfgMensagem").value.trim() || null,
      orientacoes: $("cfgOrientacoes").value.trim() || null,
      fotos: fotos.map((f) => f.caminho),
    };
    const { error } = await supabase.from("padrinhos_area").upsert(area);
    if (error) throw new Error("Não foi possível salvar: " + error.message + " (o schema.sql novo já foi rodado no Supabase?)");

    // fotos tiradas não ficam ocupando espaço
    const tiradas = (alvo.area?.fotos ?? []).filter((c) => !area.fotos.includes(c));
    if (tiradas.length) await supabase.storage.from(BUCKET).remove(tiradas);

    // Na página Time do casamento, o nome acompanha (se vocês não tiverem posto outro lá)
    const nomeAntigo = alvo.nome;
    alvo.area = area;
    alvo.nome = area.nome || alvo.perfil.nome;
    if (alvo.nome !== nomeAntigo) {
      await supabase.from("padrinhos_site").update({ nome: alvo.nome }).eq("id", alvo.perfil.id).eq("nome", nomeAntigo);
      if (casal === alvo && $("ppNome").value === nomeAntigo) $("ppNome").value = alvo.nome;
    }
    fotosSalvas = fotos;
    fotosNovas = [];
    mudouArea = false;
    desenhaFotos();
    $("cfgTitulo").textContent = alvo.nome;
    msg.className = "sucesso";
    msg.textContent = "Salvo! Já aparece na área deles.";
    acoes.recarrega();
  } catch (e) {
    if (enviadas.length) await supabase.storage.from(BUCKET).remove(enviadas.map((f) => f.caminho));
    msg.className = "erro";
    msg.textContent = e.message;
  } finally {
    salvar.disabled = voltar.disabled = false;
  }
}

export function iniciaConfigPadrinho(doPainel) {
  acoes = doPainel;
  iniciaPerfilPadrinho(() => { mudouSite = false; acoes.recarrega(); });

  $("formAreaPadrinho").addEventListener("input", () => { mudouArea = true; });
  $("formPerfilPadrinho").addEventListener("input", () => { mudouSite = true; });
  $("ppFotoRemover").addEventListener("click", () => { mudouSite = true; });
  $("formAreaPadrinho").addEventListener("submit", salvaArea);
  $("cfgVoltar").addEventListener("click", () => {
    if ((mudouArea || mudouSite) && !confirm("Tem coisa que ainda não foi salva. Voltar mesmo assim?")) return;
    fecha();
  });

  $("cfgArquivos").addEventListener("change", async (ev) => {
    const msg = $("cfgMsg");
    const arquivos = [...ev.target.files];
    ev.target.value = "";
    const alvo = casal;
    msg.className = "erro";
    msg.textContent = "";
    for (const arquivo of arquivos) {
      if (fotosSalvas.length + fotosNovas.length >= MAX_FOTOS) {
        msg.textContent = `Cabem até ${MAX_FOTOS} fotos por acesso. Tirem alguma pra colocar outra.`;
        break;
      }
      try {
        const imagem = await abreImagem(arquivo);
        const blob = await reduz(imagem, FOTO);
        imagem.close?.();
        if (casal !== alvo) return;
        fotosNovas.push({ blob, url: URL.createObjectURL(blob) });
      } catch {
        msg.textContent = `Não consegui abrir "${arquivo.name}". Tente uma foto JPG ou PNG.`;
      }
    }
    desenhaFotos();
  });
}
