// ---------- Usuário dos padrinhos (login sem e-mail) ----------
// O Supabase só guarda login em formato de e-mail. Então "anaecarlos" vira
// "anaecarlos@padrinhos.invalid" por baixo dos panos, e ninguém vê isso na tela.
// ".invalid" é um final reservado, que nunca existe: nenhum e-mail sai pra esse endereço.
const FINAL = "@padrinhos.invalid";

// "Ana e Carlos" -> "anaecarlos" (sem acento, espaço nem maiúscula)
export const limpaUsuario = (texto) =>
  String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9._-]/g, "");

export const usuarioOk = (usuario) => /^[a-z0-9]([a-z0-9._-]{1,28})[a-z0-9]$/.test(usuario) && !usuario.includes("..");

// O que a pessoa digitou no login -> e-mail do Supabase. Acessos antigos, criados com e-mail, continuam valendo.
export const loginDoUsuario = (digitado) => (digitado.includes("@") ? digitado.trim() : limpaUsuario(digitado) + FINAL);

// E-mail do Supabase -> o que aparece na tela
export const usuarioDoLogin = (email) => (email.endsWith(FINAL) ? email.slice(0, -FINAL.length) : email);
