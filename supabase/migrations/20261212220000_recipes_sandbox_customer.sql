-- Keep Asaas Sandbox customer IDs separate from production customers.
alter table public.profiles
  add column if not exists asaas_sandbox_customer_id text;
