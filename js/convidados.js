// Lista de convidados + daminhas e pajens (área do casal).
// Tudo que vem do banco entra na tela via textContent (el()).
import { supabase } from "./supabase.js";
import { $, el, ordena } from "./site.js";

const botao = (texto, onClick, classe = "") =>
  el("button", { type: "button", textContent: texto, className: classe, onclick: onClick });

// "José  da Silva" -> "jose da silva" (sem acento, minúsculo, espaços únicos)
export const normaliza = (s) =>
  String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
// Primeiro + último nome: "Maria de Souza Silva" e "Maria Silva" batem
const primeiroUltimo = (n) => { const p = normaliza(n).split(" "); return p.length > 1 ? `${p[0]} ${p[p.length - 1]}` : p[0]; };

const E = {
  convidados: [], rsvps: [], criancas: [],
  busca: "", grupo: "", situacao: "", editando: null, criEditando: null,
};

// ---------- Cruzar com o RSVP ----------
// Cada nome que respondeu (o titular e os acompanhantes) vira uma "resposta".
function respostas() {
  const lista = [];
  for (const r of E.rsvps) {
    lista.push({ nome: r.nome, vai: r.vai, rsvp: r, titular: true });
    for (const a of r.acompanhantes || []) lista.push({ nome: a, vai: r.vai, rsvp: r, titular: false });
  }
  return lista;
}

// Devolve um Map convidado.id -> resposta, e as respostas que não acharam convidado.
function cruza() {
  const resp = respostas();
  const exato = new Map();
  const aprox = new Map();
  resp.forEach((r) => {
    const n = normaliza(r.nome);
    if (!n) return;
    if (!exato.has(n)) exato.set(n, r);
    const pu = primeiroUltimo(r.nome);
    if (!aprox.has(pu)) aprox.set(pu, r);
  });
  const porConvidado = new Map();
  const usadas = new Set();
  for (const c of E.convidados) {
    const r = exato.get(normaliza(c.nome)) || aprox.get(primeiroUltimo(c.nome));
    if (r) { porConvidado.set(c.id, r); usadas.add(r); }
  }
  const sobras = resp.filter((r) => r.vai && !usadas.has(r) && normaliza(r.nome));
  return { porConvidado, sobras };
}

const situacaoDe = (resp) => (!resp ? "sem" : resp.vai ? "vai" : "nao");
const ROTULO = { vai: "Confirmou", nao: "Não vai", sem: "Sem resposta" };

// ---------- Dados ----------
export async function carregaConvidados() {
  const [c, k] = await Promise.all([
    supabase.from("convidados").select("*"),
    supabase.from("cortejo_criancas").select("*"),
  ]);
  if (c.error || k.error) {
    console.error(c.error || k.error);
    $("resumoConv").replaceChildren(el("p", { className: "erro", textContent: "Não consegui carregar a lista de convidados. Você rodou o schema.sql atualizado no Supabase? (veja o README)" }));
    return;
  }
  E.convidados = c.data ?? [];
  E.criancas = k.data ?? [];
  $("convImportarBox").open = E.convidados.length === 0;
  desenhaConvidados();
  desenhaCortejo();
}

// Chamado pela aba Confirmados sempre que ela recarrega as respostas
export function atualizaRsvpsConvidados(rsvps) {
  E.rsvps = rsvps ?? [];
  desenhaConvidados();
}

