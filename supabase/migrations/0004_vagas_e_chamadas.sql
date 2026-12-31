-- JOURNAL B.: vagas, candidaturas, conversa da vaga e chamada de freela por proximidade.
-- Rodar depois do 0003. Supabase: SQL Editor > colar tudo e executar.
--
-- Segurança: ninguém lê nem grava nestas tabelas direto. Tudo passa pelas funções abaixo, que conferem quem está pedindo.
-- LGPD: a localização de quem recebe chamadas fica só em "freelas", nunca sai do banco (quem contrata vê só a distância)
-- e é apagada quando a pessoa desliga as chamadas ou quando as 12 h terminam.

create table public.vagas (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null references public.perfis(id) on delete cascade,
  status text not null default 'pendente' check (status in ('pendente','aprovado','recusado','encerrada')),
  tipo text not null check (tipo in ('freela','fixa')),
  nicho text not null check (nicho ~ '^[A-Za-z0-9_-]{1,40}$'),
  profissao text not null check (profissao ~ '^[A-Za-z0-9_-]{1,40}$'),
  profissao_livre text,
  titulo text not null check (char_length(titulo) between 5 and 70),
  descricao text not null check (char_length(descricao) between 20 and 600),
  contratante text not null check (char_length(contratante) between 2 and 50),
  bairro text not null default '' check (char_length(bairro) <= 40),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  pagamento int not null check (pagamento between 0 and 1000000),
  unidade text not null check (unidade in ('hora','dia','servico','mes')),
  inicio timestamptz,
  fim timestamptz,
  regime text check (regime in ('clt','pj','estagio','temporario')),
  jornada text,
  quantidade int not null default 1 check (quantidade between 1 and 50),
  chamar_ao_aprovar boolean not null default false,
  chamada_inicio timestamptz,
  chamada_parada boolean not null default false,
  criado_em timestamptz not null default now(),
  check (tipo = 'fixa' or (inicio is not null and fim > inicio))
);
create index vagas_status_idx on public.vagas (status, criado_em desc);
create index vagas_dono_idx on public.vagas (dono_id);

create table public.candidaturas (
  id uuid primary key default gen_random_uuid(),
  vaga_id uuid not null references public.vagas(id) on delete cascade,
  user_id uuid not null references public.perfis(id) on delete cascade,
  mensagem text not null default '' check (char_length(mensagem) <= 400),
  status text not null default 'enviada' check (status in ('enviada','escolhida','recusada')),
  candidatou boolean not null default true,  -- false: veio só da chamada, sem mandar o currículo
  aceitou_km numeric(6,1),
  criado_em timestamptz not null default now(),
  unique (vaga_id, user_id)
);
create index candidaturas_user_idx on public.candidaturas (user_id);

create table public.vaga_mensagens (
  id bigint generated always as identity primary key,
  candidatura_id uuid not null references public.candidaturas(id) on delete cascade,
  autor_id uuid not null references public.perfis(id) on delete cascade,
  txt text not null check (char_length(txt) between 1 and 500),
  criado_em timestamptz not null default now()
);
create index vaga_mensagens_idx on public.vaga_mensagens (candidatura_id, id);

create table public.vaga_recusas (
  vaga_id uuid not null references public.vagas(id) on delete cascade,
  user_id uuid not null references public.perfis(id) on delete cascade,
  primary key (vaga_id, user_id)
);

create table public.freelas (
  id uuid primary key references public.perfis(id) on delete cascade,
  funcoes text[] not null default '{}' check (cardinality(funcoes) <= 200),
  desde timestamptz,
  lat double precision,
  lng double precision
);

create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.perfis(id) on delete cascade,
  txt text not null,
  link text,
  lida boolean not null default false,
  criado_em timestamptz not null default now()
);
create index notificacoes_user_idx on public.notificacoes (user_id, criado_em desc);

