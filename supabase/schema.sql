-- ============================================================
-- SCHEMA DO SITE DO CASAMENTO
-- Supabase: SQL Editor > New query > cole TUDO > Run.
-- Pode rodar de novo quantas vezes quiser (é idempotente).
--
-- NÃO coloque e-mails aqui: o repositório é público.
-- Quem são os noivos é definido pelo passo "promover noivos" do README
-- (rodado direto no SQL Editor, sem salvar no repositório).
-- ============================================================

-- ============ PERFIS (quem é quem no site) ============
-- Cada usuário do Supabase Auth tem uma linha aqui com o seu papel:
--   'casal'    -> acessa /admin/ (gestão completa)
--   'padrinho' -> acessa /padrinhos/ (só leitura do que o casal publicar)
-- Ninguém escreve nesta tabela pelo navegador: só o SQL Editor e a
-- Edge Function "gerir-usuarios" (que roda no servidor).
create table if not exists perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text not null check (char_length(nome) between 1 and 80),
  papel text not null check (papel in ('casal', 'padrinho')),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table perfis enable row level security;

create or replace function papel_atual() returns text
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid() and ativo
$$;

-- Mantém o nome is_admin() para as policies abaixo: agora quer dizer "é do casal".
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select papel = 'casal' from perfis where id = auth.uid() and ativo), false)
$$;

drop policy if exists "ver o proprio perfil ou admin" on perfis;
create policy "ver o proprio perfil ou admin" on perfis
  for select using (id = auth.uid() or is_admin());

-- ============ ORIENTAÇÕES (casal escreve, padrinhos leem) ============
create table if not exists orientacoes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  texto text check (char_length(texto) <= 5000),
  ordem int not null default 0,
  publicado boolean not null default false,
  created_at timestamptz not null default now()
);
alter table orientacoes enable row level security;
drop policy if exists "ver orientacoes" on orientacoes;
create policy "ver orientacoes" on orientacoes
  for select using (is_admin() or (publicado = true and papel_atual() = 'padrinho'));
drop policy if exists "admins inserem orientacoes" on orientacoes;
create policy "admins inserem orientacoes" on orientacoes
  for insert with check (is_admin());
drop policy if exists "admins editam orientacoes" on orientacoes;
create policy "admins editam orientacoes" on orientacoes
  for update using (is_admin()) with check (is_admin());
drop policy if exists "admins excluem orientacoes" on orientacoes;
create policy "admins excluem orientacoes" on orientacoes
  for delete using (is_admin());
-- Fotos das orientações (instruções, referências, fotos dos próprios padrinhos...).
-- Guarda o caminho de cada arquivo no bucket privado "orientacoes" (até 20 por orientação).
alter table orientacoes
  add column if not exists fotos text[] not null default '{}' check (cardinality(fotos) <= 20);

