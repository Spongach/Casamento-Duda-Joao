// Edge Function "gerir-usuarios"
//
// Roda no servidor do Supabase (Deno). É o ÚNICO lugar com a chave de administrador
// (service role), que nunca pode ir pro navegador. O painel dos noivos chama esta função
// para criar/desativar/excluir padrinhos e trocar a senha deles.
//
// Segurança: toda chamada confere, no servidor, se quem está chamando é do casal
// (perfis.papel = 'casal' e ativo). Padrinhos e visitantes recebem erro.
// A função só mexe em perfis de padrinhos; nunca nos do casal.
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
const emailOk = (s: string) => s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const senhaOk = (s: unknown): s is string => typeof s === "string" && s.length >= 8 && s.length <= 72;

function traduz(msg?: string): string {
  if (!msg) return "Erro desconhecido.";
  if (/already|registered|exists/i.test(msg)) return "Já existe um usuário com esse e-mail.";
  if (/password/i.test(msg)) return "Senha inválida ou fraca demais.";
  return msg;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return falha("Método não permitido.");

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1) Quem está chamando? (o token vem no cabeçalho Authorization)
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: sessao } = await admin.auth.getUser(token);
  const quem = sessao?.user;
  if (!quem) return falha("Sessão inválida. Entre de novo.");

  // 2) É do casal, e está ativo?
  const { data: perfilQuem } = await admin.from("perfis").select("papel, ativo").eq("id", quem.id).maybeSingle();
  if (!perfilQuem || perfilQuem.papel !== "casal" || !perfilQuem.ativo) return falha("Só os noivos podem fazer isso.");

  // 3) O que foi pedido?
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return falha("Pedido inválido.");
  }

  // Só deixa mexer em padrinhos (nunca nos noivos)
  async function padrinho(id: unknown) {
    if (typeof id !== "string" || !UUID.test(id)) return null;
    const { data } = await admin.from("perfis").select("id, papel").eq("id", id).maybeSingle();
    return data && data.papel === "padrinho" ? data : null;
  }

  switch (b.acao) {
    case "criar": {
      const nome = String(b.nome ?? "").trim();
      const email = String(b.email ?? "").trim().toLowerCase();
      if (!nome || nome.length > 80) return falha("Informe o nome (até 80 letras).");
      if (!emailOk(email)) return falha("E-mail inválido.");
      if (!senhaOk(b.senha)) return falha("A senha precisa ter de 8 a 72 caracteres.");

      const { data: criado, error: e1 } = await admin.auth.admin.createUser({
        email,
        password: b.senha,
        email_confirm: true,
        user_metadata: { nome },
      });
      if (e1 || !criado?.user) return falha(traduz(e1?.message));

      const { error: e2 } = await admin.from("perfis").insert({ id: criado.user.id, email, nome, papel: "padrinho" });
      if (e2) {
        await admin.auth.admin.deleteUser(criado.user.id); // desfaz, pra não sobrar usuário sem perfil
        return falha("Não foi possível salvar o perfil: " + e2.message);
      }
      return json({ ok: true, id: criado.user.id });
    }

    case "definir_ativo": {
      const alvo = await padrinho(b.id);
      if (!alvo) return falha("Padrinho não encontrado.");
      const ativo = b.ativo === true;
      // O perfil.ativo = false já corta o acesso aos dados na hora (as policies conferem isso).
      // O "ban" impede também novos logins.
      const { error: e1 } = await admin.auth.admin.updateUserById(alvo.id, { ban_duration: ativo ? "none" : "876000h" });
      if (e1) return falha(traduz(e1.message));
      const { error: e2 } = await admin.from("perfis").update({ ativo }).eq("id", alvo.id);
      if (e2) return falha(e2.message);
      return json({ ok: true });
    }

    case "redefinir_senha": {
      const alvo = await padrinho(b.id);
      if (!alvo) return falha("Padrinho não encontrado.");
      if (!senhaOk(b.senha)) return falha("A senha precisa ter de 8 a 72 caracteres.");
      const { error } = await admin.auth.admin.updateUserById(alvo.id, { password: b.senha });
      if (error) return falha(traduz(error.message));
      return json({ ok: true });
    }

    case "excluir": {
      const alvo = await padrinho(b.id);
      if (!alvo) return falha("Padrinho não encontrado.");
      const { error } = await admin.auth.admin.deleteUser(alvo.id); // o perfil some junto (on delete cascade)
      if (error) return falha(traduz(error.message));
      return json({ ok: true });
    }

    default:
      return falha("Ação desconhecida.");
  }
});