alter table public.vagas enable row level security;
alter table public.candidaturas enable row level security;
alter table public.vaga_mensagens enable row level security;
alter table public.vaga_recusas enable row level security;
alter table public.freelas enable row level security;
alter table public.notificacoes enable row level security;
revoke all on public.vagas, public.candidaturas, public.vaga_mensagens, public.vaga_recusas, public.freelas, public.notificacoes from anon, authenticated;

/* ---------- Peças internas (o app não chama) ---------- */

create function public.vg_eu() returns uuid language plpgsql stable set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  return auth.uid();
end $$;

create function public.vg_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) returns double precision
language sql immutable as $$
  select 2 * 6371 * asin(least(1, sqrt(sin(radians(lat2 - lat1) / 2) ^ 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lng2 - lng1) / 2) ^ 2)));
$$;

-- Raio da chamada agora, em km, ou null se não está tocando. Mesmos números de src/lib/chamada.ts.
create function public.vg_raio(v public.vagas, agora timestamptz) returns int language sql immutable as $$
  select case
    when v.tipo <> 'freela' or v.status <> 'aprovado' or v.chamada_inicio is null or v.chamada_parada or v.fim <= agora then null
    when agora - v.chamada_inicio >= interval '15 minutes' then null
    else (array[1,2,4,8,15])[greatest(1, least(5, 1 + floor(extract(epoch from agora - v.chamada_inicio) / 60)::int))]
  end;
$$;

create function public.vg_escolhidos(alvo uuid) returns int language sql stable set search_path = public as $$
  select count(*)::int from candidaturas where vaga_id = alvo and status = 'escolhida';
$$;

-- Mesma regra de moderar(), em src/lib/regras.ts.
create function public.vg_conferir(variadic textos text[]) returns void language plpgsql immutable as $$
declare t text;
begin
  foreach t in array textos loop
    t := lower(coalesce(t, ''));
    if t ~ '(idiota|burro|porra|caralho|merda|puta|otario|otário|vagabund|viado|arrombad)' then raise exception 'Mensagem bloqueada: linguagem ofensiva.'; end if;
    if t ~ '(\d[\s.-]?){8,}' or t ~ '(https?://|www\.|\.com\y|\.br\y|@\w+\.\w+)' then raise exception 'Tire telefone, e-mail e links. A conversa acontece pelo app.'; end if;
    if t ~ '(por fora|chave pix|meu pix|pix direto|maquininha)' then raise exception 'No Journal B, pagamento só pelo app. Combinar pagamento por fora não é permitido.'; end if;
  end loop;
end $$;

create function public.vg_avisar(quem uuid, texto text, vaga uuid) returns void language sql set search_path = public as $$
  insert into notificacoes (user_id, txt, link) values (quem, texto, '/vaga/' || vaga);
$$;

create function public.vg_nome(quem uuid) returns text language sql stable set search_path = public as $$
  select coalesce((select nullif(split_part(trim(nome), ' ', 1), '') from perfis where id = quem), 'A pessoa');
$$;

-- Apaga a localização de quem passou das 12 h.
create function public.vg_limpar_locais() returns void language sql set search_path = public as $$
  update freelas set lat = null, lng = null where lat is not null and (desde is null or desde <= now() - interval '12 hours');
$$;

-- Quem pegou o freela saiu (desistiu ou excluiu a conta): avisa quem contratou e volta a chamar.
create function public.vg_ao_sair() returns trigger language plpgsql security definer set search_path = public as $$
declare v vagas;
begin
  if old.status <> 'escolhida' then return old; end if;
  select * into v from vagas where id = old.vaga_id;
  if not found or v.fim <= now() then return old; end if;
  if v.tipo = 'freela' and v.status = 'aprovado' and v.chamada_inicio is not null then
    update vagas set chamada_inicio = now(), chamada_parada = false where id = v.id;
    perform vg_avisar(v.dono_id, format('%s não pode mais ir em "%s". Já estamos chamando outra pessoa perto.', vg_nome(old.user_id), v.titulo), v.id);
  else
    perform vg_avisar(v.dono_id, format('%s não pode mais ir em "%s".', vg_nome(old.user_id), v.titulo), v.id);
  end if;
  return old;