-- ============ PERFIL DOS PADRINHOS NO SITE (só o casal configura) ============
-- Aparece na página "Time do casamento" (homenagens.html), grupo Padrinhos.
-- Os noivos criam e editam tudo pelo painel (aba Padrinhos). O padrinho só vê
-- como ficou, na área dele (/padrinhos/). visivel/oculto_pelo_casal: aparece ou não.
-- instagram/tiktok/facebook: "@usuario" ou o link inteiro. foto: caminho no bucket "padrinhos".
create table if not exists padrinhos_site (
  id uuid primary key references perfis(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  relacao text check (relacao is null or char_length(relacao) <= 80),
  texto text check (texto is null or char_length(texto) <= 600),
  foto text check (foto is null or char_length(foto) <= 200),
  instagram text check (instagram is null or (char_length(instagram) <= 200 and instagram ~* '^(https://|@?[a-z0-9._]+$)')),
  tiktok text check (tiktok is null or (char_length(tiktok) <= 200 and tiktok ~* '^(https://|@?[a-z0-9._]+$)')),
  facebook text check (facebook is null or (char_length(facebook) <= 200 and facebook ~* '^(https://|@?[a-z0-9._]+$)')),
  outro_link text check (outro_link is null or (char_length(outro_link) <= 300 and outro_link ~* '^https://')),
  visivel boolean not null default true,
  oculto_pelo_casal boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table padrinhos_site enable row level security;

-- Visitante só vê perfil de padrinho com acesso ativo, visível e não escondido pelo casal
create or replace function padrinho_ativo(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = uid and papel = 'padrinho' and ativo)
$$;

drop policy if exists "ver perfis de padrinhos" on padrinhos_site;
create policy "ver perfis de padrinhos" on padrinhos_site
  for select using (
    is_admin() or id = auth.uid()
    or (visivel and not oculto_pelo_casal and padrinho_ativo(id))
  );
-- Políticas antigas (quando o padrinho editava o próprio perfil): removidas
drop policy if exists "padrinho cria o proprio perfil" on padrinhos_site;
drop policy if exists "padrinho edita o proprio perfil" on padrinhos_site;
drop policy if exists "casal cria perfis de padrinhos" on padrinhos_site;
create policy "casal cria perfis de padrinhos" on padrinhos_site
  for insert with check (is_admin());
drop policy if exists "casal edita perfis de padrinhos" on padrinhos_site;
create policy "casal edita perfis de padrinhos" on padrinhos_site
  for update using (is_admin()) with check (is_admin());
drop policy if exists "casal exclui perfis de padrinhos" on padrinhos_site;
create policy "casal exclui perfis de padrinhos" on padrinhos_site
  for delete using (is_admin());

-- O padrinho não consegue "desesconder" o próprio perfil: só o casal mexe nisso
create or replace function padrinhos_site_protege() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() vazio = SQL Editor/servidor (visitante nem chega aqui, a RLS barra antes)
  if auth.uid() is not null and not is_admin() then
    new.oculto_pelo_casal := coalesce(old.oculto_pelo_casal, false);
  end if;
  new.updated_at := now();
  return new;
end
$$;
drop trigger if exists protege_padrinhos_site on padrinhos_site;
create trigger protege_padrinhos_site before update on padrinhos_site for each row execute function padrinhos_site_protege();

-- ============ ÁREA DE CADA CASAL DE PADRINHOS (só o casal de noivos escreve) ============
-- Uma linha por login de padrinhos. Diferente de padrinhos_site (que os convidados
-- veem), isto é PRIVADO: só os noivos e o próprio casal de padrinhos conseguem ler.
-- fotos: caminhos no bucket privado "padrinhos-area" (<id do login>/arquivo.jpg).
create table if not exists padrinhos_area (
  id uuid primary key references perfis(id) on delete cascade,
  nome text check (nome is null or char_length(nome) between 1 and 80),
  mensagem text check (mensagem is null or char_length(mensagem) <= 3000),
  orientacoes text check (orientacoes is null or char_length(orientacoes) <= 5000),
  fotos text[] not null default '{}' check (cardinality(fotos) <= 10)
);
alter table padrinhos_area enable row level security;
drop policy if exists "noivos e o proprio casal veem a area" on padrinhos_area;
create policy "noivos e o proprio casal veem a area" on padrinhos_area
  for select using (is_admin() or (id = auth.uid() and papel_atual() = 'padrinho'));
drop policy if exists "noivos gerenciam a area dos padrinhos" on padrinhos_area;
create policy "noivos gerenciam a area dos padrinhos" on padrinhos_area
  for all using (is_admin()) with check (is_admin());

-- Todo acesso de padrinhos já entra na página Time do casamento, só com o nome. Foto, texto
-- e "esconder" ficam no painel. Usuário e e-mail NÃO são copiados: padrinhos_site é pública.
create or replace function padrinho_entra_no_time() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into padrinhos_site (id, nome) values (new.id, new.nome) on conflict (id) do nothing;
  return new;
end
$$;
drop trigger if exists padrinho_entra_no_time on perfis;
create trigger padrinho_entra_no_time after insert on perfis
  for each row when (new.papel = 'padrinho') execute function padrinho_entra_no_time();
-- Acessos criados antes deste gatilho
insert into padrinhos_site (id, nome)
select p.id, coalesce(a.nome, p.nome) from perfis p left join padrinhos_area a on a.id = p.id
where p.papel = 'padrinho'
on conflict (id) do nothing;

-- E-mail de contato que os padrinhos informam no primeiro acesso (obrigatório pra abrir a
-- área). Não é o login: eles entram com usuário e senha. É a ÚNICA coisa que o padrinho
-- grava, uma vez só. Se estiver errado, os noivos apagam no painel e a tela pede de novo.
create table if not exists padrinhos_contato (
  id uuid primary key references perfis(id) on delete cascade,
  email text not null check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')
);
alter table padrinhos_contato enable row level security;
drop policy if exists "noivos e o proprio padrinho veem o contato" on padrinhos_contato;
create policy "noivos e o proprio padrinho veem o contato" on padrinhos_contato
  for select using (is_admin() or (id = auth.uid() and papel_atual() = 'padrinho'));
drop policy if exists "padrinho informa o proprio contato" on padrinhos_contato;
create policy "padrinho informa o proprio contato" on padrinhos_contato
  for insert with check (id = auth.uid() and papel_atual() = 'padrinho');
drop policy if exists "noivos apagam contatos" on padrinhos_contato;
create policy "noivos apagam contatos" on padrinhos_contato
  for delete using (is_admin());

-- Igual pra TODOS os padrinhos: 'local' (localização do casamento) e 'almoco' (almoço do
-- dia seguinte). Só padrinhos logados e os noivos leem; só os noivos escrevem.
create table if not exists padrinhos_geral (
  chave text primary key check (chave in ('local', 'almoco')),
  quando text check (quando is null or char_length(quando) <= 120),
  nome text check (nome is null or char_length(nome) <= 120),
  endereco text check (endereco is null or char_length(endereco) <= 300),
  maps_url text check (maps_url is null or (maps_url ~* '^https://' and char_length(maps_url) <= 800)),
  texto text check (texto is null or char_length(texto) <= 3000)
);
alter table padrinhos_geral enable row level security;
drop policy if exists "noivos e padrinhos veem o geral" on padrinhos_geral;
create policy "noivos e padrinhos veem o geral" on padrinhos_geral
  for select using (is_admin() or papel_atual() = 'padrinho');
drop policy if exists "noivos gerenciam o geral" on padrinhos_geral;
create policy "noivos gerenciam o geral" on padrinhos_geral
  for all using (is_admin()) with check (is_admin());

-- ============ IDEIAS (privado do casal) ============
create table if not exists ideias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  autor text,
  created_at timestamptz not null default now()
);
alter table ideias enable row level security;
drop policy if exists "admins gerenciam ideias" on ideias;
create policy "admins gerenciam ideias" on ideias
  for all using (is_admin()) with check (is_admin());

-- ============ PRESENTES (rascunho até publicado = true) ============
create table if not exists presentes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  motivo text,
  imagem_url text,
  link_url text,
  publicado boolean not null default false,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);
