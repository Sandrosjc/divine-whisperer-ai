-- Reinicia a medição de tráfego a partir da publicação desta migração.
-- Remove somente os registros de page_visits; não altera usuários, pedidos ou assinaturas.
delete from public.page_visits;

-- Substitui a função anterior para entregar três métricas distintas.
drop function if exists public.admin_page_visits_stats();

create function public.admin_page_visits_stats()
returns table (
  total bigint,
  unique_visitors bigint,
  returning_visitors bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with ordered_visits as (
    select
      visitor_hash,
      created_at,
      lag(created_at) over (
        partition by visitor_hash
        order by created_at
      ) as previous_visit
    from public.page_visits
  ),
  marked_sessions as (
    select
      visitor_hash,
      sum(
        case
          when previous_visit is null
            or created_at > previous_visit + interval '30 minutes'
          then 1 else 0
        end
      ) over (
        partition by visitor_hash
        order by created_at
        rows between unbounded preceding and current row
      ) as session_number
    from ordered_visits
  ),
  sessions_per_visitor as (
    select visitor_hash, max(session_number) as session_count
    from marked_sessions
    group by visitor_hash
  )
  select
    (select count(*)::bigint from public.page_visits),
    (select count(distinct visitor_hash)::bigint from public.page_visits),
    (select count(*)::bigint from sessions_per_visitor where session_count > 1);
$$;

revoke all on function public.admin_page_visits_stats() from public, anon, authenticated;
grant execute on function public.admin_page_visits_stats() to service_role;
