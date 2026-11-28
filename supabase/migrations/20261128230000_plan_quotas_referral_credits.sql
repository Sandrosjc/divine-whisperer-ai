-- Chequetto approved daily plan quotas + referral message credits.
create table if not exists public.referral_credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
alter table public.referral_credits enable row level security;
create policy "read own referral credits" on public.referral_credits for select to authenticated using (user_id = auth.uid());

create table if not exists public.referral_events (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_id uuid not null unique references auth.users(id) on delete cascade,
  referred_ip_hash text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  credits_awarded integer not null default 0,
  reason text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.referral_events enable row level security;
create policy "read own referral events" on public.referral_events for select to authenticated using (referrer_id = auth.uid());

-- Privileged award function: call only from trusted server-side validation after
-- verified signup, distinct IP check, anti-duplicate review and account confirmation.
create or replace function public.award_referral_credits(_referrer uuid, _referred uuid, _ip_hash text)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if _referrer is null or _referred is null or _referrer = _referred or length(coalesce(_ip_hash,'')) < 32 then return false; end if;
  if exists(select 1 from public.referral_events where referred_id=_referred) then return false; end if;
  insert into public.referral_events(referrer_id,referred_id,referred_ip_hash,status,credits_awarded,reason,reviewed_at)
  values(_referrer,_referred,_ip_hash,'approved',5,'validated by trusted server',now());
  insert into public.referral_credits(user_id,balance) values(_referrer,5)
  on conflict(user_id) do update set balance=public.referral_credits.balance+5,updated_at=now();
  return true;
end $$;
revoke all on function public.award_referral_credits(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.award_referral_credits(uuid,uuid,text) to service_role;

create or replace function public.consume_chat_message(_content text, _limit int default 500)
returns table (allowed boolean, used int, plan text)
language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); user_plan text; used_now int; today date:=(now() at time zone 'utc')::date; cap int; bonus int;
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
 cap:=case user_plan when 'social' then 50 when 'student' then 70 when 'family' then 100 when 'smart_home' then 150 when 'professionals' then 200 when 'business' then 500 else 10 end;
 insert into public.user_daily_usage(user_id,day,count) values(uid,today,0) on conflict do nothing;
 -- Atomic increment under concurrency: never exceed the plan cap.
 update public.user_daily_usage set count=count+1
   where user_id=uid and day=today and count<cap returning count into used_now;
 if used_now is not null then
   insert into public.chat_messages(user_id,role,content) values(uid,'user',left(_content,8000));
   return query select true,used_now,user_plan; return;
 end if;
 select count into used_now from public.user_daily_usage where user_id=uid and day=today;
 used_now:=coalesce(used_now,cap);
 -- Referral credit is a separate, atomic balance and is consumed only after daily quota.
 update public.referral_credits set balance=balance-1,updated_at=now()
   where user_id=uid and balance>0 returning balance into bonus;
 if bonus is not null then
   insert into public.chat_messages(user_id,role,content) values(uid,'user',left(_content,8000));
   return query select true,used_now,user_plan; return;
 end if;
 return query select false,used_now,user_plan;
end $$;
revoke all on function public.consume_chat_message(text,int) from public,anon;
grant execute on function public.consume_chat_message(text,int) to authenticated;
