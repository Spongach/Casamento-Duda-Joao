// Dashboard financeiro (área do casal). Tudo que vem do banco entra na tela via textContent (el()).
import { supabase } from "./supabase.js";
import { $, el, ordena } from "./site.js";

const reais = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const soma = (l, f) => l.reduce((t, x) => t + Number(f(x) || 0), 0);
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const dataBR = (iso) => iso.split("-").reverse().join("/");
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const rotuloMes = (ym) => `${MESES[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`;
const ARIA = { pago: "Pago", aberto: "A pagar", atrasado: "Atrasado" };
const ICONE = { pago: "✓", aberto: "◷", atrasado: "!" };

function somaMeses(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const alvo = new Date(Date.UTC(y, m - 1 + n, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
}

const E = { orcamento: 0, fornecedores: [], parcelas: [], cat: "", busca: "", mes: "", editando: null };
const status = (p) => (p.pago ? "pago" : p.vencimento < hojeISO() ? "atrasado" : "aberto");

// ---------- Dados ----------
export async function carregaFinanceiro() {
  const [f, p, c] = await Promise.all([
    supabase.from("fornecedores").select("*"),
    supabase.from("parcelas").select("*"),
    supabase.from("financeiro_config").select("orcamento_total").eq("id", 1).maybeSingle(),
  ]);
  if (f.error || p.error) {
    console.error(f.error || p.error);
    $("finKpis").replaceChildren(el("p", { className: "erro", textContent: "Não consegui carregar o financeiro. Você rodou o schema.sql atualizado no Supabase? (veja o README)" }));
    return;
  }
  E.fornecedores = f.data ?? [];
  E.parcelas = p.data ?? [];
  E.orcamento = Number(c.data?.orcamento_total ?? 0);
  $("finOrcamento").value = E.orcamento || "";
  desenha();
}

// ---------- Filtros ----------
const fornecedoresVisiveis = () =>
  E.fornecedores.filter((f) =>
    (!E.cat || f.categoria === E.cat) &&
    (!E.busca || f.nome.toLowerCase().includes(E.busca.toLowerCase()))
  );
const parcelasVisiveis = (fs) => {
  const ids = new Set(fs.map((f) => f.id));
  return E.parcelas.filter((p) => ids.has(p.fornecedor_id));
};

// ---------- Tooltip único (hover/foco) ----------
let tip;
function tooltip() {
  if (!tip) { tip = el("div", { className: "fin-tip", role: "tooltip", hidden: true }); document.body.append(tip); }
  return tip;
}
function comTip(no, linhas) {
  const mostra = (ev) => {
    const t = tooltip();
    t.replaceChildren(...linhas.map((l, i) => el(i ? "span" : "strong", { textContent: l })));
    t.hidden = false;
    const r = no.getBoundingClientRect();
    t.style.left = `${Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2))}px`;
    t.style.top = `${Math.max(8, r.top - t.offsetHeight - 8)}px`;
  };
  no.addEventListener("mouseenter", mostra);
  no.addEventListener("focus", mostra);
  no.addEventListener("mouseleave", () => (tooltip().hidden = true));
  no.addEventListener("blur", () => (tooltip().hidden = true));
}

// ---------- Desenho ----------
function desenha() {
  const cats = ordena([...new Set(E.fornecedores.map((f) => f.categoria))]);
  const sel = $("finFiltroCategoria");
  sel.replaceChildren(el("option", { value: "", textContent: "Todas" }), ...cats.map((c) => el("option", { value: c, textContent: c })));
  if (!cats.includes(E.cat)) E.cat = "";
  sel.value = E.cat;
  $("finSugestoes").replaceChildren(...cats.map((c) => el("option", { value: c })));

  const fs = fornecedoresVisiveis();
  const ps = parcelasVisiveis(fs);

  const ativo = [E.cat && `categoria “${E.cat}”`, E.busca && `busca “${E.busca}”`].filter(Boolean);
  $("finFiltroAtivo").textContent = ativo.length ? `Mostrando só: ${ativo.join(" e ")}.` : "";
  $("finFiltroAtivo").hidden = !ativo.length;

  kpis(fs, ps);
  graficoCategorias(fs, ps);
  graficoMeses(ps);
  listaParcelas(ps, fs);
  listaFornecedores(fs);
}

function kpis(fs, ps) {
  const contratado = soma(fs, (f) => f.valor_total);
  const pago = soma(ps.filter((p) => p.pago), (p) => p.valor);
  const atrasado = soma(ps.filter((p) => status(p) === "atrasado"), (p) => p.valor);
  const aPagar = soma(ps.filter((p) => !p.pago), (p) => p.valor);
  const semParcelas = Math.max(0, contratado - soma(ps, (p) => p.valor));
  const saldo = E.orcamento - soma(E.fornecedores, (f) => f.valor_total);
  const tile = (rotulo, valor, extra, classe = "") =>
    el("div", { className: `fin-kpi ${classe}` },
      el("span", { className: "fin-kpi__rotulo", textContent: rotulo }),
      el("strong", { textContent: valor }),
      extra ? el("small", { textContent: extra }) : null);
  const pct = contratado ? Math.round((pago / contratado) * 100) : 0;
  $("finKpis").replaceChildren(
    tile("Contratado", reais(contratado), `${fs.length} fornecedor${fs.length === 1 ? "" : "es"}`),
    tile("Já pago", reais(pago), contratado ? `${pct}% do contratado` : ""),
    tile("Falta pagar", reais(contratado - pago), semParcelas ? `${reais(semParcelas)} ainda sem parcelas` : "tudo parcelado"),
    tile("Atrasado", (atrasado ? "⚠ " : "") + reais(atrasado), atrasado ? "parcelas vencidas" : "nada atrasado", atrasado ? "fin-kpi--alerta" : ""),
    tile(E.orcamento ? (saldo >= 0 ? "Sobra do orçamento" : "Estourou o orçamento") : "Orçamento", E.orcamento ? reais(Math.abs(saldo)) : "defina acima", E.orcamento ? `de ${reais(E.orcamento)} previstos` : "", saldo < 0 ? "fin-kpi--alerta" : "")
  );
  void aPagar;
}

function graficoCategorias(fs, ps) {
  const base = E.fornecedores; // as barras mostram todas as categorias; a clicada fica marcada
  const nomes = [...new Set(base.map((f) => f.categoria))];
  const linhas = nomes.map((c) => {
    const ff = base.filter((f) => f.categoria === c && (!E.busca || f.nome.toLowerCase().includes(E.busca.toLowerCase())));
    const ids = new Set(ff.map((f) => f.id));
    const total = soma(ff, (f) => f.valor_total);
    const pago = soma(E.parcelas.filter((p) => ids.has(p.fornecedor_id) && p.pago), (p) => p.valor);
    return { c, total, pago };
  }).filter((l) => l.total > 0).sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...linhas.map((l) => l.total));
  const alvo = $("finCategorias");
  if (!linhas.length) alvo.replaceChildren(el("p", { className: "fin-sub", textContent: "Cadastre fornecedores para ver o gráfico." }));
  else alvo.replaceChildren(...linhas.map((l) => {
    const b = el("button", { type: "button", className: `fin-cat${E.cat === l.c ? " fin-cat--ativa" : ""}`, "aria-pressed": String(E.cat === l.c) },
      el("span", { className: "fin-cat__nome", textContent: l.c }),
      el("span", { className: "fin-cat__trilho" },
        el("span", { className: "fin-cat__barra", style: `width:${(l.total / max) * 100}%` },
          el("span", { className: "fin-cat__pago", style: `width:${l.total ? (l.pago / l.total) * 100 : 0}%` }))),
      el("span", { className: "fin-cat__valor", textContent: reais(l.total) }));
    b.addEventListener("click", () => { E.cat = E.cat === l.c ? "" : l.c; E.mes = ""; desenha(); });
    comTip(b, [l.c, `Contratado: ${reais(l.total)}`, `Pago: ${reais(l.pago)}`, `Falta: ${reais(l.total - l.pago)}`]);
    return b;
  }));
  $("finCategoriasTabela").replaceChildren(tabela(["Categoria", "Contratado", "Pago", "Falta"], linhas.map((l) => [l.c, reais(l.total), reais(l.pago), reais(l.total - l.pago)])));
  void fs; void ps;
}

function graficoMeses(ps) {
  const por = {};
  for (const p of ps) {
    const ym = p.vencimento.slice(0, 7);
    (por[ym] ??= { pago: 0, aberto: 0, atrasado: 0 })[status(p)] += Number(p.valor);
  }
  const meses = Object.keys(por).sort();
  const total = (m) => por[m].pago + por[m].aberto + por[m].atrasado;
  const max = Math.max(1, ...meses.map(total));
  $("finLegenda").replaceChildren(...["pago", "aberto", "atrasado"].map((s) =>
    el("li", {}, el("span", { className: `fin-chip fin-chip--${s}`, textContent: ICONE[s] }), ARIA[s])));
  $("finSemParcelas").hidden = !!meses.length;
  $("finSemParcelas").textContent = "Nenhuma parcela cadastrada ainda.";
  $("finMeses").replaceChildren(...meses.map((m) => {
    const col = el("button", { type: "button", className: `fin-mes${E.mes === m ? " fin-mes--ativo" : ""}`, "aria-pressed": String(E.mes === m) },
      el("span", { className: "fin-mes__total", textContent: reais(total(m)).replace(/ /g, " ") }),
      el("span", { className: "fin-mes__pilha", style: `height:calc((100% - 2.6rem) * ${total(m) / max})` },
        ...["atrasado", "aberto", "pago"].filter((s) => por[m][s] > 0).map((s) =>
          el("span", { className: `fin-seg fin-seg--${s}`, style: `flex:${por[m][s]}` }))),
      el("span", { className: "fin-mes__rotulo", textContent: rotuloMes(m) }));
    col.addEventListener("click", () => { E.mes = E.mes === m ? "" : m; desenha(); });
    comTip(col, [rotuloMes(m), `Pago: ${reais(por[m].pago)}`, `A pagar: ${reais(por[m].aberto)}`, `Atrasado: ${reais(por[m].atrasado)}`]);
    return col;
  }));
  $("finMesesTabela").replaceChildren(tabela(["Mês", "Pago", "A pagar", "Atrasado"], meses.map((m) => [rotuloMes(m), reais(por[m].pago), reais(por[m].aberto), reais(por[m].atrasado)])));
}

function tabela(cab, linhas) {
  return el("table", { className: "fin-tab" },
    el("thead", {}, el("tr", {}, ...cab.map((c) => el("th", { textContent: c })))),
    el("tbody", {}, ...linhas.map((l) => el("tr", {}, ...l.map((c) => el("td", { textContent: c }))))));
}

const nomeFor = (id) => E.fornecedores.find((f) => f.id === id)?.nome ?? "?";

function chipStatus(p) {
  const s = status(p);
  return el("span", { className: `fin-status fin-status--${s}` }, el("span", { "aria-hidden": "true", textContent: ICONE[s] }), ` ${ARIA[s]}`);
}

async function marcaPago(p, pago) {
  const { error } = await supabase.from("parcelas").update({ pago, pago_em: pago ? hojeISO() : null }).eq("id", p.id);
  if (error) { console.error(error); $("forMsg").textContent = "Não consegui atualizar a parcela."; return; }
  p.pago = pago; p.pago_em = pago ? hojeISO() : null;
  desenha();
}

function listaParcelas(ps) {
  let lista;
  if (E.mes) {
    lista = ps.filter((p) => p.vencimento.startsWith(E.mes)).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    $("finTituloParcelas").textContent = `Parcelas de ${rotuloMes(E.mes)}`;
  } else {
    lista = ps.filter((p) => !p.pago).sort((a, b) => a.vencimento.localeCompare(b.vencimento)).slice(0, 8);
    $("finTituloParcelas").textContent = "Próximos vencimentos";
  }
  $("finLimparMes").hidden = !E.mes;
  $("finParcelas").replaceChildren(...(lista.length ? lista.map((p) =>
    el("li", {},
      el("div", {},
        el("strong", { textContent: `${nomeFor(p.fornecedor_id)} — ${p.descricao}` }), el("br"),
        el("small", { textContent: `${dataBR(p.vencimento)} · ${reais(p.valor)} ` }), chipStatus(p)),
      el("div", { className: "acoes" },
        el("button", { type: "button", className: p.pago ? "sec" : "ok", textContent: p.pago ? "Desfazer" : "Marcar pago", onclick: () => marcaPago(p, !p.pago) })))
  ) : [el("li", {}, el("div", { textContent: E.mes ? "Sem parcelas neste mês." : "Nada pendente. 🎉" }))]));
}

function listaFornecedores(fs) {
  $("listaFornecedores").replaceChildren(...(fs.length ? ordena(fs, (f) => f.nome).map((f) => {
    const ps = E.parcelas.filter((p) => p.fornecedor_id === f.id).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    const pago = soma(ps.filter((p) => p.pago), (p) => p.valor);
    const pct = f.valor_total ? Math.min(100, (pago / f.valor_total) * 100) : 0;
    const formParc = parcelaForm(f);
    return el("li", { className: "fin-forn" },
      el("div", {},
        el("strong", { textContent: f.nome }), " ", el("span", { className: "badge inativo", textContent: f.categoria }), el("br"),
        el("small", { textContent: `${reais(pago)} pagos de ${reais(f.valor_total)}` }),
        el("div", { className: "fin-prog", role: "img", "aria-label": `${Math.round(pct)}% pago` }, el("span", { style: `width:${pct}%` })),
        f.contato ? el("small", { textContent: `📞 ${f.contato}` }) : null,
        f.observacao ? el("p", { className: "texto-pre", textContent: f.observacao }) : null,
        el("details", { className: "fin-parc" },
          el("summary", { textContent: `Parcelas (${ps.length})` }),
          el("ul", { className: "fin-parc__lista" }, ...ps.map((p) =>
            el("li", {},
              el("span", { textContent: `${dataBR(p.vencimento)} · ${p.descricao} · ${reais(p.valor)} ` }), chipStatus(p),
              el("button", { type: "button", className: "sec", textContent: p.pago ? "Desfazer" : "Pagar", onclick: () => marcaPago(p, !p.pago) }),
              el("button", { type: "button", className: "sec", textContent: "Excluir", onclick: () => excluiParcela(p) })))),
          formParc)),
      el("div", { className: "acoes" },
        el("button", { type: "button", className: "sec", textContent: "Editar", onclick: () => edita(f) }),
        el("button", { type: "button", className: "sec", textContent: "Excluir", onclick: () => excluiFornecedor(f) })));
  }) : [el("li", {}, el("div", { textContent: "Nenhum fornecedor por aqui." }))]));
}

function parcelaForm(f) {
  const desc = el("input", { placeholder: "Descrição (ex: Parcela extra)", maxLength: 80, required: true });
  const valor = el("input", { type: "number", min: "0", step: "0.01", placeholder: "Valor", required: true });
  const venc = el("input", { type: "date", required: true, "aria-label": "Vencimento" });
  const form = el("form", { className: "fin-parc__novo" }, el("div", { className: "linha-campo" }, desc, valor, venc), el("button", { type: "submit", className: "sec", textContent: "Adicionar parcela" }));
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const { error } = await supabase.from("parcelas").insert({ fornecedor_id: f.id, descricao: desc.value.trim(), valor: Number(valor.value), vencimento: venc.value });
    if (error) { console.error(error); $("forMsg").textContent = "Não consegui adicionar a parcela."; return; }
    await carregaFinanceiro();
  });
  return form;
}

