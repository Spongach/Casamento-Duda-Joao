// Login compartilhado pelas duas áreas restritas:
//   /admin/      -> papel "casal"
//   /padrinhos/  -> papel "padrinho"
// O papel de cada pessoa vem da tabela `perfis` (criada em supabase/schema.sql).
// A proteção de verdade é a RLS no servidor; esta checagem só decide o que a tela mostra.
import { supabase, supabaseConfigurado } from "./supabase.js";
import { $ } from "./site.js";

const PORTA_ERRADA = {
  casal: "Esta área é só dos noivos. Padrinhos e madrinhas: usem a Área dos padrinhos.",
  padrinho: "Esta área é dos padrinhos e madrinhas. Noivos: usem a Área dos noivos.",
};

// Espera no HTML: #telaLogin, #formLogin, #loginEmail, #loginSenha, #loginErro, #telaPainel, #btnSair
// paraEmail: transforma o que foi digitado no login no e-mail do Supabase (padrinhos entram com usuário)
export function iniciaAcesso({ papel, aoEntrar, paraEmail = (v) => v.trim(), erroLogin = "E-mail ou senha incorretos." }) {
  const erro = (msg) => { $("loginErro").textContent = msg; };

  if (!supabaseConfigurado) return erro("Preencha SUPABASE_URL e SUPABASE_ANON_KEY em config.js.");
  if (!supabase) return erro("Não foi possível carregar o Supabase (confira sua internet).");

  let aberto = false;
  async function abre() {
    if (aberto) return;
    const { data: sessao } = await supabase.auth.getSession();
    if (!sessao.session) return;

    const { data: perfil, error } = await supabase
      .from("perfis")
      .select("id, nome, email, papel, ativo")
      .eq("id", sessao.session.user.id)
      .maybeSingle();

    if (error || !perfil || !perfil.ativo) {
      await supabase.auth.signOut();
      return erro("Este usuário não tem acesso. Fale com os noivos.");
    }
    if (perfil.papel !== papel) {
      await supabase.auth.signOut();
      return erro(PORTA_ERRADA[papel]);
    }

    aberto = true;
    $("telaLogin").hidden = true;
    $("telaPainel").hidden = false;
    await aoEntrar(perfil);
  }

  $("formLogin").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    erro("");
    const botao = ev.submitter ?? ev.target.querySelector("button[type=submit]");
    botao.disabled = true;
    const { error } = await supabase.auth.signInWithPassword({
      email: paraEmail($("loginEmail").value),
      password: $("loginSenha").value,
    });
    botao.disabled = false;
    if (error) return erro(erroLogin);
    await abre();
  });

  $("btnSair").addEventListener("click", async () => {
    await supabase.auth.signOut();
    location.reload();
  });

  abre(); // sessão que já estava aberta
}

// Formulário "trocar minha senha". Espera: #formSenha, #senhaNova, #senhaNova2, #senhaMsg
export function iniciaTrocaSenha() {
  const form = $("formSenha");
  if (!form) return;
  const msg = (texto, ok = false) => {
    $("senhaMsg").textContent = texto;
    $("senhaMsg").className = ok ? "sucesso" : "erro";
  };

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!supabase) return;
    const nova = $("senhaNova").value;
    if (nova.length < 8) return msg("A senha precisa ter pelo menos 8 caracteres.");
    if (nova !== $("senhaNova2").value) return msg("As duas senhas não são iguais.");

    const { error } = await supabase.auth.updateUser({ password: nova });
    if (error) {
      return msg(/different|same/i.test(error.message)
        ? "A nova senha precisa ser diferente da atual."
        : "Não foi possível trocar a senha. Saia, entre de novo e tente outra vez.");
    }
    form.reset();
    msg("Senha alterada!", true);
  });
}

// Senha aleatória sem caracteres confusos (sem 0/O, 1/l/I)
export function geraSenha(tamanho = 12) {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const sorteio = crypto.getRandomValues(new Uint32Array(tamanho));
  return Array.from(sorteio, (n) => letras[n % letras.length]).join("");
}
