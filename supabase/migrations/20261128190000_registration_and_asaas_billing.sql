-- Cadastro obrigatório e base de cobrança recorrente Asaas.
-- Execute no Supabase SQL Editor antes de testar os fluxos.

-- Finaliza o perfil e importa o histórico de visitante em uma única transação.
create or replace function public.complete_user_onboarding(
  _full_name text,
  _age int,
  _language text,
  _welcome_message text,
  _guest_messages jsonb default '[]'::jsonb
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  current_profile public.profiles%rowtype;
  item jsonb;
  msg_role text;
  msg_content text;
begin
  if uid is null then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if _full_name is null or length(btrim(_full_name)) < 2 or length(_full_name) > 120 then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  if _age is null or _age < 5 or _age > 120 then
    raise exception 'invalid age' using errcode = '22023';
  end if;
  if _language is null or length(_language) > 20 then
    raise exception 'invalid language' using errcode = '22023';
  end if;
  if _guest_messages is null or jsonb_typeof(_guest_messages) <> 'array' then
    raise exception 'invalid guest history' using errcode = '22023';
  end if;
  if jsonb_array_length(_guest_messages) > 12 then
    raise exception 'guest history too long' using errcode = '22023';
  end if;

  select * into current_profile
    from public.profiles
   where id = uid
   for update;
  if not found then
    raise exception 'profile missing' using errcode = 'P0002';
  end if;

  if current_profile.onboarded
     and nullif(btrim(current_profile.full_name), '') is not null
     and current_profile.age is not null then
    return true;
  end if;

  update public.profiles
     set full_name = btrim(_full_name),
         age = _age,
         language = _language,
         welcome_message = left(coalesce(_welcome_message, ''), 12000),
         onboarded = true,
         updated_at = now()
   where id = uid;

  for item in select value from jsonb_array_elements(_guest_messages)
  loop
    msg_role := item->>'role';
    msg_content := btrim(item->>'content');
    if msg_role in ('user', 'assistant') and msg_content is not null and length(msg_content) between 1 and 6000 then
      insert into public.chat_messages (user_id, role, content)
      values (uid, msg_role, msg_content);
    end if;
  end loop;

  if nullif(btrim(_welcome_message), '') is not null then
    insert into public.chat_messages (user_id, role, content)
    values (uid, 'assistant', left(_welcome_message, 12000));
  end if;
  return true;
end;
$$;
revoke all on function public.complete_user_onboarding(text, int, text, text, jsonb) from public, anon;
grant execute on function public.complete_user_onboarding(text, int, text, text, jsonb) to authenticated;

-- Pedidos de checkout e assinaturas são privados; apenas o backend service_role acessa.
create table if not exists public.billing_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('social','student','family','smart_home','professionals','business')),
  amount numeric(10,2) not null check (amount > 0),
  currency text not null default 'BRL' check (currency = 'BRL'),
  external_reference text not null unique,
  asaas_checkout_id text unique,
  checkout_url text,
  asaas_subscription_id text,
  status text not null default 'pending' check (status in ('pending','paid','canceled','expired','failed','refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists billing_orders_user_created_idx on public.billing_orders(user_id, created_at desc);

create table if not exists public.billing_subscriptions (
  asaas_subscription_id text primary key,
  billing_order_id uuid references public.billing_orders(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('social','student','family','smart_home','professionals','business')),
  status text not null default 'active' check (status in ('active','past_due','inactive','canceled','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists billing_subscriptions_user_idx on public.billing_subscriptions(user_id);

create table if not exists public.asaas_webhook_events (
  event_id text primary key,
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz not null default now()
);

alter table public.billing_orders enable row level security;
alter table public.billing_subscriptions enable row level security;
alter table public.asaas_webhook_events enable row level security;
revoke all on public.billing_orders, public.billing_subscriptions, public.asaas_webhook_events from anon, authenticated;
grant all on public.billing_orders, public.billing_subscriptions, public.asaas_webhook_events to service_role;

-- Idempotência e alteração de plano acontecem na mesma transação do banco.
create or replace function public.process_asaas_webhook(
  _event_id text,
  _event_type text,
  _payload jsonb
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  checkout_data jsonb := coalesce(_payload->'checkout', '{}'::jsonb);
  payment_data jsonb := coalesce(_payload->'payment', '{}'::jsonb);
  subscription_data jsonb := coalesce(_payload->'subscription', '{}'::jsonb);
  external_ref text;
  checkout_id text;
  subscription_id text;
  target_order public.billing_orders%rowtype;
  target_sub public.billing_subscriptions%rowtype;
begin
  if _event_id is null or length(_event_id) < 8 or _event_type is null or _payload is null then
    raise exception 'invalid webhook' using errcode = '22023';
  end if;

  insert into public.asaas_webhook_events(event_id, event_type, payload)
  values (_event_id, _event_type, _payload)
  on conflict (event_id) do nothing;
  if not found then
    return true;
  end if;

  external_ref := coalesce(checkout_data->>'externalReference', payment_data->>'externalReference', subscription_data->>'externalReference', _payload->>'externalReference');
  checkout_id := coalesce(checkout_data->>'id', _payload->>'checkoutId');
  subscription_id := coalesce(subscription_data->>'id', payment_data->>'subscription');

  if _event_type = 'CHECKOUT_PAID' then
    update public.billing_orders set status = 'paid', paid_at = coalesce(paid_at, now()), updated_at = now()
     where external_reference = external_ref returning * into target_order;
    if found then update public.profiles set plan = target_order.plan, updated_at = now() where id = target_order.user_id; end if;
  elsif _event_type in ('CHECKOUT_CANCELED','CHECKOUT_EXPIRED') then
    update public.billing_orders set status = case when _event_type = 'CHECKOUT_CANCELED' then 'canceled' else 'expired' end, updated_at = now()
     where external_reference = external_ref and status = 'pending';
  elsif _event_type = 'SUBSCRIPTION_CREATED' then
    update public.billing_orders set asaas_subscription_id = subscription_id, updated_at = now()
     where external_reference = external_ref returning * into target_order;
    if found and subscription_id is not null then
      insert into public.billing_subscriptions(asaas_subscription_id, billing_order_id, user_id, plan, status)
      values (subscription_id, target_order.id, target_order.user_id, target_order.plan, 'active')
      on conflict (asaas_subscription_id) do update set billing_order_id = excluded.billing_order_id, user_id = excluded.user_id, plan = excluded.plan, status = 'active', updated_at = now();
    end if;
  elsif _event_type in ('PAYMENT_CONFIRMED','PAYMENT_RECEIVED') then
    if subscription_id is not null then
      update public.billing_subscriptions set status = 'active', updated_at = now() where asaas_subscription_id = subscription_id returning * into target_sub;
      if found then update public.profiles set plan = target_sub.plan, updated_at = now() where id = target_sub.user_id; end if;
    end if;
    if external_ref is not null then
      update public.billing_orders set status = 'paid', paid_at = coalesce(paid_at, now()), updated_at = now() where external_reference = external_ref returning * into target_order;
      if found then update public.profiles set plan = target_order.plan, updated_at = now() where id = target_order.user_id; end if;
    end if;
  elsif _event_type = 'PAYMENT_OVERDUE' then
    if subscription_id is not null then update public.billing_subscriptions set status = 'past_due', updated_at = now() where asaas_subscription_id = subscription_id; end if;
  elsif _event_type in ('SUBSCRIPTION_INACTIVATED','SUBSCRIPTION_DELETED') then
    update public.billing_subscriptions set status = case when _event_type = 'SUBSCRIPTION_DELETED' then 'canceled' else 'inactive' end, updated_at = now()
     where asaas_subscription_id = coalesce(subscription_data->>'id', _payload->>'id') returning * into target_sub;
    if found then
      update public.profiles p set plan = 'trial', updated_at = now()
       where p.id = target_sub.user_id and p.plan = target_sub.plan
         and not exists (select 1 from public.billing_subscriptions s where s.user_id = target_sub.user_id and s.status = 'active' and s.asaas_subscription_id <> target_sub.asaas_subscription_id);
    end if;
  elsif _event_type in ('PAYMENT_REFUNDED','PAYMENT_CHARGEBACK_REQUESTED') then
    if subscription_id is not null then
      update public.billing_subscriptions set status = 'suspended', updated_at = now() where asaas_subscription_id = subscription_id returning * into target_sub;
      if found then update public.profiles set plan = 'trial', updated_at = now() where id = target_sub.user_id and plan = target_sub.plan; end if;
    elsif external_ref is not null then
      update public.billing_orders set status = 'refunded', updated_at = now() where external_reference = external_ref returning * into target_order;
      if found then update public.profiles set plan = 'trial', updated_at = now() where id = target_order.user_id and plan = target_order.plan; end if;
    end if;
  end if;
  return true;
end;
$$;
revoke all on function public.process_asaas_webhook(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.process_asaas_webhook(text, text, jsonb) to service_role;
