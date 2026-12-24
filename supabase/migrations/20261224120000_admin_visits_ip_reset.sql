create table if not exists public.page_visits (
  id bigserial primary key,
  visitor_hash text not null,
  path text not null default '/',
  day date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  hits bigint not null default 1,
  created_at timestamptz not null default now()
);

alter table public.page_visits add column if not exists hits bigint not null default 1;

truncate table public.page_visits restart identity;

create unique index if not exists page_visits_visitor_hash_uidx
  on public.page_visits (visitor_hash);

alter table public.page_visits enable row level security;
revoke all on table public.page_visits from public, anon, authenticated;
grant all on table public.page_visits to service_role;

create or replace function public.track_visit(_hash text, _path text default '/')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer;
begin
  if _hash is null or _hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid visitor hash';
  end if;

  insert into public.page_visits (visitor_hash, path, day, hits)
  values (
    _hash,
    left(coalesce(nullif(_path, ''), '/'), 200),
    (now() at time zone 'America/Sao_Paulo')::date,
    1
  )
  on conflict (visitor_hash) do nothing;

  get diagnostics inserted_count = row_count;
  return inserted_count = 1;
end;
$$;

revoke all on function public.track_visit(text, text) from public;
grant execute on function public.track_visit(text, text) to anon, authenticated, service_role;

drop function if exists public.admin_page_visits_stats();
create function public.admin_page_visits_stats()
returns table (total bigint, unique_visitors bigint, first_time_today bigint)
language sql
security definer
set search_path = public
as $$
  select
    count(*)::bigint,
    count(distinct visitor_hash)::bigint,
    count(*) filter (where day = (now() at time zone 'America/Sao_Paulo')::date)::bigint
  from public.page_visits
  where created_at >= timestamptz '2026-12-24 00:00:00-03';
$$;

revoke all on function public.admin_page_visits_stats() from public, anon, authenticated;
grant execute on function public.admin_page_visits_stats() to service_role;