// ---------- Convidados: tela ----------
function desenhaConvidados() {
  const { porConvidado, sobras } = cruza();
  const total = E.convidados.length;
  const conta = (s) => E.convidados.filter((c) => situacaoDe(porConvidado.get(c.id)) === s).length;
  const enviados = E.convidados.filter((c) => c.convite_enviado).length;
  $("resumoConv").replaceChildren(
    el("div", {}, el("strong", { textContent: String(total) }), "convidados"),
    el("div", {}, el("strong", { textContent: String(enviados) }), "convites enviados"),
    el("div", {}, el("strong", { textContent: String(conta("vai")) }), "confirmaram"),
    el("div", {}, el("strong", { textContent: String(conta("nao")) }), "não vão"),
    el("div", {}, el("strong", { textContent: String(conta("sem")) }), "sem resposta")
  );

  // Grupos (filtro e sugestões do formulário)
  const grupos = ordena([...new Set(E.convidados.map((c) => c.grupo).filter(Boolean))]);
  const sel = $("convFiltroGrupo");
  if (E.grupo && !grupos.includes(E.grupo)) E.grupo = "";
  sel.replaceChildren(el("option", { value: "", textContent: "Todos os grupos" }),
    ...grupos.map((g) => el("option", { value: g, textContent: g })));
  sel.value = E.grupo;
  $("convGrupos").replaceChildren(...grupos.map((g) => el("option", { value: g })));

  const q = normaliza(E.busca);
  const visiveis = ordena(E.convidados.filter((c) => {
    const s = situacaoDe(porConvidado.get(c.id));
    return (!q || normaliza(c.nome).includes(q)) &&
      (!E.grupo || c.grupo === E.grupo) &&
      (!E.situacao || (E.situacao === "naoenviado" ? !c.convite_enviado : s === E.situacao));
  }), (c) => c.nome);

  const filtrando = q || E.grupo || E.situacao;
  $("convTitulo").textContent = filtrando ? `Convidados (${visiveis.length} de ${total})` : `Convidados (${total})`;
  const vazio = total ? "Ninguém com esse filtro." : "Nenhum convidado ainda. Importe a lista ou adicione um por um aqui em cima.";
  $("listaConvidados").replaceChildren(...(visiveis.length
    ? visiveis.map((c) => linhaConvidado(c, porConvidado.get(c.id)))
    : [el("li", {}, el("div", { textContent: vazio }))]));

  $("convExtrasBox").hidden = !(total && sobras.length);
  $("convExtrasTitulo").textContent = `Confirmaram mas não estão na lista (${sobras.length})`;
  $("listaConvExtras").replaceChildren(...ordena(sobras, (r) => r.nome).map((r) =>
    el("li", {},
      el("div", {},
        el("strong", { textContent: r.nome }),
        el("p", { textContent: r.titular ? "Respondeu no site" : `Acompanhante de ${r.rsvp.nome}` })
      ),
      el("div", { className: "acoes" },
        botao("Adicionar à lista", async () => {
          const { error } = await supabase.from("convidados").insert({ nome: r.nome.trim().slice(0, 100) });
          if (error) return alert("Não foi possível adicionar: " + error.message);
          carregaConvidados();
        }, "sec")
      )
    )));
}

function linhaConvidado(c, resp) {
  const s = situacaoDe(resp);
  const detalhes = [c.grupo, c.telefone].filter(Boolean).join(" · ");
  let origem = null;
  if (resp) {
    const ac = resp.rsvp.acompanhantes?.length || 0;
    origem = resp.titular
      ? (resp.vai && ac ? `Respondeu no site, com ${ac} acompanhante${ac > 1 ? "s" : ""}` : "Respondeu no site")
      : `Veio na resposta de ${resp.rsvp.nome}`;
    if (resp.rsvp.restricao) origem += ` · Restrição: ${resp.rsvp.restricao}`;
  }
  return el("li", {},
    el("div", {},
      el("strong", { textContent: c.nome }),
      " ",
      el("span", { className: `badge sit-${s}`, textContent: ROTULO[s] }),
      " ",
      el("span", { className: `badge ${c.convite_enviado ? "ativo" : "inativo"}`, textContent: c.convite_enviado ? "Convite enviado" : "Convite não enviado" }),
      detalhes ? el("p", { textContent: detalhes }) : null,
      origem ? el("small", { textContent: origem }) : null,
      c.observacao ? el("p", { className: "texto-pre", textContent: c.observacao }) : null
    ),
    el("div", { className: "acoes" },
      botao(c.convite_enviado ? "Desmarcar envio" : "Marcar enviado", async () => {
        const { error } = await supabase.from("convidados").update({ convite_enviado: !c.convite_enviado }).eq("id", c.id);
        if (error) return alert("Não foi possível alterar: " + error.message);
        c.convite_enviado = !c.convite_enviado;
        desenhaConvidados();
      }, c.convite_enviado ? "sec" : "ok"),
      botao("Editar", () => editaConvidado(c), "sec"),
      botao("Excluir", async () => {
        if (!confirm(`Tirar ${c.nome} da lista de convidados?`)) return;
        const { error } = await supabase.from("convidados").delete().eq("id", c.id);
        if (error) return alert("Não foi possível excluir: " + error.message);
        if (E.editando === c.id) limpaFormConvidado();
        carregaConvidados();
      }, "sec")
    )
  );
}

