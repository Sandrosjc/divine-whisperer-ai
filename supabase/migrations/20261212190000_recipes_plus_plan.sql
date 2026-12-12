-- Produto exclusivo Receitas Chequetto; não altera o catálogo global de planos.
alter table public.billing_orders
  drop constraint if exists billing_orders_plan_check;
alter table public.billing_orders
  add constraint billing_orders_plan_check
  check (plan in ('social','student','culinary','recipes_plus','family','smart_home','professionals','business'));

alter table public.billing_subscriptions
  drop constraint if exists billing_subscriptions_plan_check;
alter table public.billing_subscriptions
  add constraint billing_subscriptions_plan_check
  check (plan in ('social','student','culinary','recipes_plus','family','smart_home','professionals','business'));

-- Plano exclusivo recebe limite pago próprio, sem alterar a franquia gratuita ou outros planos.
create or replace function public.consume_chat_message(_content text, _limit integer default 500)
returns table (allowed boolean, used integer, plan text)
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  user_plan text;
  used_now int;
  today date := (now() at time zone 'utc')::date;
  cap int;
  bonus int;
begin
  if uid is null then raise exception 'unauthorized' using errcode='42501'; end if;
  if _content is null or length(btrim(_content))=0 then raise exception 'invalid' using errcode='22023'; end if;

  select p.plan::text into user_plan from public.profiles p where p.id=uid;
  user_plan:=coalesce(user_plan,'trial');

  if user_plan='suspended' then return query select false,0,user_plan; return; end if;
  if user_plan='lifetime' then
    insert into public.chat_messages(user_id,role,content) values(uid,'user',left(_content,8000));
    return query select true,0,user_plan; return;
  end if;

  cap:=case user_plan
    when 'social' then 50
    when 'student' then 70
    when 'family' then 100
    when 'smart_home' then 150
    when 'recipes_plus' then 150
    when 'professionals' then 200
    when 'business' then 500
    else 15
  end;

  insert into public.user_daily_usage(user_id,day,count) values(uid,today,0) on conflict do nothing;
  update public.user_daily_usage set count=count+1
    where user_id=uid and day=today and count<cap returning count into used_now;

  if used_now is not null then
    insert into public.chat_messages(user_id,role,content) values(uid,'user',left(_content,8000));
    return query select true,used_now,user_plan; return;
  end if;

  select count into used_now from public.user_daily_usage where user_id=uid and day=today;
  used_now:=coalesce(used_now,cap);

  update public.referral_credits set balance=balance-1,updated_at=now()
    where user_id=uid and balance>0 returning balance into bonus;
  if bonus is not null then
    insert into public.chat_messages(user_id,role,content) values(uid,'user',left(_content,8000));
    return query select true,used_now,user_plan; return;
  end if;
  return query select false,used_now,user_plan;
end;
$$;
revoke all on function public.consume_chat_message(text,integer) from public,anon;
grant execute on function public.consume_chat_message(text,integer) to authenticated;
