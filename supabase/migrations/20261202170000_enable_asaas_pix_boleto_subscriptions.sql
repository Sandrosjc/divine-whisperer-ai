-- Checkout recorrente por cartão, Pix e boleto via API de Assinaturas Asaas.
-- Aplicar no Supabase antes de habilitar o novo fluxo no ambiente de produção.

alter table public.profiles
  add column if not exists asaas_customer_id text;

create unique index if not exists profiles_asaas_customer_id_uidx
  on public.profiles (asaas_customer_id)
  where asaas_customer_id is not null;

alter table public.billing_orders
  add column if not exists billing_period text not null default 'monthly',
  add column if not exists payment_method text not null default 'CREDIT_CARD',
  add column if not exists asaas_customer_id text,
  add column if not exists asaas_payment_id text;

alter table public.billing_orders
  drop constraint if exists billing_orders_billing_period_check;
alter table public.billing_orders
  add constraint billing_orders_billing_period_check
  check (billing_period in ('monthly', 'quarterly', 'annual'));

alter table public.billing_orders
  drop constraint if exists billing_orders_payment_method_check;
alter table public.billing_orders
  add constraint billing_orders_payment_method_check
  check (payment_method in ('CREDIT_CARD', 'PIX', 'BOLETO'));

create index if not exists billing_orders_subscription_idx
  on public.billing_orders (asaas_subscription_id)
  where asaas_subscription_id is not null;

-- A função existente process_asaas_webhook já libera o plano apenas em
-- CHECKOUT_PAID / PAYMENT_CONFIRMED / PAYMENT_RECEIVED e usa o vínculo
-- asaas_subscription_id para identificar cobranças recorrentes.
-- O backend também grava o vínculo local logo após criar a assinatura.
