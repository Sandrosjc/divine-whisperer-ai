-- Corrige o campo exigido pelo onboarding e pelo checkout Asaas.
-- A tabela profiles original tinha birth_date, mas o fluxo atual grava e valida age.
alter table public.profiles
  add column if not exists age integer;

alter table public.profiles
  drop constraint if exists profiles_age_range_check;

alter table public.profiles
  add constraint profiles_age_range_check
  check (age is null or age between 5 and 120);
