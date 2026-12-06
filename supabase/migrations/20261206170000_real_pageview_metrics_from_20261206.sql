-- Métricas reais de pageviews do Chequetto a partir de 06/12/2026.
-- Preserva integralmente o histórico anterior; nenhuma linha histórica é removida.
-- Cada chamada válida do rastreador gera uma visita total. O navegador é único
-- pelo cookie aleatório persistente, cujo hash SHA-256 é armazenado no banco.

create or replace function public.track_visit(_hash text, _path text default '/')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if _hash is null or _hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.page_visits (visitor_hash, path, day)
  values (
    _hash,
    left(coalesce(nullif(_path, ''), '/'), 200),
    (now() at time zone 'utc')::date
  );

  return true;
end;
$$;

revoke all on function public.track_visit(text, text) from public;
grant execute on function public.track_visit(text, text) to anon, authenticated, service_role;

drop function if exists public.admin_page_visits_stats();

create function public.admin_page_visits_stats()
returns table (
  total bigint,
  unique_visitors bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    count(*)::bigint,
    count(distinct visitor_hash)::bigint
  from public.page_visits
  where created_at >= timestamptz '2026-12-06 00:00:00-03';
$$;

revoke all on function public.admin_page_visits_stats() from public, anon, authenticated;
grant execute on function public.admin_page_visits_stats() to service_role;
