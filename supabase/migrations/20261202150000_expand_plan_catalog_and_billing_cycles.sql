-- Expande o catálogo de planos e registra a periodicidade escolhida no pedido.
-- Aplicar no Supabase antes de testar o novo checkout.

alter table public.billing_orders
  add column if not exists billing_cycle text not null default 'MONTHLY';

alter table public.billing_orders
  drop constraint if exists billing_orders_plan_check;
alter table public.billing_orders
  add constraint billing_orders_plan_check
  check (plan in ('social','student','culinary','family','smart_home','professionals','business'));

alter table public.billing_orders
  drop constraint if exists billing_orders_billing_cycle_check;
alter table public.billing_orders
  add constraint billing_orders_billing_cycle_check
  check (billing_cycle in ('MONTHLY','QUARTERLY','YEARLY'));

alter table public.billing_subscriptions
  drop constraint if exists billing_subscriptions_plan_check;
alter table public.billing_subscriptions
  add constraint billing_subscriptions_plan_check
  check (plan in ('social','student','culinary','family','smart_home','professionals','business'));
