-- Orçamento diário da Clara (tokens e mensagens por aluno).
-- 100% ADITIVA: cria uma tabela e duas funções novas. Não altera nada que já existe.
-- O "dia" vale no fuso de São Paulo (vira à meia-noite no Brasil).
-- O aluno só LÊ o próprio consumo; quem soma é a função abaixo, que só mexe na linha do próprio aluno e não aceita
-- valores absurdos. Assim ele não consegue zerar nem diminuir o próprio consumo.
-- Apagar o histórico de estudos NÃO zera o consumo do dia.

create table if not exists public.clara_usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  tokens int not null default 0 check (tokens >= 0),
  messages int not null default 0 check (messages >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.clara_usage_daily enable row level security;
drop policy if exists "clara_usage_daily_own_select" on public.clara_usage_daily;
create policy "clara_usage_daily_own_select" on public.clara_usage_daily
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.clara_usage_daily from anon;
revoke insert, update, delete on public.clara_usage_daily from authenticated;
grant select on public.clara_usage_daily to authenticated;

-- Quanto o aluno já usou hoje.
create or replace function public.clara_usage_today()
returns table (tokens int, messages int)
language sql security invoker set search_path = public as $$
  select coalesce(sum(u.tokens), 0)::int, coalesce(sum(u.messages), 0)::int
  from public.clara_usage_daily u
  where u.user_id = auth.uid()
    and u.day = (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Soma o consumo de uma resposta (só soma; limita cada chamada para evitar valores absurdos).
create or replace function public.clara_usage_add(_tokens int, _messages int default 1)
returns table (tokens int, messages int)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  insert into public.clara_usage_daily as u (user_id, day, tokens, messages)
  values (uid, d, least(greatest(coalesce(_tokens, 0), 0), 100000), least(greatest(coalesce(_messages, 0), 0), 1))
  on conflict (user_id, day) do update set
    tokens = u.tokens + excluded.tokens,
    messages = u.messages + excluded.messages,
    updated_at = now();
  return query select u.tokens, u.messages from public.clara_usage_daily u where u.user_id = uid and u.day = d;
end $$;

-- Quanto o aluno já usou NO TOTAL (serve para a amostra gratuita única).
create or replace function public.clara_usage_total()
returns table (tokens bigint, messages bigint)
language sql security invoker set search_path = public as $$
  select coalesce(sum(u.tokens), 0)::bigint, coalesce(sum(u.messages), 0)::bigint
  from public.clara_usage_daily u
  where u.user_id = auth.uid();
$$;

revoke execute on function public.clara_usage_total() from public, anon;
grant execute on function public.clara_usage_total() to authenticated;
revoke execute on function public.clara_usage_today() from public, anon;
revoke execute on function public.clara_usage_add(int, int) from public, anon;
grant execute on function public.clara_usage_today() to authenticated;
grant execute on function public.clara_usage_add(int, int) to authenticated;