// ---------- Convidados: formulário ----------
function limpaFormConvidado() {
  E.editando = null;
  $("formConvidado").reset();
  $("convSalvar").textContent = "Adicionar convidado";
  $("convCancelar").hidden = true;
}

function editaConvidado(c) {
  E.editando = c.id;
  $("convNome").value = c.nome;
  $("convGrupo").value = c.grupo || "";
  $("convTelefone").value = c.telefone || "";
  $("convObs").value = c.observacao || "";
  $("convEnviado").checked = c.convite_enviado;
  $("convSalvar").textContent = "Salvar alterações";
  $("convCancelar").hidden = false;
  $("convMsg").textContent = "";
  $("formConvidado").scrollIntoView({ behavior: "smooth", block: "center" });
}

// ---------- Importar (colar da planilha ou arquivo) ----------
// Aceita colunas separadas por TAB (copiar do Sheets/Excel), ";" ou "," (CSV).
export function lerLista(texto) {
  const linhas = String(texto).replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!linhas.length) return [];
  const sep = linhas.some((l) => l.includes("\t")) ? "\t" : linhas.some((l) => l.includes(";")) ? ";" : linhas.some((l) => l.includes(",")) ? "," : null;
  const tira = (v) => (v ?? "").trim().replace(/^"(.*)"$/s, "$1").replace(/""/g, '"').trim();
  const pessoas = linhas.map((l) => {
    const [nome, grupo, telefone] = (sep ? l.split(sep) : [l]).map(tira);
    return { nome: nome.slice(0, 100), grupo: grupo ? grupo.slice(0, 60) : null, telefone: telefone ? telefone.slice(0, 40) : null };
  }).filter((p) => p.nome);
  // Linha de cabeçalho ("Nome", "Convidado"...) é ignorada
  if (pessoas.length && /^(nome|nomes|convidados?)$/i.test(pessoas[0].nome)) pessoas.shift();
  return pessoas;
}

async function importar() {
  const msg = $("convImportarMsg");
  msg.className = "erro";
  msg.textContent = "";
  let texto = $("convColar").value;
  const arq = $("convArquivo").files[0];
  if (arq) texto += "\n" + (await arq.text());
  const pessoas = lerLista(texto);
  if (!pessoas.length) { msg.textContent = "Cole a lista (uma pessoa por linha) ou escolha um arquivo."; return; }

  const ja = new Set(E.convidados.map((c) => normaliza(c.nome)));
  const novos = [];
  let repetidos = 0;
  for (const p of pessoas) {
    const n = normaliza(p.nome);
    if (ja.has(n)) { repetidos++; continue; }
    ja.add(n);
    novos.push(p);
  }
  if (!novos.length) { msg.textContent = `Todos os ${repetidos} nomes já estavam na lista.`; return; }

  const btn = $("convImportar");
  btn.disabled = true;
  // Em lotes, pra listas grandes não estourarem uma requisição só
  for (let i = 0; i < novos.length; i += 200) {
    const { error } = await supabase.from("convidados").insert(novos.slice(i, i + 200));
    if (error) {
      btn.disabled = false;
      msg.textContent = `Parei no meio: ${i} importados, erro no resto (${error.message}).`;
      carregaConvidados();
      return;
    }
  }
  btn.disabled = false;
  $("convColar").value = "";
  $("convArquivo").value = "";
  msg.className = "sucesso";
  msg.textContent = `${novos.length} convidado${novos.length > 1 ? "s" : ""} importado${novos.length > 1 ? "s" : ""}` +
    (repetidos ? ` (${repetidos} já estava${repetidos > 1 ? "m" : ""} na lista e ${repetidos > 1 ? "foram pulados" : "foi pulado"}).` : ".");
  carregaConvidados();
}

