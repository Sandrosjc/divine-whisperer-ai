-- Chequetto — coleta de visitas e atualização do painel administrativo.
-- Migração restrita a page_visits e track_visit. Não altera cotas nem outros módulos.

create table if not exists public.page_visits (
  id bigserial primary key,
  visitor_hash text not null,
  path text not null default '/',
  day date not null default (now() at time zone 'utc')::date,
  created_at timestamptz not null default now()
);

create index if not exists page_visits_created_at_idx on public.page_visits (created_at desc);
create index if not exists page_visits_visitor_hash_idx on public.page_visits (visitor_hash);
create index if not exists page_visits_day_idx on public.page_visits (day);

alter table public.page_visits enable row level security;
revoke all on public.page_visits from public, anon, authenticated;
grant all on public.page_visits to service_role;
revoke all on sequence public.page_visits_id_seq from public, anon, authenticated;
grant usage, select on sequence public.page_visits_id_seq to service_role;

create or replace function public.track_visit(_hash text, _path text default '/')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'utc')::date;
  seen int;
begin
  if _hash is null or _hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;
  select count(*) into seen
    from public.page_visits
   where visitor_hash = _hash and day = today;
  if seen >= 40 then
    return false;
  end if;
  insert into public.page_visits (visitor_hash, path, day)
  values (_hash, left(coalesce(nullif(_path, ''), '/'), 200), today);
  return true;
end;
$$;

revoke all on function public.track_visit(text, text) from public;
grant execute on function public.track_visit(text, text) to anon, authenticated, service_role;