-- Campos extras (rode quantas vezes quiser: só cria o que ainda não existe)
alter table presentes
  add column if not exists preco numeric(12,2) check (preco is null or preco >= 0),
  add column if not exists cor text check (cor is null or char_length(cor) <= 80),
  add column if not exists nao_gostamos text check (nao_gostamos is null or char_length(nao_gostamos) <= 400),
  add column if not exists links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 20),
  add column if not exists lojas_fisicas jsonb not null default '[]'::jsonb check (jsonb_typeof(lojas_fisicas) = 'array' and jsonb_array_length(lojas_fisicas) <= 20),
  add column if not exists preco_max numeric(12,2) check (preco_max is null or preco_max >= 0),
  add column if not exists subtitulo text check (subtitulo is null or char_length(subtitulo) <= 120),
  add column if not exists lista text not null default 'casamento' check (lista in ('casamento', 'jantar'));
-- lista = em qual página o presente aparece: 'casamento' (Presentes) ou 'jantar' (Jantar de noivado).
-- subtitulo = linha curta embaixo do nome do presente (opcional).
-- preco = valor fixo ou o mínimo da faixa; preco_max = o máximo da faixa (vazio = preço fixo).
-- links:         [{"loja": "Amazon", "url": "https://..."}]  (links de afiliados)
-- lojas_fisicas: [{"nome": "Loja X", "endereco": "Shopping Y, Anápolis"}]
-- link_url é o campo antigo (um link só): continua existindo, mas a página usa "links".
alter table presentes enable row level security;
drop policy if exists "ver presentes publicados" on presentes;
create policy "ver presentes publicados" on presentes
  for select using (publicado = true or is_admin());
drop policy if exists "admins inserem presentes" on presentes;
create policy "admins inserem presentes" on presentes
  for insert with check (is_admin());
drop policy if exists "admins editam presentes" on presentes;
create policy "admins editam presentes" on presentes
  for update using (is_admin()) with check (is_admin());
