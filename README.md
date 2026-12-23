# Site do nosso casamento

HTML/CSS/JS puro, sem build. Publicação via GitHub Pages. Backend (login + dados) no Supabase.

## Estrutura

```
index.html          Casamento (capa, contador, local, caixinhas, traje)
historia.html       Nossa história (linha do tempo)
homenagens.html     Time do casamento (padrinhos, pais, avós)
guia.html           Guia da cidade
presentes.html      Lista de presentes (vem do painel dos noivos)
mural.html          Mural de recados (com aprovação)
rsvp.html           Confirmação de presença (fecha sozinha na data limite; o banco também recusa depois dela)
404.html            Página "não encontrada" (o GitHub Pages usa sozinho em qualquer link errado)
site.webmanifest    Nome e ícone quando o convidado salva o site na tela inicial do celular
favicon.ico         Ícone da aba (monograma MJ); os outros tamanhos ficam em assets/icones-site/
assets/casamento.ics Evento pro botão "Adicionar à agenda" (iPhone/Outlook): mudou a data? mude aqui também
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
js/padrinhos.js     lógica da área dos padrinhos (só leitura)
js/usuario-padrinho.js  transforma o usuário dos padrinhos no login do Supabase
js/geral-padrinhos-admin.js  painel: localização e almoço, iguais pra todos os padrinhos
js/config-padrinho-admin.js  painel: configuração de cada casal (fotos, texto, orientações, acesso)
js/time-admin.js    painel: aba Time do casamento (pais e avós; padrinhos vêm dos acessos)
js/supabase.js      cliente Supabase
js/qrcode-admin.js  aba "QR Code" do painel (cartão do convite + PNG/SVG pra gráfica)
js/vendor/qrcode.mjs gerador de QR Code (qrcode-generator, licença MIT), sem depender de CDN
supabase/schema.sql tabelas + segurança (RLS) — pode rodar quantas vezes quiser
supabase/functions/gerir-usuarios/index.ts   função de servidor que cria/gerencia padrinhos
supabase/functions/avisar-noivos/index.ts    função de servidor que manda e-mail aos noivos (RSVP e recados)
assets/             fotos (local.jpg, homenagens/...)
```

## Como funcionam os acessos

Cada pessoa que faz login tem um **papel** na tabela `perfis`:

| Papel      | Entra em       | O que pode                                                                 |
|------------|----------------|----------------------------------------------------------------------------|
| `casal`    | `/admin/`      | Tudo: gerir padrinhos, orientações, presentes, RSVP, recados, achados      |
| `padrinho` | `/padrinhos/`  | Só ver: fotos, texto e orientações que os noivos colocaram pra eles, orientações gerais e como aparecem no site. Só preenchem o e-mail de contato, uma vez |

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
9. **Avisos por e-mail** (opcional): veja a seção "Avisos por e-mail" abaixo.

## Avisos por e-mail

A cada RSVP e a cada recado novo no mural, os noivos recebem um e-mail no estilo do site.
Como funciona: o banco (gatilhos `avisar_noivos_*` do `schema.sql`) chama a Edge Function `avisar-noivos`,
que busca a resposta no banco e envia pelo **Brevo** (grátis, 300 e-mails/dia, não precisa de domínio próprio).
Quem recebe é cadastrado no painel, aba **Avisos** (os e-mails ficam só no banco, nunca no repositório).

1. Criar conta grátis em brevo.com. Em **Senders, Domains & Dedicated IPs > Senders**, adicionar o e-mail
   que vai aparecer como remetente e confirmar o código que chega nele.
2. No Brevo, **SMTP & API > API Keys > Generate a new API key**. Copiar a chave.
3. No Supabase, **Edge Functions > Secrets**, criar:
   - `BREVO_API_KEY` = a chave do passo 2
   - `EMAIL_REMETENTE` = o e-mail confirmado no passo 1
4. **Edge Functions > Deploy a new function > Via Editor**, nome exato `avisar-noivos`, colar
   `supabase/functions/avisar-noivos/index.ts` e publicar. Depois, nos detalhes da função,
   **desligar "Verify JWT"** (quem chama é o próprio banco, sem login; a função se protege sozinha:
   só avisa de respostas reais criadas há menos de 15 minutos, uma vez cada).
5. Rodar o `schema.sql` de novo (cria as tabelas `avisos_emails`/`avisos_enviados` e os gatilhos).
6. Painel > **Avisos**: cadastrar os e-mails e clicar em **Enviar e-mail de teste**.

Se o aviso falhar, a confirmação do convidado é salva normalmente. Erros aparecem em
**Edge Functions > avisar-noivos > Logs**.

## Fluxos

- **Padrinhos**: painel > Padrinhos > preencher nome (casal ou pessoa), usuário e senha (ou "Gerar senha") > Criar acesso.
  Aparece uma mensagem pronta com link, usuário e senha: é só copiar e mandar (um acesso por casal).
  No primeiro acesso a área pede um **e-mail de contato** (obrigatório), que aparece na lista e na Configuração.
  O Supabase guarda o usuário como `usuario@padrinhos.invalid` (`js/usuario-padrinho.js`); ninguém vê isso na tela.
  Na lista, o botão **Configuração** abre tudo daquele casal: fotos, texto e orientações (privados, só eles veem),
  o perfil da página Time do casamento (público) e o acesso (nova senha, desativar, excluir).
  Embaixo da lista ficam a **Localização** (começa igual à da página inicial, `content.js`) e o
  **Almoço do dia seguinte**, iguais pra todos os padrinhos.
- **Orientações para todos os padrinhos**: painel > Orientações > escrever (entra como rascunho) > Publicar.
  Só as publicadas aparecem na área dos padrinhos. A "Ordem" define a sequência (menor primeiro).
