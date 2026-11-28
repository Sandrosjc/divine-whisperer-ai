-- Registra a origem do convite autenticado. A indicação fica pendente e não
-- gera créditos até que uma rotina privilegiada verifique conta, IP e fraude.
create or replace function public.register_referral_pending(_referrer uuid)
returns boolean language plpgsql security definer set search_path=public as $$
declare uid uuid := auth.uid();
begin
  if uid is null or _referrer is null or uid = _referrer then return false; end if;
  if exists (select 1 from public.referral_events where referred_id=uid) then return false; end if;
  insert into public.referral_events(referrer_id,referred_id,referred_ip_hash,status,credits_awarded,reason)
  values(_referrer,uid,'pending-validation','pending',0,'signup referral captured; requires server-side verification');
  return true;
exception when unique_violation then return false;
end $$;
revoke all on function public.register_referral_pending(uuid) from public, anon;
grant execute on function public.register_referral_pending(uuid) to authenticated;