end $$;
create trigger ao_sair_da_vaga after delete on public.candidaturas for each row execute function public.vg_ao_sair();

-- Quem contratou excluiu a conta: a vaga some, e quem estava nela fica sabendo.
create function public.vg_ao_apagar() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.fim is null or old.fim > now() then
    insert into notificacoes (user_id, txt)
      select c.user_id, format('A vaga "%s" foi cancelada: quem publicou saiu do Journal B.', old.titulo)
      from candidaturas c where c.vaga_id = old.id and c.status <> 'recusada';
  end if;
  return old;
end $$;
create trigger ao_apagar_vaga before delete on public.vagas for each row execute function public.vg_ao_apagar();

/* ---------- O que o app chama ---------- */

-- Tudo o que a pessoa pode ver, de uma vez.
create function public.vagas_sincronizar() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := vg_eu();
  da_equipe boolean := eh_equipe();
begin
  perform vg_limpar_locais();
  return jsonb_build_object(
    'eu', eu,
    'agora', now(),
    'vagas', coalesce((select jsonb_agg(to_jsonb(x) order by x.criado_em desc) from (
      select v.*, vg_escolhidos(v.id) as preenchidas,
        exists (select 1 from vaga_recusas r where r.vaga_id = v.id and r.user_id = eu) as recusei
      from vagas v
      where (v.status = 'aprovado' and (v.fim is null or v.fim > now()))
        or v.dono_id = eu or (da_equipe and v.status = 'pendente')
        or exists (select 1 from candidaturas c where c.vaga_id = v.id and c.user_id = eu)
      order by v.criado_em desc limit 500) x), '[]'),
    'candidaturas', coalesce((select jsonb_agg(to_jsonb(c) || jsonb_build_object('conversa', coalesce((
        select jsonb_agg(jsonb_build_object('de', m.autor_id, 'txt', m.txt, 't', m.criado_em) order by m.id) from vaga_mensagens m where m.candidatura_id = c.id), '[]')) order by c.criado_em desc)
      from candidaturas c join vagas v on v.id = c.vaga_id where c.user_id = eu or v.dono_id = eu), '[]'),
    -- Quem se candidatou às minhas vagas e, para a equipe, quem publicou o que está em análise.
    'pessoas', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'foto', p.foto_url, 'bio', p.bio, 'verificacao', p.verificacao, 'criadoEm', p.criado_em, 'curriculo',
        (select k.dados || jsonb_build_object('publico', k.publico, 'atualizadoEm', (extract(epoch from k.atualizado_em) * 1000)::bigint) from curriculos k
          where k.id = p.id and (k.publico or exists (select 1 from candidaturas c join vagas v on v.id = c.vaga_id where v.dono_id = eu and c.user_id = p.id and c.candidatou)))) order by p.id)
      from perfis p where p.id <> eu and (
        exists (select 1 from candidaturas c join vagas v on v.id = c.vaga_id where v.dono_id = eu and c.user_id = p.id)
        or (da_equipe and exists (select 1 from vagas v where v.dono_id = p.id and v.status = 'pendente')))), '[]'),
    'freela', (select jsonb_build_object('funcoes', f.funcoes, 'desde', f.desde, 'lat', f.lat, 'lng', f.lng) from freelas f where f.id = eu),
    'notificacoes', coalesce((select jsonb_agg(to_jsonb(n) order by n.criado_em desc) from (
      select id, txt, link, lida, criado_em from notificacoes where user_id = eu order by criado_em desc limit 50) n), '[]')
  );
end $$;

