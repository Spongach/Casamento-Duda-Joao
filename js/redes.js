// Normaliza o que a pessoa digitou numa rede social antes de salvar.
// Aceita "@usuario", "usuario", "instagram.com/usuario" ou o link inteiro.
// Devolve: null (vazio), o texto limpo ("@usuario" ou "https://..."), ou false (inválido).
export function limpaRede(tipo, valor) {
  let v = String(valor ?? "").trim();
  if (!v) return null;
  if (/^(www\.)?[a-z]+\.com\//i.test(v)) v = `https://${v}`;
  v = v.replace(/^http:\/\//i, "https://");
  if (/^https:\/\/\S+$/i.test(v)) return v;
  const user = v.replace(/^@/, "");
  if (/^[a-z0-9._]{1,60}$/i.test(user)) return `@${user}`;
  return false;
}
