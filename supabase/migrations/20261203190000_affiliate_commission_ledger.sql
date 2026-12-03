-- Chequetto: razão financeira de comissões de afiliados.
-- Acréscimo isolado: não altera tabelas, funções ou fluxos existentes.
-- Executar no Supabase SQL Editor antes de usar a nova tela de comissões.

create table if not exists public.affiliate_commissions (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references auth.users(id) on delete restrict,
  referred_user_id uuid not null references auth.users(id) on delete restrict,
  provider_payment_id text not null unique,
  asaas_subscription_id text,
  payment_amount numeric(12,2) not null check (payment_amount > 0),
  commission_rate numeric(5,4) not null check (commission_rate in (0.30, 0.10)),
  commission_amount numeric(12,2) not null check (commission_amount >= 0),
  payment_kind text not null check (payment_kind in ('first_payment','renewal')),
  status text not null default 'pending' check (status in ('pending','approved','paid','reversed')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists affiliate_commissions_affiliate_created_idx
  on public.affiliate_commissions(affiliate_id, created_at desc);
create index if not exists affiliate_commissions_referred_idx
  on public.affiliate_commissions(referred_user_id, created_at);

alter table public.affiliate_commissions enable row level security;
revoke all on public.affiliate_commissions from anon, authenticated;
grant all on public.affiliate_commissions to service_role;

create or replace function public.record_affiliate_commission_from_asaas()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  payment jsonb := coalesce(new.payload->'payment', '{}'::jsonb);
  payment_id text;
  subscription_id text;
  external_ref text;
  buyer_id uuid;
  affiliate uuid;
  amount numeric(12,2);
  previous_count integer;
  rate numeric(5,4);
  kind text;
begin
  if new.event_type not in ('PAYMENT_CONFIRMED','PAYMENT_RECEIVED') then
    return new;
  end if;

  payment_id := nullif(payment->>'id', '');
  subscription_id := nullif(coalesce(payment->>'subscription', new.payload->'subscription'->>'id'), '');
  external_ref := nullif(payment->>'externalReference', '');

  if payment_id is null then return new; end if;

  select o.user_id into buyer_id
    from public.billing_orders o
   where o.external_reference = external_ref
   order by o.created_at asc
   limit 1;

  if buyer_id is null and subscription_id is not null then
    select s.user_id into buyer_id
      from public.billing_subscriptions s
     where s.asaas_subscription_id = subscription_id;
  end if;

  if buyer_id is null then return new; end if;

  select r.referrer_id into affiliate
    from public.referral_events r
   where r.referred_id = buyer_id and r.status = 'approved'
   limit 1;

  if affiliate is null then return new; end if;

  amount := nullif(payment->>'value', '')::numeric;
  if amount is null or amount <= 0 then return new; end if;

  -- Serializa pagamentos do mesmo indicado para classificar primeiro pagamento/renovação.
  perform pg_advisory_xact_lock(hashtextextended(buyer_id::text, 0));

  select count(*) into previous_count
    from public.affiliate_commissions c
   where c.referred_user_id = buyer_id
     and c.status <> 'reversed';

  kind := case when previous_count = 0 then 'first_payment' else 'renewal' end;
  rate := case when previous_count = 0 then 0.30 else 0.10 end;

  insert into public.affiliate_commissions(
    affiliate_id, referred_user_id, provider_payment_id, asaas_subscription_id,
    payment_amount, commission_rate, commission_amount, payment_kind
  ) values (
    affiliate, buyer_id, payment_id, subscription_id,
    amount, rate, round(amount * rate, 2), kind
  ) on conflict (provider_payment_id) do nothing;

  return new;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    -- Um payload inválido não deve interromper o processamento do webhook principal.
    return new;
end;
$$;

drop trigger if exists trg_record_affiliate_commission_from_asaas on public.asaas_webhook_events;
create trigger trg_record_affiliate_commission_from_asaas
after insert on public.asaas_webhook_events
for each row execute function public.record_affiliate_commission_from_asaas();
