// Postgres em memória (PGlite) com as migrações 0002 a 0004, para os testes desta pasta. Não toca no Supabase de verdade.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : '@electric-sql/pglite');
const sql = (n) => fs.readFileSync(new URL(`../../supabase/migrations/${n}`, import.meta.url), 'utf8');

export async function abrir(comVagas = true) {
const db = new PGlite();
// O mínimo do Supabase que as migrações usam (sem PostGIS: o 0001 de anúncios fica de fora).
await db.exec(`
  create role anon; create role authenticated;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
  create schema auth; grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text);
  create function storage.foldername(n text) returns text[] language sql as $$ select string_to_array(n, '/') $$;
  create table public.perfis (id uuid primary key references auth.users(id) on delete cascade, nome text not null, foto_url text, bio text, criado_em timestamptz not null default now());
  alter table public.perfis enable row level security;
  create policy "perfis visíveis" on public.perfis for select using (true);`);
await db.exec(sql('0002_contas.sql'));
await db.exec(sql('0003_servicos_e_curriculo.sql').split('-- 2)')[1].replace(/^/, '--'));
if (comVagas) await db.exec(sql('0004_vagas_e_chamadas.sql'));

const dono = (q, p) => db.query(q, p); // superusuário: prepara cenário
const criar = async (nome, extra = {}) => {
  const id = (await dono(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [nome + '@x', { nome, nascimento: '1990-01-01', aceite: true }])).rows[0].id;
  await dono(`update perfis set verificacao = $2, foto_url = $3, equipe = $4 where id = $1`, [id, extra.verificacao ?? 'verificado', 'foto', !!extra.equipe]);
  return id;
};
/** Roda como a pessoa (ou como visitante, com null), do jeito que o app chega ao banco. */
const como = (uid, q, p = []) => db.transaction(async (t) => {
  await t.query(`select set_config('app.uid', $1, true)`, [uid ?? '']);
  await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
  return (await t.query(q, p)).rows;
});
return { db, dono, criar, como };
}