- **Time do casamento**: painel > Time do casamento. Pais e avós são cadastrados ali (foto, nome, quem é, texto, ordem).
  Os padrinhos entram sozinhos: cada acesso criado já aparece na página só com o nome (gatilho `padrinho_entra_no_time`);
  "Foto e texto" completa o cartão e "Esconder" tira do site. Grupo sem ninguém não aparece na página.
- **Galeria de fotos**: painel > Galeria > escolher a seção > selecionar as fotos (várias de uma vez) > Enviar.
  O navegador reduz cada foto (1600 px + miniatura de 600 px) antes de subir pro Storage do Supabase
  (bucket `galeria`, criado pelo `schema.sql`). Na lista dá pra pôr legenda, mudar a ordem, ocultar e excluir.
  As seções (jantar de noivado, chá de panela...) ficam em "Seções da galeria", no fim da aba.
  Clicar numa foto do site amplia; setas do teclado navegam.
- **Presentes**: painel > Presentes > preencher nome, preço, imagem (URL), cor desejada, links de sites
  (use seus links de afiliado), lojas físicas e, se quiser, uma "dica dos noivos". Ao cadastrar, o presente já
  entra na lista pública (desmarque "Publicar" para guardar como rascunho). O painel mostra todos, com a marcação
  "Na lista" ou "Oculto". No site, o card mostra foto, nome e preço; o botão **Presentear** abre links, lojas e cor.
  A aba discreta **"Pra acertar em cheio"** traz o texto geral (`presentes.evitar` em `content.js`) e as dicas por produto.
  Há um aviso de links de afiliado na janela do Presentear.
- **Financeiro** (só noivos): painel > Financeiro. Defina o orçamento, cadastre fornecedores (categoria, valor,
  contato) e, se quiser, gere as parcelas (nº de parcelas, entrada e 1º vencimento). Os cards e gráficos mostram
  contratado, pago, a pagar, atrasado e sobra do orçamento. Clique numa categoria ou num mês para filtrar;
  "Marcar pago" nas parcelas atualiza tudo. Dados protegidos por RLS: nem padrinhos nem convidados leem.
- **Convidados** (só noivos): painel > Convidados. Importe a lista que vocês já têm: na planilha, copie as colunas
  Nome, Grupo e Telefone e cole na caixa "Importar" (ou escolha um .csv). Nomes repetidos são pulados.
  Cada convidado mostra se **confirmou**, **não vai** ou está **sem resposta**, cruzando o nome com as respostas do RSVP
  (ignora acentos e maiúsculas; "Maria Silva" também bate com "Maria de Souza Silva"). Dá pra marcar "convite enviado",
  filtrar por grupo/situação e exportar CSV. Quem confirmou no site mas não bateu com ninguém aparece em
  "Confirmaram mas não estão na lista". A lista de **Confirmados** continua igual.
- **Daminhas e pajens**: na mesma aba, embaixo. Nome, idade, função (alianças, pétalas...), responsável, contato,
  roupa e ordem de entrada (a lista segue essa ordem).
- RSVP: convidado preenche em rsvp.html (prazo 10/09/2027 23:59) → painel > Confirmados (lista de quem vai, busca, quem não vai, exportar CSV; atualiza sozinha).
- Recados: convidado envia → painel > Recados > Aprovar → aparece no mural.
- Pós-casamento: em `content.js` troque `fase: "antes"` por `fase: "depois"`.
  Sai contador/RSVP/presentes/guia; entram agradecimento, fotos e achados e perdidos.

## Ordem alfabética

Presentes, lista de padrinhos, guia e achados são ordenados em A–Z automaticamente (função `ordena` em `js/site.js`).
Pais e avós seguem a ordem escolhida no painel. Menu, linha do tempo e seções da galeria seguem a ordem lógica de propósito.

## Atualizou o código? Rode o schema de novo

Sempre que o `supabase/schema.sql` mudar, cole ele inteiro no SQL Editor e rode (é seguro repetir).
Esta versão adiciona a tabela `time_casamento` e o gatilho que coloca cada acesso de padrinhos na página Time do casamento.

## Segurança

- A proteção real é a RLS do Supabase (`schema.sql`), não esconder as páginas `/admin/` e `/padrinhos/`.
- Convidados só conseguem: enviar RSVP, enviar recado (pendente), ler o que foi publicado.
- Cada casal de padrinhos só lê a própria área (tabela `padrinhos_area` e pasta própria no bucket privado `padrinhos-area`),
  as orientações publicadas e o próprio perfil; não leem RSVP, ideias nem nada dos noivos.
- Ninguém altera `perfis` pelo navegador: só o SQL Editor e a função `gerir-usuarios`, que confere no servidor
  se quem chama é do casal e só mexe em padrinhos (nunca nos noivos).
- RSVP e recados: o banco só aceita acompanhantes como lista de nomes (até 10, até 100 letras cada), ignora a data
  enviada pelo visitante e trava acima de 30 envios por minuto (freio anti-robô).
- O `PLANILHA_URL` fica no `config.js`, que é público. Deixe a planilha no Google com acesso **Restrito**
  (só os e-mails dos noivos), nunca "qualquer pessoa com o link".
- A anon key no front é pública por design. A chave de administrador (service role) nunca vai pro front nem pro repositório.
- Os e-mails que recebem avisos ficam só na tabela `avisos_emails` (só o casal lê). A chave do Brevo fica nos Secrets do Supabase.
- Em computador compartilhado, use "Sair": o navegador guarda uma sessão por vez (padrinho e noivos não ficam logados juntos).
