-- Correct Chequetto free quota: guest trial is 5; onboarding seeds 5 used,
-- so the new account has 10 remaining on day one (15 total). Following days reset to 15.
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
  today date := (now() at time zone 'utc')::date;
begin
  if uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if _full_name is null or length(btrim(_full_name)) < 2 or length(_full_name) > 120 then raise exception 'invalid name' using errcode = '22023'; end if;
  if _age is null or _age < 5 or _age > 120 then raise exception 'invalid age' using errcode = '22023'; end if;
  if _language is null or length(_language) > 20 then raise exception 'invalid language' using errcode = '22023'; end if;
  if _guest_messages is null or jsonb_typeof(_guest_messages) <> 'array' or jsonb_array_length(_guest_messages) > 12 then raise exception 'invalid guest history' using errcode = '22023'; end if;

  select * into current_profile from public.profiles where id = uid for update;
  if not found then raise exception 'profile missing' using errcode = 'P0002'; end if;

  if current_profile.onboarded and nullif(btrim(current_profile.full_name), '') is not null and current_profile.age is not null then
    return true;
  end if;

  update public.profiles
     set full_name = btrim(_full_name), age = _age, language = _language,
         welcome_message = left(coalesce(_welcome_message, ''), 12000),
         onboarded = true, updated_at = now()
   where id = uid;

  -- Guest quota is 5. When the visitor completes signup at the lock screen,
  -- carry those 5 used messages into today's authenticated quota.
  insert into public.user_daily_usage(user_id, day, count)
  values(uid, today, 5)
  on conflict (user_id, day) do nothing;

  for item in select value from jsonb_array_elements(_guest_messages)
  loop
    msg_role := item->>'role';
    msg_content := btrim(item->>'content');
    if msg_role in ('user', 'assistant') and msg_content is not null and length(msg_content) between 1 and 6000 then
      insert into public.chat_messages(user_id, role, content) values(uid, msg_role, msg_content);
    end if;
  end loop;

  if nullif(btrim(_welcome_message), '') is not null then
    insert into public.chat_messages(user_id, role, content) values(uid, 'assistant', left(_welcome_message, 12000));
  end if;
  return true;
end;
$$;

-- Enforce 15 daily free messages in the database (not only in the UI/API).
create or replace function public.consume_chat_message(_content text, _limit int default 500)
returns table (allowed boolean, used int, plan text)
language plpgsql security definer set search_path=public as $$
declare
 uid uuid:=auth.uid();
 user_plan text;
 used_now int;
 today date:=(now() at time zone 'utc')::date;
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
 cap:=case user_plan when 'social' then 50 when 'student' then 70 when 'family' then 100 when 'smart_home' then 150 when 'professionals' then 200 when 'business' then 500 else 15 end;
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
end $$;
revoke all on function public.complete_user_onboarding(text,int,text,text,jsonb) from public, anon;
grant execute on function public.complete_user_onboarding(text,int,text,text,jsonb) to authenticated;
revoke all on function public.consume_chat_message(text,int) from public,anon;
grant execute on function public.consume_chat_message(text,int) to authenticated;
