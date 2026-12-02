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