drop policy if exists "admins excluem presentes" on presentes;
create policy "admins excluem presentes" on presentes
  for delete using (is_admin());

-- ============ RSVP (qualquer um envia, só admins leem) ============
create table if not exists rsvps (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 100),
  vai boolean not null,
  acompanhantes jsonb not null default '[]'::jsonb check (jsonb_typeof(acompanhantes) = 'array' and jsonb_array_length(acompanhantes) <= 10),
  restricao text check (char_length(restricao) <= 200),
  recado text check (char_length(recado) <= 500),
  created_at timestamptz not null default now()
);
alter table rsvps enable row level security;
drop policy if exists "qualquer um envia rsvp" on rsvps;
create policy "qualquer um envia rsvp" on rsvps
  for insert with check (true);
drop policy if exists "admins leem rsvp" on rsvps;
create policy "admins leem rsvp" on rsvps
  for select using (is_admin());
drop policy if exists "admins excluem rsvp" on rsvps;
create policy "admins excluem rsvp" on rsvps
  for delete using (is_admin());

-- Acompanhantes: só aceita uma lista de nomes (texto de 1 a 100 letras).
-- Sem isso, alguém mal-intencionado poderia mandar números, objetos ou textos
-- gigantes direto pela API e travar a aba de confirmações do painel.
create or replace function acompanhantes_ok(a jsonb) returns boolean
language sql immutable set search_path = public as $$
  select jsonb_typeof(a) = 'array'
     and jsonb_array_length(a) <= 10
     and not exists (
       select 1 from jsonb_array_elements(a) e
       where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') not between 1 and 100
     )
$$;
alter table rsvps drop constraint if exists rsvps_acompanhantes_validos;
alter table rsvps add constraint rsvps_acompanhantes_validos check (acompanhantes_ok(acompanhantes));

-- Prazo do RSVP: depois de 10/09/2027 23h59 (Brasília) o banco recusa novas
-- confirmações, mesmo que alguém tente enviar direto pela API ou com o relógio
-- do celular errado. O site mostra uma mensagem carinhosa no lugar do formulário.
-- Pra mudar o prazo: troque a data aqui E em content.js (rsvp.dataLimiteISO) e
-- rode este arquivo de novo. Os noivos (papel casal) continuam podendo inserir.
create or replace function rsvp_no_prazo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if now() > timestamptz '2027-09-10 23:59:59-03' and not is_admin() then
    raise exception 'As confirmações de presença foram encerradas.';
  end if;
  return new;
end
$$;
drop trigger if exists prazo_rsvps on rsvps;
create trigger prazo_rsvps before insert on rsvps for each row execute function rsvp_no_prazo();

-- ============ RECADOS (entram pendentes; só aprovados aparecem) ============
create table if not exists recados (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 80),
  mensagem text not null check (char_length(mensagem) between 1 and 500),
  aprovado boolean not null default false,
  created_at timestamptz not null default now()
);
alter table recados enable row level security;
drop policy if exists "ver recados aprovados" on recados;
create policy "ver recados aprovados" on recados
  for select using (aprovado = true or is_admin());
drop policy if exists "qualquer um envia recado pendente" on recados;
create policy "qualquer um envia recado pendente" on recados
  for insert with check (aprovado = false);
drop policy if exists "admins aprovam recados" on recados;
create policy "admins aprovam recados" on recados
  for update using (is_admin()) with check (is_admin());
drop policy if exists "admins excluem recados" on recados;
create policy "admins excluem recados" on recados
  for delete using (is_admin());

-- ============ FREIO ANTI-ROBÔ (RSVP e recados) ============
-- Qualquer visitante pode enviar RSVP e recado (é o certo). Pra um robô não
-- conseguir encher o banco, cada tabela aceita no máximo 30 envios por minuto,
-- somando todo mundo. Convidado de verdade nunca chega perto disso.
create or replace function freio_envios() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  new.created_at := now(); -- o visitante não escolhe a data do envio
  execute format('select count(*) from %I where created_at > now() - interval ''1 minute''', tg_table_name) into n;
  if n >= 30 then
    raise exception 'Muitos envios agora. Tente de novo em um minuto.';
  end if;
  return new;
end
$$;
drop trigger if exists freio_rsvps on rsvps;
create trigger freio_rsvps before insert on rsvps for each row execute function freio_envios();
drop trigger if exists freio_recados on recados;
create trigger freio_recados before insert on recados for each row execute function freio_envios();