async function excluiParcela(p) {
  if (!confirm("Excluir esta parcela?")) return;
  const { error } = await supabase.from("parcelas").delete().eq("id", p.id);
  if (error) { console.error(error); return; }
  await carregaFinanceiro();
}
async function excluiFornecedor(f) {
  if (!confirm(`Excluir “${f.nome}” e todas as parcelas dele?`)) return;
  const { error } = await supabase.from("fornecedores").delete().eq("id", f.id);
  if (error) { console.error(error); return; }
  if (E.editando === f.id) limpaForm();
  await carregaFinanceiro();
}

// ---------- Formulário de fornecedor ----------
function limpaForm() {
  E.editando = null;
  $("formFornecedor").reset();
  $("forSalvar").textContent = "Cadastrar fornecedor";
  $("forCancelar").hidden = true;
}
function edita(f) {
  E.editando = f.id;
  $("forNome").value = f.nome; $("forCategoria").value = f.categoria; $("forValor").value = f.valor_total;
  $("forContato").value = f.contato ?? ""; $("forObs").value = f.observacao ?? "";
  $("forSalvar").textContent = "Salvar alterações";
  $("forCancelar").hidden = false;
  $("formFornecedor").scrollIntoView({ behavior: "smooth", block: "center" });
}

// Divide (valor - entrada) em n parcelas mensais; os centavos que sobram vão na última.
export function geraParcelas(total, n, entrada, primeiro) {
  const lista = [];
  const resto = Math.round((total - entrada) * 100);
  let inicio = primeiro;
  if (entrada > 0) { lista.push({ descricao: "Entrada", valor: entrada, vencimento: primeiro }); inicio = somaMeses(primeiro, 1); }
  const base = Math.floor(resto / n);
  for (let i = 0; i < n; i++) {
    const cent = i === n - 1 ? resto - base * (n - 1) : base;
    lista.push({ descricao: `Parcela ${i + 1}/${n}`, valor: cent / 100, vencimento: somaMeses(inicio, i) });
  }
  return lista;
}