create function public.vaga_publicar(d jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := vg_eu();
  freela boolean := d->>'tipo' = 'freela';
  ini timestamptz := case when d->>'tipo' = 'freela' then to_timestamp((d->>'inicio')::double precision / 1000) end;
  ate timestamptz := case when d->>'tipo' = 'freela' then to_timestamp((d->>'fim')::double precision / 1000) end;
  livre text := case when d->>'profissao' = 'outro' then left(trim(d->>'profissaoLivre'), 40) end;
  novo uuid;
begin
  perform pg_advisory_xact_lock(hashtext(eu::text));
  if (select count(*) from vagas where dono_id = eu and status = 'pendente') >= 10 then raise exception 'Você já tem 10 vagas em análise. Espere a curadoria responder.'; end if;
  if freela and (ini is null or ate is null or ate <= ini or ate <= now()) then raise exception 'Confira o dia e o horário do trabalho.'; end if;
  if freela and coalesce((d->>'pagamento')::int, 0) < 1 then raise exception 'Informe quanto paga o freela.'; end if;
  if d->>'profissao' = 'outro' and char_length(coalesce(livre, '')) < 3 then raise exception 'Escreva qual é a profissão da vaga.'; end if;
  perform vg_conferir(d->>'titulo', d->>'descricao', d->>'contratante', d->>'bairro', livre, d->>'jornada');
  insert into vagas (dono_id, tipo, nicho, profissao, profissao_livre, titulo, descricao, contratante, bairro, lat, lng, pagamento, unidade, inicio, fim, regime, jornada, quantidade, chamar_ao_aprovar)
  values (eu, d->>'tipo', d->>'nicho', d->>'profissao', livre, trim(d->>'titulo'), trim(d->>'descricao'), trim(d->>'contratante'), trim(coalesce(d->>'bairro', '')),
    (d->>'lat')::double precision, (d->>'lng')::double precision, coalesce((d->>'pagamento')::int, 0), d->>'unidade',
    ini, ate, case when not freela then coalesce(d->>'regime', 'clt') end, case when not freela then left(trim(d->>'jornada'), 80) end,
    coalesce((d->>'quantidade')::int, 1), freela and coalesce((d->>'chamarAoAprovar')::boolean, false))
  returning id into novo;
  return novo;
end $$;

create function public.vaga_decidir(alvo uuid, aprovar boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v vagas;
begin
  if not eh_equipe() then raise exception 'Só a equipe Journal B.'; end if;
  update vagas set status = case when aprovar then 'aprovado' else 'recusado' end,
    chamada_inicio = case when aprovar and chamar_ao_aprovar and fim > now() then now() end
    where id = alvo and status = 'pendente' returning * into v;
  if not found then raise exception 'Esta vaga já foi decidida.'; end if;
  perform vg_avisar(v.dono_id, case
    when not aprovar then format('Sua vaga "%s" não foi aprovada. Confira o texto e publique de novo.', v.titulo)
    when v.chamada_inicio is not null then format('Sua vaga "%s" está no mapa e já está chamando quem está perto.', v.titulo)
    else format('Sua vaga "%s" está no mapa.', v.titulo) end, v.id);
end $$;

create function public.vaga_encerrar(alvo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v vagas;
begin
  update vagas set status = 'encerrada', chamada_parada = true where id = alvo and dono_id = vg_eu() and status <> 'encerrada' returning * into v;
  if not found then raise exception 'Só quem publicou a vaga pode encerrar.'; end if;
  perform vg_avisar(user_id, format('A vaga "%s" foi encerrada.', v.titulo), v.id) from candidaturas where vaga_id = v.id and status = 'enviada';
  update candidaturas set status = 'recusada' where vaga_id = v.id and status = 'enviada';
end $$;

create function public.vaga_candidatar(alvo uuid, texto text) returns void
language plpgsql security definer set search_path = public as $$
declare eu uuid := vg_eu(); v vagas;
begin
  select * into v from vagas where id = alvo and status = 'aprovado' and (fim is null or fim > now()) for update;
  if not found then raise exception 'Esta vaga não está mais aberta.'; end if;
  if v.dono_id = eu then raise exception 'Esta vaga é sua.'; end if;
  if v.tipo = 'freela' and vg_escolhidos(v.id) >= v.quantidade then raise exception 'Esta vaga já foi preenchida.'; end if;
  perform vg_conferir(texto);
  insert into candidaturas (vaga_id, user_id, mensagem) values (v.id, eu, left(trim(coalesce(texto, '')), 400)) on conflict do nothing;
  if not found then raise exception 'Você já se candidatou a esta vaga.'; end if;
  perform vg_avisar(v.dono_id, format('Nova candidatura para "%s"', v.titulo), v.id);
end $$;

-- Retira a candidatura ou, se já foi escolhida, avisa que não pode mais ir (o gatilho avisa e volta a chamar).
create function public.vaga_desistir(alvo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare eu uuid := vg_eu(); antes text;
begin
  perform 1 from vagas where id = alvo for update;
  delete from candidaturas where vaga_id = alvo and user_id = eu and status <> 'recusada' returning status into antes;
  if antes = 'escolhida' then
    delete from vaga_recusas where vaga_id = alvo;
    insert into vaga_recusas values (alvo, eu);
  end if;
end $$;

create function public.vaga_escolher(cand uuid, novo text) returns void
language plpgsql security definer set search_path = public as $$
declare eu uuid := vg_eu(); v vagas; c candidaturas;
begin
  if novo not in ('escolhida', 'recusada') then raise exception 'Escolha inválida.'; end if;
  select x.* into v from vagas x join candidaturas y on y.vaga_id = x.id where y.id = cand and x.dono_id = eu for update of x;
  if not found then raise exception 'Só quem publicou a vaga escolhe.'; end if;
  if novo = 'escolhida' and v.status <> 'aprovado' then raise exception 'Esta vaga não está mais aberta.'; end if;
  if novo = 'escolhida' and v.tipo = 'freela' and vg_escolhidos(v.id) >= v.quantidade then raise exception 'As vagas já foram preenchidas.'; end if;
  update candidaturas set status = novo where id = cand and status = 'enviada' returning * into c;
  if not found then raise exception 'Esta candidatura já foi respondida.'; end if;
  if vg_escolhidos(v.id) >= v.quantidade then update vagas set chamada_parada = true where id = v.id; end if;
  perform vg_avisar(c.user_id, format(case when novo = 'escolhida' then 'Você foi escolhido para "%s". Combine os detalhes na conversa da vaga.'
    else 'A vaga "%s" seguiu com outra pessoa. Obrigado por se candidatar.' end, v.titulo), v.id);
end $$;

create function public.vaga_mensagem(cand uuid, texto text) returns void
language plpgsql security definer set search_path = public as $$
declare eu uuid := vg_eu(); r record;
begin
  select c.user_id, v.dono_id, v.titulo, v.id into r from candidaturas c join vagas v on v.id = c.vaga_id
    where c.id = cand and c.status = 'escolhida' and eu in (c.user_id, v.dono_id);
  if not found then raise exception 'Esta conversa não está aberta.'; end if;
  if trim(coalesce(texto, '')) = '' then raise exception 'Escreva a mensagem.'; end if;
  perform vg_conferir(texto);
  if (select count(*) from vaga_mensagens where autor_id = eu and criado_em > now() - interval '1 minute') >= 20 then raise exception 'Muitas mensagens seguidas. Espere um pouco.'; end if;
  insert into vaga_mensagens (candidatura_id, autor_id, txt) values (cand, eu, left(trim(texto), 500));
  perform vg_avisar(case when eu = r.dono_id then r.user_id else r.dono_id end, format('Mensagem sobre "%s"', r.titulo), r.id);
end $$;

/* ---------- Chamada por proximidade ---------- */

create function public.vaga_chamar(alvo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v vagas;
begin
  select * into v from vagas where id = alvo and dono_id = vg_eu() for update;
  if not found then raise exception 'Só quem publicou a vaga pode chamar.'; end if;
  if v.tipo <> 'freela' or v.status <> 'aprovado' then raise exception 'Só vagas freela aprovadas podem chamar quem está perto.'; end if;
  if v.fim <= now() then raise exception 'O horário deste trabalho já passou. Publique uma vaga nova.'; end if;
  if vg_escolhidos(v.id) >= v.quantidade then raise exception 'Esta vaga já foi preenchida.'; end if;
  delete from vaga_recusas where vaga_id = v.id;
  update vagas set chamada_inicio = now(), chamada_parada = false where id = v.id;
end $$;

create function public.vaga_parar(alvo uuid) returns void language sql security definer set search_path = public as $$
  update vagas set chamada_parada = true where id = alvo and dono_id = vg_eu();
$$;

create function public.vaga_dispensar(alvo uuid) returns void language sql security definer set search_path = public as $$
  insert into vaga_recusas (vaga_id, user_id) select id, vg_eu() from vagas where id = alvo and status = 'aprovado' on conflict do nothing;
$$;

-- Quantas pessoas a chamada alcança agora. Só o número, só para quem publicou.
create function public.vaga_alcance(alvo uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from vagas v join freelas f on f.id <> v.dono_id join perfis p on p.id = f.id
  where v.id = alvo and v.dono_id = vg_eu()
    and p.verificacao = 'verificado' and p.foto_url is not null
    and f.lat is not null and f.desde > now() - interval '12 hours'
    and (v.nicho || '/' || v.profissao = any (f.funcoes) or (v.profissao = 'outro' and exists (select 1 from unnest(f.funcoes) x where split_part(x, '/', 1) = v.nicho)))
    and vg_km(f.lat, f.lng, v.lat, v.lng) <= vg_raio(v, now())
    and not exists (select 1 from vaga_recusas r where r.vaga_id = v.id and r.user_id = f.id)
    and not exists (select 1 from candidaturas c where c.vaga_id = v.id and c.user_id = f.id and c.status <> 'enviada');
$$;

-- Quem aceita primeiro fica com o trabalho: a vaga fica travada enquanto o banco decide.
create function public.vaga_aceitar(alvo uuid, la double precision, ln double precision) returns void
language plpgsql security definer set search_path = public as $$
declare eu uuid := vg_eu(); v vagas; f freelas; km double precision; ja candidaturas;
begin
  select * into v from vagas where id = alvo for update;
  if not found or v.status <> 'aprovado' or v.dono_id = eu then raise exception 'Esta vaga não está mais aberta.'; end if;
  if vg_escolhidos(v.id) >= v.quantidade then raise exception 'Outra pessoa aceitou antes. Fique de olho, já já toca outra.'; end if;
  if not exists (select 1 from perfis where id = eu and verificacao = 'verificado' and foto_url is not null) then raise exception 'Para receber chamadas, verifique sua identidade e coloque a foto do seu rosto.'; end if;
  select * into f from freelas where id = eu and desde > now() - interval '12 hours';
  if not found then raise exception 'Ligue as chamadas de freela para aceitar.'; end if;
  if not (v.nicho || '/' || v.profissao = any (f.funcoes) or (v.profissao = 'outro' and exists (select 1 from unnest(f.funcoes) x where split_part(x, '/', 1) = v.nicho))) then raise exception 'Esta vaga é para outra função.'; end if;
  km := vg_km(la, ln, v.lat, v.lng);
  -- Folga de 5 s: o relógio do celular pode estar um pouquinho à frente.
  if km is null or km > coalesce(vg_raio(v, now() + interval '5 seconds'), vg_raio(v, now() - interval '5 seconds'), -1) then raise exception 'Esta chamada já parou.'; end if;
  select * into ja from candidaturas where vaga_id = v.id and user_id = eu;
  if ja.status in ('escolhida', 'recusada') then raise exception 'Esta vaga não está mais aberta para você.'; end if;
  insert into candidaturas (vaga_id, user_id, status, candidatou, aceitou_km) values (v.id, eu, 'escolhida', false, round(km::numeric, 1))
    on conflict (vaga_id, user_id) do update set status = 'escolhida', aceitou_km = excluded.aceitou_km;
  perform vg_avisar(v.dono_id, format('%s aceitou "%s" e está a %s.', vg_nome(eu), v.titulo,
    case when km < 1 then greatest(100, round(km * 10) * 100)::int || ' m' else replace(round(km::numeric, 1)::text, '.', ',') || ' km' end), v.id);
  if vg_escolhidos(v.id) >= v.quantidade then
    update vagas set chamada_parada = true where id = v.id;
    perform vg_avisar(user_id, format('A vaga "%s" seguiu com outra pessoa. Obrigado por se candidatar.', v.titulo), v.id) from candidaturas where vaga_id = v.id and status = 'enviada';
    update candidaturas set status = 'recusada' where vaga_id = v.id and status = 'enviada';
  end if;
end $$;

create function public.freela_funcoes(lista text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from unnest(lista) x where x is null or x !~ '^[A-Za-z0-9_-]{1,40}/[A-Za-z0-9_-]{1,40}$') then raise exception 'Função inválida.'; end if;
  insert into freelas (id, funcoes) values (vg_eu(), lista) on conflict (id) do update set funcoes = excluded.funcoes;
  if cardinality(lista) = 0 then update freelas set desde = null, lat = null, lng = null where id = auth.uid(); end if;
end $$;

create function public.freela_ligar(ligar boolean, la double precision, ln double precision) returns void
language plpgsql security definer set search_path = public as $$
declare eu uuid := vg_eu(); f freelas;
begin
  if not ligar then update freelas set desde = null, lat = null, lng = null where id = eu; return; end if;
  if not exists (select 1 from perfis where id = eu and verificacao = 'verificado' and foto_url is not null) then raise exception 'Para receber chamadas, verifique sua identidade e coloque a foto do seu rosto.'; end if;
  select * into f from freelas where id = eu;
  if not found or cardinality(f.funcoes) = 0 then raise exception 'Escolha primeiro o que você faz.'; end if;
  if f.desde <= now() - interval '12 hours' and f.desde > now() - interval '18 hours' then raise exception 'Você está na pausa obrigatória de 6 h.'; end if;
  if la is null or ln is null then raise exception 'Libere a localização do aparelho: é ela que mostra os trabalhos perto de você.'; end if;
  update freelas set desde = now(), lat = la, lng = ln where id = eu;
end $$;

-- A pessoa se moveu. Só grava enquanto as chamadas estão ligadas.
create function public.freela_local(la double precision, ln double precision) returns void language sql security definer set search_path = public as $$
  update freelas set lat = la, lng = ln where id = vg_eu() and desde > now() - interval '12 hours';
$$;

create function public.notificacoes_lidas() returns void language sql security definer set search_path = public as $$
  update notificacoes set lida = true where user_id = vg_eu() and not lida;
$$;

/* ---------- Quem pode chamar o quê ---------- */
-- O Supabase libera função nova para todos: aqui fecha tudo e abre só o que o app usa.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as nome, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'vg\_%' or p.proname like 'vaga\_%' or p.proname in ('vagas_sincronizar', 'freela_funcoes', 'freela_ligar', 'freela_local', 'notificacoes_lidas'))
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.nome);
    if f.proname not like 'vg\_%' then execute format('grant execute on function %s to authenticated', f.nome); end if;
  end loop;
end $$;