// ---------- CSV ----------
const celulaCsv = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
};
function baixaCsv(nome, linhas) {
  const csv = "﻿" + linhas.map((l) => l.map(celulaCsv).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  el("a", { href: url, download: nome }).click();
  URL.revokeObjectURL(url);
}

// ---------- Daminhas e pajens ----------
const ordenaCortejo = (l) => [...l].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR"));

function desenhaCortejo() {
  const dam = E.criancas.filter((c) => c.tipo === "daminha").length;
  $("resumoCortejo").replaceChildren(
    el("div", {}, el("strong", { textContent: String(dam) }), dam === 1 ? "daminha" : "daminhas"),
    el("div", {}, el("strong", { textContent: String(E.criancas.length - dam) }), E.criancas.length - dam === 1 ? "pajem" : "pajens")
  );
  if (!E.criancas.length) {
    $("listaCortejo").replaceChildren(el("li", {}, el("div", { textContent: "Nenhuma criança cadastrada ainda." })));
    return;
  }
  $("listaCortejo").replaceChildren(...ordenaCortejo(E.criancas).map((c, i) => {
    const linha1 = [c.idade != null ? `${c.idade} ano${c.idade === 1 ? "" : "s"}` : null, c.funcao].filter(Boolean).join(" · ");
    const linha2 = [c.responsavel ? `Responsável: ${c.responsavel}` : null, c.contato].filter(Boolean).join(" · ");
    return el("li", {},
      el("div", {},
        el("strong", { textContent: `${i + 1}. ${c.nome}` }),
        " ",
        el("span", { className: `badge tipo-${c.tipo}`, textContent: c.tipo === "daminha" ? "Daminha" : "Pajem" }),
        linha1 ? el("p", { textContent: linha1 }) : null,
        linha2 ? el("p", { textContent: linha2 }) : null,
        c.roupa ? el("p", { textContent: `Roupa: ${c.roupa}` }) : null,
        c.observacao ? el("small", { className: "texto-pre", textContent: c.observacao }) : null
      ),
      el("div", { className: "acoes" },
        botao("Editar", () => editaCrianca(c), "sec"),
        botao("Excluir", async () => {
          if (!confirm(`Tirar ${c.nome} do cortejo?`)) return;
          const { error } = await supabase.from("cortejo_criancas").delete().eq("id", c.id);
          if (error) return alert("Não foi possível excluir: " + error.message);
          if (E.criEditando === c.id) limpaFormCrianca();
          carregaConvidados();
        }, "sec")
      )
    );
  }));
}

function limpaFormCrianca() {
  E.criEditando = null;
  $("formCrianca").reset();
  $("criSalvar").textContent = "Adicionar criança";
  $("criCancelar").hidden = true;
}

function editaCrianca(c) {
  E.criEditando = c.id;
  $("criNome").value = c.nome;
  $("criTipo").value = c.tipo;
  $("criIdade").value = c.idade ?? "";
  $("criFuncao").value = c.funcao || "";
  $("criOrdem").value = c.ordem;
  $("criResponsavel").value = c.responsavel || "";
  $("criContato").value = c.contato || "";
  $("criRoupa").value = c.roupa || "";
  $("criObs").value = c.observacao || "";
  $("criSalvar").textContent = "Salvar alterações";
  $("criCancelar").hidden = false;
  $("criMsg").textContent = "";
  $("formCrianca").scrollIntoView({ behavior: "smooth", block: "center" });
}

// ---------- Eventos ----------
export function iniciaConvidados() {
  $("convImportar").addEventListener("click", importar);
  $("convCancelar").addEventListener("click", () => { limpaFormConvidado(); $("convMsg").textContent = ""; });
  $("convBusca").addEventListener("input", (e) => { E.busca = e.target.value; desenhaConvidados(); });
  $("convFiltroGrupo").addEventListener("change", (e) => { E.grupo = e.target.value; desenhaConvidados(); });
  $("convFiltroSituacao").addEventListener("change", (e) => { E.situacao = e.target.value; desenhaConvidados(); });

  $("formConvidado").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const msg = $("convMsg");
    msg.className = "erro";
    msg.textContent = "";
    const campos = {
      nome: $("convNome").value.trim(),
      grupo: $("convGrupo").value.trim() || null,
      telefone: $("convTelefone").value.trim() || null,
      observacao: $("convObs").value.trim() || null,
      convite_enviado: $("convEnviado").checked,
    };
    const repetido = E.convidados.find((c) => c.id !== E.editando && normaliza(c.nome) === normaliza(campos.nome));
    if (repetido && !confirm(`${repetido.nome} já está na lista. Adicionar mesmo assim?`)) return;
    const { error } = E.editando
      ? await supabase.from("convidados").update(campos).eq("id", E.editando)
      : await supabase.from("convidados").insert(campos);
    if (error) { msg.textContent = "Não foi possível salvar: " + error.message; return; }
    const grupo = campos.grupo;
    const editou = E.editando;
    limpaFormConvidado();
    if (!editou && grupo) $("convGrupo").value = grupo; // facilita cadastrar a família inteira em sequência
    msg.className = "sucesso";
    msg.textContent = editou ? "Alterações salvas." : `${campos.nome} adicionado(a) à lista.`;
    $("convNome").focus();
    carregaConvidados();
  });

  $("convCsv").addEventListener("click", () => {
    const { porConvidado } = cruza();
    const linhas = [["Nome", "Grupo", "Telefone", "Convite enviado", "Situação", "Observação"]];
    for (const c of ordena(E.convidados, (x) => x.nome)) {
      linhas.push([c.nome, c.grupo, c.telefone, c.convite_enviado ? "Sim" : "Não", ROTULO[situacaoDe(porConvidado.get(c.id))], c.observacao]);
    }
    if (E.criancas.length) {
      linhas.push([], ["Daminhas e pajens"], ["Ordem", "Nome", "Tipo", "Idade", "Função", "Responsável", "Contato", "Roupa", "Observação"]);
      ordenaCortejo(E.criancas).forEach((c, i) =>
        linhas.push([i + 1, c.nome, c.tipo === "daminha" ? "Daminha" : "Pajem", c.idade, c.funcao, c.responsavel, c.contato, c.roupa, c.observacao]));
    }
    baixaCsv("convidados.csv", linhas);
  });

  $("criCancelar").addEventListener("click", () => { limpaFormCrianca(); $("criMsg").textContent = ""; });
  $("formCrianca").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const msg = $("criMsg");
    msg.className = "erro";
    msg.textContent = "";
    const idade = $("criIdade").value;
    const ordem = $("criOrdem").value;
    const campos = {
      nome: $("criNome").value.trim(),
      tipo: $("criTipo").value,
      idade: idade === "" ? null : Number(idade),
      funcao: $("criFuncao").value.trim() || null,
      ordem: ordem === "" ? (E.criEditando ? 0 : Math.max(0, ...E.criancas.map((c) => c.ordem)) + 1) : Number(ordem),
      responsavel: $("criResponsavel").value.trim() || null,
      contato: $("criContato").value.trim() || null,
      roupa: $("criRoupa").value.trim() || null,
      observacao: $("criObs").value.trim() || null,
    };
    const editou = E.criEditando;
    const { error } = editou
      ? await supabase.from("cortejo_criancas").update(campos).eq("id", editou)
      : await supabase.from("cortejo_criancas").insert(campos);
    if (error) { msg.textContent = "Não foi possível salvar: " + error.message; return; }
    limpaFormCrianca();
    msg.className = "sucesso";
    msg.textContent = editou ? "Alterações salvas." : `${campos.nome} adicionado(a) ao cortejo.`;
    carregaConvidados();
  });
}
