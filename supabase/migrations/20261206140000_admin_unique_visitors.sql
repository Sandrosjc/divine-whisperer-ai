-- Contagem administrativa exata de visitantes únicos por identificador anônimo.
-- A função é acessível somente pelo service_role, chamado no servidor após sessão admin.
create or replace function public.admin_page_visits_stats()
returns table (total bigint, unique_visitors bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return query
    select count(*)::bigint,
           count(distinct visitor_hash)::bigint
      from public.page_visits;
end $$;

revoke all on function public.admin_page_visits_stats() from public, anon, authenticated;
grant execute on function public.admin_page_visits_stats() to service_role;