-- ============ ACHADOS E PERDIDOS ============
create table if not exists achados (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  imagem_url text,
  entregue boolean not null default false,
  created_at timestamptz not null default now()
);
alter table achados enable row level security;
drop policy if exists "ver achados nao entregues" on achados;
create policy "ver achados nao entregues" on achados
  for select using (entregue = false or is_admin());
drop policy if exists "admins inserem achados" on achados;
create policy "admins inserem achados" on achados
  for insert with check (is_admin());
drop policy if exists "admins editam achados" on achados;
create policy "admins editam achados" on achados
  for update using (is_admin()) with check (is_admin());
drop policy if exists "admins excluem achados" on achados;
create policy "admins excluem achados" on achados
  for delete using (is_admin());

-- ============ FINANCEIRO (privado do casal) ============
-- fornecedores: quem foi contratado e por quanto. parcelas: cada pagamento (pago ou a pagar).
create table if not exists fornecedores (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 120),
  categoria text not null default 'Outros' check (char_length(categoria) between 1 and 60),
  valor_total numeric(12,2) not null default 0 check (valor_total >= 0),
  contato text check (contato is null or char_length(contato) <= 200),
  observacao text check (observacao is null or char_length(observacao) <= 1000),
  created_at timestamptz not null default now()
);
alter table fornecedores enable row level security;
drop policy if exists "admins gerenciam fornecedores" on fornecedores;
create policy "admins gerenciam fornecedores" on fornecedores
  for all using (is_admin()) with check (is_admin());

create table if not exists parcelas (
  id uuid primary key default gen_random_uuid(),
  fornecedor_id uuid not null references fornecedores(id) on delete cascade,
  descricao text not null default 'Parcela' check (char_length(descricao) between 1 and 80),
  valor numeric(12,2) not null check (valor >= 0),
  vencimento date not null,
  pago boolean not null default false,
  pago_em date,
  created_at timestamptz not null default now()
);
create index if not exists parcelas_fornecedor_idx on parcelas (fornecedor_id);
alter table parcelas enable row level security;
drop policy if exists "admins gerenciam parcelas" on parcelas;
create policy "admins gerenciam parcelas" on parcelas
  for all using (is_admin()) with check (is_admin());

-- Uma linha só: o orçamento total previsto para o casamento
create table if not exists financeiro_config (
  id int primary key default 1 check (id = 1),
  orcamento_total numeric(12,2) not null default 0 check (orcamento_total >= 0)
);
insert into financeiro_config (id) values (1) on conflict do nothing;
alter table financeiro_config enable row level security;
drop policy if exists "admins gerenciam config financeira" on financeiro_config;
create policy "admins gerenciam config financeira" on financeiro_config
  for all using (is_admin()) with check (is_admin());

-- ============ CONVIDADOS (lista de quem foi convidado; privado do casal) ============
-- Uma linha por pessoa. "grupo" junta família/turma (ex: Família da noiva).
-- A situação (confirmou / não vai / sem resposta) é calculada no painel
-- comparando o nome com as respostas do RSVP: não é guardada aqui.
create table if not exists convidados (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 100),
  grupo text check (grupo is null or char_length(grupo) <= 60),
  telefone text check (telefone is null or char_length(telefone) <= 40),
  convite_enviado boolean not null default false,
  observacao text check (observacao is null or char_length(observacao) <= 500),
  created_at timestamptz not null default now()
);
alter table convidados enable row level security;
drop policy if exists "admins gerenciam convidados" on convidados;
create policy "admins gerenciam convidados" on convidados
  for all using (is_admin()) with check (is_admin());

-- ============ DAMINHAS E PAJENS (crianças do cortejo; privado do casal) ============
create table if not exists cortejo_criancas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 100),
  tipo text not null check (tipo in ('daminha', 'pajem')),
  idade int check (idade is null or idade between 0 and 17),
  funcao text check (funcao is null or char_length(funcao) <= 80),
  responsavel text check (responsavel is null or char_length(responsavel) <= 100),
  contato text check (contato is null or char_length(contato) <= 80),
  roupa text check (roupa is null or char_length(roupa) <= 120),
  observacao text check (observacao is null or char_length(observacao) <= 500),
  ordem int not null default 0,
  created_at timestamptz not null default now()
);
alter table cortejo_criancas enable row level security;
drop policy if exists "admins gerenciam cortejo" on cortejo_criancas;
create policy "admins gerenciam cortejo" on cortejo_criancas
  for all using (is_admin()) with check (is_admin());

