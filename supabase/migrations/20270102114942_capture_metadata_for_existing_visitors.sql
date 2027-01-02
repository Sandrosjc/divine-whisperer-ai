create or replace function public.track_visit(
  _hash text,
  _path text,
  _country_code text,
  _region_code text,
  _city text,
  _device_type text,
  _browser text,
  _operating_system text,
  _referrer_source text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted_count integer;
begin
  if _hash is null or _hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid visitor hash';
  end if;

  insert into public.page_visits (
    visitor_hash, path, day, hits, country_code, region_code, city,
    device_type, browser, operating_system, referrer_source
  )
  values (
    _hash,
    left(coalesce(nullif(_path, ''), '/'), 200),
    (now() at time zone 'America/Sao_Paulo')::date,
    1,
    nullif(left(coalesce(_country_code, ''), 2), ''),
    nullif(left(coalesce(_region_code, ''), 12), ''),
    nullif(left(coalesce(_city, ''), 100), ''),
    nullif(left(coalesce(_device_type, ''), 20), ''),
    nullif(left(coalesce(_browser, ''), 40), ''),
    nullif(left(coalesce(_operating_system, ''), 40), ''),
    nullif(left(coalesce(_referrer_source, ''), 120), '')
  )
  on conflict (visitor_hash) do update set
    country_code = coalesce(public.page_visits.country_code, excluded.country_code),
    region_code = coalesce(public.page_visits.region_code, excluded.region_code),
    city = coalesce(public.page_visits.city, excluded.city),
    device_type = coalesce(public.page_visits.device_type, excluded.device_type),
    browser = coalesce(public.page_visits.browser, excluded.browser),
    operating_system = coalesce(public.page_visits.operating_system, excluded.operating_system),
    referrer_source = case
      when public.page_visits.referrer_source is null or public.page_visits.referrer_source = 'Acesso direto'
      then coalesce(excluded.referrer_source, public.page_visits.referrer_source)
      else public.page_visits.referrer_source
    end;

  get diagnostics inserted_count = row_count;
  return inserted_count = 1;
end;
$$;

revoke all on function public.track_visit(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.track_visit(text, text, text, text, text, text, text, text, text) to anon, authenticated, service_role;