export function iniciaFinanceiro() {
  $("finSalvarOrcamento").addEventListener("click", async () => {
    const v = Number($("finOrcamento").value || 0);
    const { error } = await supabase.from("financeiro_config").upsert({ id: 1, orcamento_total: v });
    if (error) { console.error(error); return; }
    E.orcamento = v; desenha();
  });
  $("finFiltroCategoria").addEventListener("change", (e) => { E.cat = e.target.value; E.mes = ""; desenha(); });
  $("finBusca").addEventListener("input", (e) => { E.busca = e.target.value.trim(); desenha(); });
  $("finLimpar").addEventListener("click", () => { E.cat = ""; E.busca = ""; E.mes = ""; $("finBusca").value = ""; desenha(); });
  $("finLimparMes").addEventListener("click", () => { E.mes = ""; desenha(); });
  $("forCancelar").addEventListener("click", limpaForm);

  $("formFornecedor").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const msg = $("forMsg"); msg.textContent = "";
    const dados = {
      nome: $("forNome").value.trim(), categoria: $("forCategoria").value.trim(),
      valor_total: Number($("forValor").value || 0),
      contato: $("forContato").value.trim() || null, observacao: $("forObs").value.trim() || null,
    };
    const n = Number($("forParcelas").value || 0), entrada = Number($("forEntrada").value || 0), venc = $("forVenc").value;
    if (n && !venc) { msg.textContent = "Informe o 1º vencimento para gerar as parcelas."; return; }
    if (entrada > dados.valor_total) { msg.textContent = "A entrada não pode ser maior que o valor total."; return; }
    let id = E.editando;
    if (id) {
      const { error } = await supabase.from("fornecedores").update(dados).eq("id", id);
      if (error) { console.error(error); msg.textContent = "Não consegui salvar."; return; }
    } else {
      const { data, error } = await supabase.from("fornecedores").insert(dados).select("id").single();
      if (error) { console.error(error); msg.textContent = "Não consegui cadastrar."; return; }
      id = data.id;
    }
    if (n) {
      const novas = geraParcelas(dados.valor_total, n, entrada, venc).map((p) => ({ ...p, fornecedor_id: id }));
      const { error } = await supabase.from("parcelas").insert(novas);
      if (error) { console.error(error); msg.textContent = "Fornecedor salvo, mas não consegui gerar as parcelas."; }
    }
    limpaForm();
    await carregaFinanceiro();
  });
}
