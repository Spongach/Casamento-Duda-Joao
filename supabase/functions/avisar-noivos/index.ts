// Edge Function "avisar-noivos"
//
// Manda um e-mail bonito pros noivos quando:
//   - alguém responde o RSVP (confirmando ou não), e
//   - chega um recado novo no mural (que ainda vai ser aprovado no painel).
//
// Quem chama: o próprio banco (gatilhos "avisar_noivos_*" do schema.sql), com
// { tabela: "rsvps" | "recados", id: "<uuid>" }. A função NÃO confia em mais nada
// do pedido: busca a linha no banco com a chave de servidor, só avisa se ela foi
// criada há poucos minutos e marca em avisos_enviados (cada resposta gera 1 aviso só).
// Por isso ela pode ficar com "Verify JWT" desligado sem risco de virar spam.
//
// O painel também chama com { acao: "teste" } (botão "Enviar e-mail de teste");
// aí a função confere, como a gerir-usuarios, se quem chamou é do casal.
//
// Envio pelo Brevo (grátis, 300 e-mails/dia, não precisa de domínio próprio).
// Secrets (Supabase > Edge Functions > Secrets), NUNCA no repositório:
//   BREVO_API_KEY    chave de API do Brevo
//   EMAIL_REMETENTE  e-mail confirmado como remetente no Brevo
//   SITE_URL         (opcional) endereço do site, para o botão do e-mail
//
// Respostas: sempre HTTP 200 com { ok: true, ... } ou { ok: false, erro: "mensagem" }.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status: 200, headers: { ...CORS, "Content-Type": "application/json" } });
const falha = (erro: string) => json({ ok: false, erro });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JANELA_MIN = 15;        // só avisa de respostas criadas nos últimos 15 minutos
const MAX_POR_HORA = 60;      // freio extra: no máximo 60 avisos por hora
const NOMES = "Maria & João";
const SITE = (Deno.env.get("SITE_URL") || "https://spongach.github.io/Casamento-Duda-Joao/").replace(/\/?$/, "/");

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------- Visual do e-mail (bordô + creme, como o site) ----------
const C = { bordo: "#6b1622", marsala: "#8a2b38", creme: "#f6eedf", papel: "#fffaf0", borda: "#c08a90", texto: "#3b2a24", suave: "#7a5a52" };
const SERIFA = "Georgia, 'Times New Roman', serif";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const quebras = (s: string) => esc(s).replace(/\r?\n/g, "<br>");

const paragrafo = (html: string) =>
  `<p style="margin:0 0 16px;font-family:${SERIFA};font-size:17px;line-height:1.6;color:${C.texto};">${html}</p>`;

