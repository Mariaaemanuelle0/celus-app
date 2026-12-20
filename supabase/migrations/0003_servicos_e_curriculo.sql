-- 1) Serviços: profissão escrita pela pessoa ("Outra") e palavras-chave do que ela faz, usadas na busca.
alter table public.anuncios add column if not exists profissao_livre text check (char_length(profissao_livre) <= 40);
alter table public.anuncios add column if not exists palavras text[] not null default '{}'
  check (cardinality(palavras) <= 10);

-- A view guarda as colunas de quando foi criada: recria para incluir as novas.
drop view if exists public.anuncios_mapa;
create view public.anuncios_mapa with (security_invoker = true) as
  select a.*, st_y(a.local::geometry) as lat, st_x(a.local::geometry) as lng
  from public.anuncios a
  where a.status = 'aprovado';

-- 2) Currículo profissional. Tabela própria para o rascunho ficar fechado:
--    os outros só leem quando a pessoa deixa o currículo visível.
create table if not exists public.curriculos (
  id uuid primary key references public.perfis(id) on delete cascade,
  publico boolean not null default false,
  dados jsonb not null,               -- { titulo, resumo, habilidades[], experiencias[], formacao[], freelance, vaga }
  atualizado_em timestamptz not null default now(),
  check (pg_column_size(dados) < 32000)
);
alter table public.curriculos enable row level security;
create policy "currículo visível ou o próprio" on public.curriculos for select using (publico or auth.uid() = id);
create policy "cria o próprio currículo" on public.curriculos for insert with check (auth.uid() = id);
create policy "edita o próprio currículo" on public.curriculos for update using (auth.uid() = id);
create policy "apaga o próprio currículo" on public.curriculos for delete using (auth.uid() = id);