-- ============ GALERIA DE FOTOS (o casal envia pelo painel) ============
-- Seções = eventos (jantar de noivado, chá de panela...). Aparecem na página
-- galeria.html uma embaixo da outra, pela "ordem".
create table if not exists galeria_secoes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 80),
  data_texto text check (data_texto is null or char_length(data_texto) <= 60),
  texto text check (texto is null or char_length(texto) <= 600),
  ordem int not null default 0,
  created_at timestamptz not null default now()
);
alter table galeria_secoes enable row level security;
drop policy if exists "qualquer um ve secoes da galeria" on galeria_secoes;
create policy "qualquer um ve secoes da galeria" on galeria_secoes
  for select using (true);
drop policy if exists "admins gerenciam secoes da galeria" on galeria_secoes;
create policy "admins gerenciam secoes da galeria" on galeria_secoes
  for all using (is_admin()) with check (is_admin());

-- As duas seções que já existiam no site (só entram se a tabela estiver vazia)
insert into galeria_secoes (titulo, ordem)
select t, o from (values ('Jantar de noivado', 1), ('Chá de panela', 2)) v(t, o)
where not exists (select 1 from galeria_secoes);
-- Link da pasta do Google Drive de cada seção (vira o card "Baixar as fotos")
alter table galeria_secoes
  add column if not exists drive_url text check (drive_url is null or (drive_url ~ '^https://' and char_length(drive_url) <= 500));
-- Seção das fotos do casamento (entra uma vez só; dá pra editar/renomear no painel)
insert into galeria_secoes (titulo, texto, ordem)
select 'Fotos do casamento', 'Depois do grande dia, as fotos do casamento vão estar aqui.', 3
where not exists (select 1 from galeria_secoes where titulo = 'Fotos do casamento');