const citacao = (html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr>
     <td style="border-left:3px solid ${C.borda};background:${C.papel};padding:14px 18px;font-family:${SERIFA};font-size:17px;font-style:italic;line-height:1.6;color:${C.texto};">${html}</td>
   </tr></table>`;

const detalhe = (rotulo: string, valorHtml: string) =>
  `<tr>
     <td style="padding:6px 12px 6px 0;font-family:${SERIFA};font-size:13px;letter-spacing:1px;text-transform:uppercase;color:${C.suave};vertical-align:top;white-space:nowrap;">${esc(rotulo)}</td>
     <td style="padding:6px 0;font-family:${SERIFA};font-size:16px;color:${C.texto};vertical-align:top;">${valorHtml}</td>
   </tr>`;
const detalhes = (linhas: string[]) =>
  linhas.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-top:1px solid ${C.borda};border-bottom:1px solid ${C.borda};width:100%;">${linhas.join("")}</table>`
    : "";

function moldura({ preheader, titulo, corpo, botao }: { preheader: string; titulo: string; corpo: string; botao?: { texto: string; url: string } }) {
  const btn = botao
    ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:8px auto 4px;"><tr>
         <td style="background:${C.bordo};border-radius:3px;">
           <a href="${esc(botao.url)}" style="display:inline-block;padding:12px 28px;font-family:${SERIFA};font-size:14px;letter-spacing:2px;text-transform:uppercase;color:${C.creme};text-decoration:none;">${esc(botao.texto)}</a>
         </td></tr></table>`
    : "";
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:${C.bordo};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bordo};">
  <tr><td align="center" style="padding:32px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td align="center" style="padding:0 0 18px;font-family:${SERIFA};font-size:30px;letter-spacing:2px;color:${C.creme};">${esc(NOMES)}</td></tr>
      <tr><td style="background:${C.creme};border:1px solid ${C.borda};border-radius:4px;padding:6px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.borda};border-radius:2px;">
          <tr><td style="padding:34px 32px 30px;">
            <p style="margin:0 0 6px;text-align:center;font-family:${SERIFA};font-size:12px;letter-spacing:4px;text-transform:uppercase;color:${C.marsala};">Nosso casamento</p>
            <h1 style="margin:0 0 8px;text-align:center;font-family:${SERIFA};font-size:26px;font-weight:normal;line-height:1.3;color:${C.bordo};">${esc(titulo)}</h1>
            <p style="margin:0 auto 26px;width:120px;border-top:1px solid ${C.borda};font-size:0;line-height:0;">&nbsp;</p>
            ${corpo}
            ${btn}
          </td></tr>
        </table>
      </td></tr>
      <tr><td align="center" style="padding:18px 12px 0;font-family:${SERIFA};font-size:13px;line-height:1.6;color:${C.creme};opacity:.85;">
        10 de outubro de 2027 &middot; 15h30<br>
        Este aviso foi enviado pelo site do casamento. Para parar de receber, desligue na aba Avisos do painel.
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

// ---------- Montagem de cada tipo de aviso ----------
type Email = { assunto: string; html: string };

async function totalConfirmados(): Promise<number | null> {
  const { data, error } = await admin.from("rsvps").select("acompanhantes").eq("vai", true);
  if (error || !data) return null;
  return data.reduce((soma, r) => soma + 1 + (Array.isArray(r.acompanhantes) ? r.acompanhantes.length : 0), 0);
}

async function emailRsvp(r: Record<string, any>): Promise<Email> {
  const nome = String(r.nome ?? "").trim();
  const acomp: string[] = Array.isArray(r.acompanhantes) ? r.acompanhantes.map(String) : [];
  const painel = { texto: "Ver no painel", url: `${SITE}admin/` };

  if (!r.vai) {
    const corpo =
      paragrafo(`<b>${esc(nome)}</b> respondeu ao convite de vocês. Infelizmente não vai poder estar presente no grande dia, mas fez questão de avisar, e esse cuidado também é uma forma de carinho.`) +
      (r.recado ? paragrafo("E deixou estas palavras:") + citacao(quebras(r.recado)) : "") +
      paragrafo("A resposta já está guardada na aba Confirmados do painel.");
    return {
      assunto: `${nome} respondeu ao convite`,
      html: moldura({ preheader: `${nome} não vai poder ir, mas mandou um recado com carinho.`, titulo: "Uma resposta chegou", corpo, botao: painel }),
    };
  }

  const total = await totalConfirmados();
  const linhas: string[] = [];
  if (acomp.length) linhas.push(detalhe(acomp.length === 1 ? "Acompanhante" : "Acompanhantes", acomp.map(esc).join("<br>")));
  if (r.restricao) linhas.push(detalhe("Restrição", quebras(r.restricao)));
  const pessoas = 1 + acomp.length;

  const corpo =
    paragrafo(`Que alegria! <b>${esc(nome)}</b> confirmou presença para celebrar com vocês no dia 10 de outubro${
      acomp.length ? `, ${pessoas === 2 ? "com mais uma pessoa" : `com mais ${acomp.length} pessoas`}` : ""
    }.`) +
    detalhes(linhas) +
    (r.recado ? paragrafo("Junto com a confirmação, veio este recado:") + citacao(quebras(r.recado)) : "") +
    (total ? paragrafo(`Com essa resposta, já são <b>${total} ${total === 1 ? "pessoa confirmada" : "pessoas confirmadas"}</b> para o grande dia.`) : "");

  return {
    assunto: `${nome} confirmou presença no nosso casamento`,
    html: moldura({ preheader: `Mais ${pessoas === 1 ? "uma pessoa" : `${pessoas} pessoas`} para celebrar com vocês.`, titulo: "Presença confirmada", corpo, botao: painel }),
  };
}

function emailRecado(r: Record<string, any>): Email {
  const nome = String(r.nome ?? "").trim();
  const corpo =
    paragrafo(`<b>${esc(nome)}</b> deixou um recado no mural de vocês:`) +
    citacao(quebras(r.mensagem ?? "")) +
    paragrafo("Ele está esperando a aprovação de vocês na aba Recados do painel. Depois de aprovado, aparece para todos no mural do site.");
  return {
    assunto: `Novo recado de ${nome} no mural`,
    html: moldura({ preheader: String(r.mensagem ?? "").slice(0, 90), titulo: "Um recado para vocês", corpo, botao: { texto: "Ler e aprovar", url: `${SITE}admin/` } }),
  };
}

function emailTeste(): Email {
  const corpo =
    paragrafo("Se este e-mail chegou, os avisos do site estão funcionando.") +
    paragrafo("A partir de agora, cada confirmação de presença e cada recado novo no mural chega aqui, para vocês acompanharem tudo de perto, sem precisar abrir o painel toda hora.") +
    paragrafo("Com carinho, o site de vocês.");
  return { assunto: "Teste: avisos do site do casamento", html: moldura({ preheader: "Os avisos por e-mail estão funcionando.", titulo: "Tudo certo por aqui", corpo, botao: { texto: "Abrir o site", url: SITE } }) };
}

// ---------- Envio (Brevo) ----------
async function envia(destinos: { nome: string; email: string }[], { assunto, html }: Email): Promise<string | null> {
  const chave = Deno.env.get("BREVO_API_KEY");
  const remetente = Deno.env.get("EMAIL_REMETENTE");
  if (!chave || !remetente) return "Faltam os secrets BREVO_API_KEY e/ou EMAIL_REMETENTE no Supabase.";

  const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": chave, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: `Site ${NOMES}`, email: remetente },
      to: destinos.map((d) => ({ email: d.email, name: d.nome })),
      subject: assunto,
      htmlContent: html,
    }),
  });
  if (resp.ok) return null;
  const txt = await resp.text().catch(() => "");
  console.error("Brevo recusou:", resp.status, txt);
  if (resp.status === 401) return "O Brevo recusou a chave (BREVO_API_KEY errada?).";
  if (/sender/i.test(txt)) return "O Brevo não aceitou o remetente. Confirme o EMAIL_REMETENTE em Senders no Brevo.";
  return `O Brevo recusou o envio (código ${resp.status}).`;
}

async function destinatarios(tipo: "rsvp" | "recados" | "todos") {
  let q = admin.from("avisos_emails").select("nome, email").eq("ativo", true);
  if (tipo !== "todos") q = q.eq(tipo, true);
  const { data } = await q;
  return data ?? [];
}

// ---------- Entrada ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return falha("Método não permitido.");

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return falha("Pedido inválido.");
  }

  // Botão de teste do painel: só o casal
  if (b.acao === "teste") {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: sessao } = await admin.auth.getUser(token);
    if (!sessao?.user) return falha("Sessão inválida. Entre de novo.");
    const { data: p } = await admin.from("perfis").select("papel, ativo").eq("id", sessao.user.id).maybeSingle();
    if (!p || p.papel !== "casal" || !p.ativo) return falha("Só os noivos podem fazer isso.");

    const para = await destinatarios("todos");
    if (!para.length) return falha("Cadastre pelo menos um e-mail ativo antes de testar.");
    const erro = await envia(para, emailTeste());
    return erro ? falha(erro) : json({ ok: true, enviados: para.length });
  }

  // Aviso disparado pelo banco
  const tabela = b.tabela;
  const id = b.id;
  if ((tabela !== "rsvps" && tabela !== "recados") || typeof id !== "string" || !UUID.test(id)) return falha("Pedido inválido.");

  const { data: linha } = await admin.from(tabela).select("*").eq("id", id).maybeSingle();
  if (!linha) return falha("Registro não encontrado.");
  if (Date.now() - new Date(linha.created_at).getTime() > JANELA_MIN * 60_000) return json({ ok: true, ignorado: "antigo" });

  const umaHora = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await admin.from("avisos_enviados").select("*", { count: "exact", head: true }).gt("enviado_em", umaHora);
  if ((count ?? 0) >= MAX_POR_HORA) return json({ ok: true, ignorado: "limite por hora" });

  // Marca antes de enviar: se já existia, outro pedido já avisou desse registro
  const { error: dup } = await admin.from("avisos_enviados").insert({ tabela, registro_id: id });
  if (dup) return json({ ok: true, ignorado: "já avisado" });

  const para = await destinatarios(tabela === "rsvps" ? "rsvp" : "recados");
  if (!para.length) return json({ ok: true, ignorado: "ninguém cadastrado" });

  const email = tabela === "rsvps" ? await emailRsvp(linha) : emailRecado(linha);
  const erro = await envia(para, email);
  return erro ? falha(erro) : json({ ok: true, enviados: para.length });
});
