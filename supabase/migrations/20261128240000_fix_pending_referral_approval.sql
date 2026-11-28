-- Corrige a aprovação de indicações já registradas como pendentes.
-- A aprovação atualiza o evento existente; não tenta inserir outro evento para o mesmo cadastro.

create or replace function public.award_referral_credits(
  _referrer uuid,
  _referred uuid,
  _ip_hash text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  pending_event_id uuid;
begin
  if _referrer is null
     or _referred is null
     or _referrer = _referred
     or length(coalesce(_ip_hash, '')) < 32 then
    return false;
  end if;

  -- Somente uma indicação previamente registrada e ainda pendente pode ser aprovada.
  update public.referral_events
     set referred_ip_hash = _ip_hash,
         status = 'approved',
         credits_awarded = 5,
         reason = 'validated by trusted server',
         reviewed_at = now()
   where referrer_id = _referrer
     and referred_id = _referred
     and status = 'pending'
     and credits_awarded = 0
  returning id into pending_event_id;

  if pending_event_id is null then
    return false;
  end if;

  -- A alteração do evento e a concessão dos créditos são atômicas.
  insert into public.referral_credits(user_id, balance)
  values (_referrer, 5)
  on conflict (user_id)
  do update set
    balance = public.referral_credits.balance + 5,
    updated_at = now();

  return true;
end;
$$;

revoke all on function public.award_referral_credits(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.award_referral_credits(uuid, uuid, text) to service_role;
