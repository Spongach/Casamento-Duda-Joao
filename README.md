# Site do nosso casamento

HTML/CSS/JS puro, sem build. Publicação via GitHub Pages. Backend (login + dados) no Supabase.

## Estrutura

```
index.html          Casamento (capa, contador, local, caixinhas, traje)
historia.html       Nossa história (linha do tempo)
homenagens.html     Padrinhos, pais, avós
guia.html           Guia da cidade
presentes.html      Lista de presentes (vem do painel dos noivos)
mural.html          Mural de recados (com aprovação)
rsvp.html           Confirmação de presença (fecha sozinha na data limite)
galeria.html        Galeria de fotos: jantar de noivado e, mais abaixo, chá de panela (página única)
fotos.html          Pós-festa: álbum + QR Code
achados.html        Pós-festa: achados e perdidos
admin/index.html    ÁREA DOS NOIVOS: login + gestão (padrinhos, orientações, presentes, RSVP...)
padrinhos/index.html ÁREA DOS PADRINHOS: login próprio de cada padrinho/madrinha

content.js          TODOS os textos (placeholders [ASSIM]) + fase "antes"/"depois"
config.js           chaves do Supabase e link da planilha
css/style.css       visual (cores no :root)
css/admin.css       visual das áreas restritas
js/site.js          menu, rodapé e helpers compartilhados
js/auth.js          login compartilhado (checa o papel: casal ou padrinho), troca de senha
js/pages/*.js       lógica de cada página
js/admin.js         lógica da área dos noivos
js/padrinhos.js     lógica da área dos padrinhos
js/supabase.js      cliente Supabase
supabase/schema.sql tabelas + segurança (RLS) — pode rodar quantas vezes quiser
supabase/functions/gerir-usuarios/index.ts   função de servidor que cria/gerencia padrinhos
assets/             fotos (local.jpg, homenagens/...)
```

## Como funcionam os acessos

Cada pessoa que faz login tem um **papel** na tabela `perfis`:

| Papel      | Entra em       | O que pode                                                                 |
|------------|----------------|----------------------------------------------------------------------------|
| `casal`    | `/admin/`      | Tudo: gerir padrinhos, orientações, presentes, RSVP, recados, achados      |
| `padrinho` | `/padrinhos/`  | Só ler as orientações publicadas e trocar a própria senha                  |

- Quem tenta entrar na porta errada é barrado (e a sessão é encerrada).
- No menu do site há "Acesso" > "Área dos padrinhos" / "Área dos noivos".
- Não existe cadastro público: só os noivos criam acessos de padrinhos (aba **Padrinhos** do painel).

## Testar local (sem Supabase)

Módulos ES não funcionam abrindo o arquivo direto. Dentro da pasta:

```
python3 -m http.server 8000
```

Abra http://localhost:8000. Sem o Supabase configurado, o site funciona normalmente;
só presentes, mural e achados aparecem vazios, o RSVP avisa que não está configurado e os
logins mostram "Preencha SUPABASE_URL e SUPABASE_ANON_KEY em config.js".

## Setup do Supabase (uma vez)

1. Criar projeto em supabase.com.
2. **Authentication > Providers > Email**: desativar "Allow new users to sign up"
   (assim ninguém se cadastra sozinho).
3. **SQL Editor**: colar o `supabase/schema.sql` inteiro e rodar. (Se já tinha rodado a versão
   antiga, pode rodar de novo por cima: ele atualiza tudo e a tabela `admins` antiga deixa de ser usada.)
4. **Authentication > Users > Add user**: criar os 2 usuários dos noivos (e-mail + senha, marcando a opção
   de confirmar automaticamente).
5. **Promover os noivos**: no SQL Editor, rodar o comando abaixo trocando os e-mails.
   **Não salve os e-mails no repositório** (ele é público): cole direto no SQL Editor.

   ```sql
   insert into perfis (id, email, nome, papel)
   select id, email, split_part(email, '@', 1), 'casal'
   from auth.users
   where lower(email) in (lower('EMAIL_DO_JOAO'), lower('EMAIL_DA_NOIVA'))
   on conflict (id) do update set papel = 'casal', ativo = true;
   ```

   (O nome exibido vira a parte antes do `@`. Para mudar:
   `update perfis set nome = 'João' where email = 'EMAIL_DO_JOAO';`)
6. **Publicar a função que cria padrinhos** (`gerir-usuarios`). Ela roda no servidor porque precisa da chave de
   administrador, que nunca pode ficar no site. Duas formas:
   - Pelo painel do Supabase: **Edge Functions**, criar uma função nova pelo editor, com o nome exato
     `gerir-usuarios`, colar o conteúdo de `supabase/functions/gerir-usuarios/index.ts` e publicar.
     Deixe a verificação de JWT ligada (é o padrão).
   - Pelo terminal (com Node):
     ```
     npx supabase login
     npx supabase link --project-ref SEU_PROJECT_REF
     npx supabase functions deploy gerir-usuarios
     ```
7. **Project Settings > API**: copiar URL e anon key para `config.js`. Colocar o link da planilha em `PLANILHA_URL`.
8. Testar: http://localhost:8000/admin/ (noivos) e http://localhost:8000/padrinhos/ (padrinhos).

## Fluxos

- **Padrinhos**: painel > Padrinhos > preencher nome, e-mail e senha (ou "Gerar senha") > Criar acesso.
  Aparece uma mensagem pronta com link, e-mail e senha: é só copiar e mandar pela pessoa.
  Na lista dá pra **Desativar** (impede o acesso, reversível), **Nova senha** e **Excluir** (definitivo).
- **Orientações para os padrinhos**: painel > Orientações > escrever (entra como rascunho) > Publicar.
  Só as publicadas aparecem na área dos padrinhos. A "Ordem" define a sequência (menor primeiro).
- **Galeria de fotos**: copie as fotos para `assets/galeria/jantar-noivado/` e `assets/galeria/cha-de-panela/`
  e liste os nomes em `content.js` (bloco `galeria`), por exemplo
  `fotos: ["01.jpg", { arquivo: "02.jpg", legenda: "Brinde" }]`. As seções aparecem na ordem do arquivo
  (jantar primeiro, chá depois). Clicar numa foto amplia; setas do teclado navegam. Reduza as fotos
  (≈1600 px de largura) antes de subir, senão o site fica pesado no celular.
- Presentes: cadastra no painel (rascunho) → "Publicar" → aparece em presentes.html.
- RSVP: convidado preenche em rsvp.html → painel > Confirmações (contagem + exportar CSV).
- Recados: convidado envia → painel > Recados > Aprovar → aparece no mural.
- Pós-casamento: em `content.js` troque `fase: "antes"` por `fase: "depois"`.
  Sai contador/RSVP/presentes/guia; entram agradecimento, fotos e achados e perdidos.

## Segurança

- A proteção real é a RLS do Supabase (`schema.sql`), não esconder as páginas `/admin/` e `/padrinhos/`.
- Convidados só conseguem: enviar RSVP, enviar recado (pendente), ler o que foi publicado.
- Padrinhos só leem as orientações publicadas e o próprio perfil; não leem RSVP, ideias nem nada dos noivos.
- Ninguém altera `perfis` pelo navegador: só o SQL Editor e a função `gerir-usuarios`, que confere no servidor
  se quem chama é do casal e só mexe em padrinhos (nunca nos noivos).
- A anon key no front é pública por design. A chave de administrador (service role) nunca vai pro front nem pro repositório.
- Em computador compartilhado, use "Sair": o navegador guarda uma sessão por vez (padrinho e noivos não ficam logados juntos).
