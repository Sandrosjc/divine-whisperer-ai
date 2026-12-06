-- Compatibilidade: esta migração preserva todos os registros históricos.
-- A medição administrativa considera somente visitas a partir de 06/12/2026
-- (00:00 no horário de Brasília, UTC-03:00).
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