-- Fotos: o arquivo fica no Storage (bucket "galeria"); aqui fica só o caminho.
-- "caminho" = foto grande (abre ampliada), "miniatura" = versão leve da grade.
create table if not exists galeria_fotos (
  id uuid primary key default gen_random_uuid(),
  secao_id uuid not null references galeria_secoes(id) on delete restrict,
  caminho text not null check (char_length(caminho) <= 200),
  miniatura text check (miniatura is null or char_length(miniatura) <= 200),
  legenda text check (legenda is null or char_length(legenda) <= 200),
  ordem int not null default 0,
  publicado boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists galeria_fotos_secao on galeria_fotos (secao_id, ordem);
alter table galeria_fotos enable row level security;
drop policy if exists "ver fotos publicadas" on galeria_fotos;
create policy "ver fotos publicadas" on galeria_fotos
  for select using (publicado = true or is_admin());
drop policy if exists "admins gerenciam fotos" on galeria_fotos;
create policy "admins gerenciam fotos" on galeria_fotos
  for all using (is_admin()) with check (is_admin());

-- Bucket público "galeria" (qualquer um vê as fotos pelo link; só o casal envia/apaga).
-- Até 5 MB por arquivo e só imagens. O painel já reduz cada foto antes de enviar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galeria', 'galeria', true, 5242880, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "casal ve arquivos da galeria" on storage.objects;
create policy "casal ve arquivos da galeria" on storage.objects
  for select to authenticated using (bucket_id = 'galeria' and public.is_admin());
drop policy if exists "casal envia fotos da galeria" on storage.objects;
create policy "casal envia fotos da galeria" on storage.objects
  for insert to authenticated with check (bucket_id = 'galeria' and public.is_admin());
drop policy if exists "casal troca fotos da galeria" on storage.objects;
create policy "casal troca fotos da galeria" on storage.objects
  for update to authenticated using (bucket_id = 'galeria' and public.is_admin()) with check (bucket_id = 'galeria' and public.is_admin());
drop policy if exists "casal apaga fotos da galeria" on storage.objects;
create policy "casal apaga fotos da galeria" on storage.objects
  for delete to authenticated using (bucket_id = 'galeria' and public.is_admin());

-- Bucket público "padrinhos": foto de perfil de cada padrinho (padrinhos/<id dele>/...).
-- Só o casal envia, troca e apaga (os padrinhos não configuram mais nada).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('padrinhos', 'padrinhos', true, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function pasta_do_padrinho(nome_arquivo text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
$$;
drop policy if exists "padrinho ve a propria foto" on storage.objects;
create policy "padrinho ve a propria foto" on storage.objects
  for select to authenticated using (bucket_id = 'padrinhos' and public.pasta_do_padrinho(name));
drop policy if exists "padrinho envia a propria foto" on storage.objects;
create policy "padrinho envia a propria foto" on storage.objects
  for insert to authenticated with check (bucket_id = 'padrinhos' and public.pasta_do_padrinho(name));
drop policy if exists "padrinho troca a propria foto" on storage.objects;
create policy "padrinho troca a propria foto" on storage.objects
  for update to authenticated using (bucket_id = 'padrinhos' and public.pasta_do_padrinho(name)) with check (bucket_id = 'padrinhos' and public.pasta_do_padrinho(name));
drop policy if exists "padrinho apaga a propria foto" on storage.objects;
create policy "padrinho apaga a propria foto" on storage.objects
  for delete to authenticated using (bucket_id = 'padrinhos' and public.pasta_do_padrinho(name));

-- Bucket PRIVADO "orientacoes": fotos das orientações para os padrinhos.
-- Só o casal envia/apaga. Quem vê: o casal e os padrinhos logados (links temporários).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('orientacoes', 'orientacoes', false, 5242880, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "casal e padrinhos veem fotos das orientacoes" on storage.objects;
create policy "casal e padrinhos veem fotos das orientacoes" on storage.objects
  for select to authenticated using (bucket_id = 'orientacoes' and (public.is_admin() or public.papel_atual() = 'padrinho'));
drop policy if exists "casal envia fotos das orientacoes" on storage.objects;
create policy "casal envia fotos das orientacoes" on storage.objects
  for insert to authenticated with check (bucket_id = 'orientacoes' and public.is_admin());
drop policy if exists "casal apaga fotos das orientacoes" on storage.objects;
create policy "casal apaga fotos das orientacoes" on storage.objects
  for delete to authenticated using (bucket_id = 'orientacoes' and public.is_admin());

-- Bucket PRIVADO "padrinhos-area": fotos que os noivos mandam pra cada casal de padrinhos.
-- Só os noivos enviam/apagam. Cada casal só vê as fotos da própria pasta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('padrinhos-area', 'padrinhos-area', false, 5242880, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "noivos e o proprio casal veem as fotos da area" on storage.objects;
create policy "noivos e o proprio casal veem as fotos da area" on storage.objects
  for select to authenticated using (
    bucket_id = 'padrinhos-area'
    and (public.is_admin() or (public.papel_atual() = 'padrinho' and split_part(name, '/', 1) = auth.uid()::text))
  );
drop policy if exists "noivos enviam fotos da area" on storage.objects;
create policy "noivos enviam fotos da area" on storage.objects
  for insert to authenticated with check (bucket_id = 'padrinhos-area' and public.is_admin());
drop policy if exists "noivos apagam fotos da area" on storage.objects;
create policy "noivos apagam fotos da area" on storage.objects
  for delete to authenticated using (bucket_id = 'padrinhos-area' and public.is_admin());

-- ============ SOBRE O CASAL (textos e fotos editáveis pelo painel) ============
-- Uma linha por item: 'noivo' e 'noiva' (sobre cada um) e 'playlist' (link do Spotify).
-- foto: caminho no bucket público "site".
create table if not exists sobre_casal (
  chave text primary key check (chave in ('noivo', 'noiva', 'playlist')),
  nome text check (nome is null or char_length(nome) <= 80),
  texto text check (texto is null or char_length(texto) <= 2000),
  foto text check (foto is null or char_length(foto) <= 200),
  link text check (link is null or (link ~ '^https://' and char_length(link) <= 500)),
  updated_at timestamptz not null default now()
);
alter table sobre_casal enable row level security;
drop policy if exists "qualquer um ve sobre o casal" on sobre_casal;
create policy "qualquer um ve sobre o casal" on sobre_casal for select using (true);
drop policy if exists "casal edita sobre o casal" on sobre_casal;
create policy "casal edita sobre o casal" on sobre_casal for all using (is_admin()) with check (is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "casal envia fotos do site" on storage.objects;
create policy "casal envia fotos do site" on storage.objects
  for insert to authenticated with check (bucket_id = 'site' and public.is_admin());
drop policy if exists "casal apaga fotos do site" on storage.objects;
create policy "casal apaga fotos do site" on storage.objects
  for delete to authenticated using (bucket_id = 'site' and public.is_admin());

-- O Storage só apaga um arquivo se quem apaga também puder "ver" o registro dele
drop policy if exists "casal ve arquivos do site" on storage.objects;
create policy "casal ve arquivos do site" on storage.objects
  for select to authenticated using (bucket_id = 'site' and public.is_admin());

-- ============ TIME DO CASAMENTO: PAIS E AVÓS (editáveis pelo painel) ============
-- Página homenagens.html. Os padrinhos não ficam aqui: vêm de padrinhos_site.
-- grupo = id do grupo em content.js (homenagens.grupos). foto: caminho no bucket público "site".
create table if not exists time_casamento (
  id uuid primary key default gen_random_uuid(),
  grupo text not null check (grupo in ('pais-noivo', 'pais-noiva', 'avos')),
  nome text not null check (char_length(nome) between 1 and 80),
  relacao text check (relacao is null or char_length(relacao) <= 80),
  texto text check (texto is null or char_length(texto) <= 600),
  foto text check (foto is null or char_length(foto) <= 200),
  ordem int not null default 0,
  visivel boolean not null default true,
  created_at timestamptz not null default now()
);
alter table time_casamento enable row level security;
drop policy if exists "ver time do casamento" on time_casamento;
create policy "ver time do casamento" on time_casamento
  for select using (visivel or is_admin());
drop policy if exists "casal edita time do casamento" on time_casamento;
create policy "casal edita time do casamento" on time_casamento
  for all using (is_admin()) with check (is_admin());

-- ============ AVISOS POR E-MAIL (novo RSVP e novo recado) ============
-- Os e-mails que recebem os avisos ficam SÓ aqui no banco (o casal cadastra pelo
-- painel, aba "Avisos"). Nunca no repositório, que é público.
create table if not exists avisos_emails (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 80),
  email text not null check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  rsvp boolean not null default true,    -- avisar quando alguém responder o RSVP
  recados boolean not null default true, -- avisar quando chegar recado no mural
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists avisos_emails_email_unico on avisos_emails (lower(email));
alter table avisos_emails enable row level security;
drop policy if exists "admins gerenciam avisos" on avisos_emails;
create policy "admins gerenciam avisos" on avisos_emails
  for all using (is_admin()) with check (is_admin());

-- Controle interno da função: cada RSVP/recado gera no máximo 1 aviso.
-- Sem policies: ninguém lê nem escreve pelo navegador, só a função no servidor.
create table if not exists avisos_enviados (
  tabela text not null check (tabela in ('rsvps', 'recados')),
  registro_id uuid not null,
  enviado_em timestamptz not null default now(),
  primary key (tabela, registro_id)
);
alter table avisos_enviados enable row level security;

-- pg_net: deixa o banco chamar um endereço da internet (a Edge Function).
create extension if not exists pg_net with schema extensions;

-- A cada RSVP ou recado novo, o banco chama a Edge Function "avisar-noivos",
-- mandando só o nome da tabela e o id. A função busca o resto no servidor.
-- Se o aviso falhar por qualquer motivo, a confirmação/recado do convidado
-- é salva normalmente (o aviso nunca atrapalha o convidado).
-- Usando este schema em outro projeto? Troque o endereço abaixo pelo do seu
-- Supabase (o mesmo SUPABASE_URL do config.js) + /functions/v1/avisar-noivos.
create or replace function avisar_noivos() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  begin
    perform net.http_post(
      url := 'https://hickhxkvtedgsfrpmviv.supabase.co/functions/v1/avisar-noivos',
      body := jsonb_build_object('tabela', tg_table_name, 'id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  exception when others then
    raise warning 'avisar_noivos: %', sqlerrm;
  end;
  return new;
end
$$;
drop trigger if exists avisar_noivos_rsvps on rsvps;
create trigger avisar_noivos_rsvps after insert on rsvps for each row execute function avisar_noivos();
drop trigger if exists avisar_noivos_recados on recados;
create trigger avisar_noivos_recados after insert on recados for each row execute function avisar_noivos();
