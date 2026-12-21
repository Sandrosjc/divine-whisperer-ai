-- Memória de estudo da Professora Clara.
-- 100% ADITIVA: cria tabelas e funções novas. Não altera nenhuma tabela, função, política ou rota que já existe
-- (pagamentos, perfis, chat, cotas). Cada linha pertence a um aluno e só ele (via login) consegue ler ou gravar.

-- ---------- Ficha do aluno ----------
create table if not exists public.study_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goal text check (goal in ('concurso', 'enem')),
  exam_name text check (char_length(exam_name) <= 120),
  organ text check (char_length(organ) <= 120),
  role_name text check (char_length(role_name) <= 120),
  board text check (char_length(board) <= 60),
  exam_date date,
  level text check (char_length(level) <= 60),
  daily_minutes int check (daily_minutes between 0 and 1440),
  subjects text[] not null default '{}',
  study_plan text check (char_length(study_plan) <= 4000),
  last_point text check (char_length(last_point) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Registro de cada exercício / simulado / aula ----------
create table if not exists public.study_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('exercicio', 'simulado', 'aula', 'diagnostico')),
  subject text check (char_length(subject) <= 60),
  topic text check (char_length(topic) <= 120),
  correct boolean,
  created_at timestamptz not null default now()
);
create index if not exists study_events_user_created_idx on public.study_events (user_id, created_at desc);

-- ---------- Caderno de erros (com revisão espaçada: 1, 7 e 30 dias) ----------
create table if not exists public.error_notebook (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(subject) <= 60),
  topic text check (char_length(topic) <= 120),
  question text check (char_length(question) <= 2000),
  student_answer text check (char_length(student_answer) <= 1000),
  correct_answer text check (char_length(correct_answer) <= 1000),
  explanation text check (char_length(explanation) <= 1500),
  error_type text check (char_length(error_type) <= 200),
  times_wrong int not null default 1,
  interval_days int not null default 1,
  next_review date not null default (current_date + 1),
  status text not null default 'aberto' check (status in ('aberto', 'dominado')),
  fingerprint text not null check (char_length(fingerprint) <= 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, fingerprint)
);
create index if not exists error_notebook_user_review_idx on public.error_notebook (user_id, status, next_review);

-- ---------- Redações (nota estimada, nunca oficial) ----------
create table if not exists public.essays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  theme text check (char_length(theme) <= 300),
  body text check (char_length(body) <= 12000),
  c1 int check (c1 between 0 and 200),
  c2 int check (c2 between 0 and 200),
  c3 int check (c3 between 0 and 200),
  c4 int check (c4 between 0 and 200),
  c5 int check (c5 between 0 and 200),
  total int check (total between 0 and 1000),
  feedback text check (char_length(feedback) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists essays_user_created_idx on public.essays (user_id, created_at desc);

-- ---------- Atualiza updated_at sozinho ----------
create or replace function public.clara_touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists clara_touch_study_profiles on public.study_profiles;
create trigger clara_touch_study_profiles before update on public.study_profiles
  for each row execute function public.clara_touch_updated_at();
drop trigger if exists clara_touch_error_notebook on public.error_notebook;
create trigger clara_touch_error_notebook before update on public.error_notebook
  for each row execute function public.clara_touch_updated_at();

-- ---------- Segurança: cada aluno só enxerga e altera o que é dele ----------
alter table public.study_profiles enable row level security;
alter table public.study_events enable row level security;
alter table public.error_notebook enable row level security;
alter table public.essays enable row level security;

do $$
declare t text;
begin
  foreach t in array array['study_profiles', 'study_events', 'error_notebook', 'essays'] loop
    execute format('drop policy if exists "%1$s_own_select" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_own_insert" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_own_update" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_own_delete" on public.%1$s', t);
    execute format('create policy "%1$s_own_select" on public.%1$s for select to authenticated using (auth.uid() = user_id)', t);
    execute format('create policy "%1$s_own_insert" on public.%1$s for insert to authenticated with check (auth.uid() = user_id)', t);
    execute format('create policy "%1$s_own_update" on public.%1$s for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('create policy "%1$s_own_delete" on public.%1$s for delete to authenticated using (auth.uid() = user_id)', t);
    execute format('revoke all on public.%1$s from anon', t);
    execute format('grant select, insert, update, delete on public.%1$s to authenticated', t);
  end loop;
end $$;

-- ---------- Funções (rodam com a identidade do aluno; a segurança acima continua valendo) ----------
-- Registra um erro novo ou, se o mesmo erro voltar, soma a reincidência e reinicia a revisão em 1 dia.
create or replace function public.clara_register_error(
  _subject text, _topic text, _question text, _student_answer text,
  _correct_answer text, _explanation text, _error_type text, _fingerprint text
) returns void language plpgsql security invoker set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  insert into public.error_notebook
    (user_id, subject, topic, question, student_answer, correct_answer, explanation, error_type, fingerprint)
  values
    (uid, left(_subject, 60), left(_topic, 120), left(_question, 2000), left(_student_answer, 1000),
     left(_correct_answer, 1000), left(_explanation, 1500), left(_error_type, 200), left(_fingerprint, 16))
  on conflict (user_id, fingerprint) do update set
    times_wrong = public.error_notebook.times_wrong + 1,
    interval_days = 1,
    next_review = current_date + 1,
    status = 'aberto',
    student_answer = coalesce(excluded.student_answer, public.error_notebook.student_answer),
    error_type = coalesce(excluded.error_type, public.error_notebook.error_type);
end $$;

-- Resultado de uma revisão: acertou avança 1 → 7 → 30 dias e depois vira "dominado"; errou volta para 1 dia.
create or replace function public.clara_review_error(_fingerprint text, _correct boolean)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update public.error_notebook set
    times_wrong = case when _correct then times_wrong else times_wrong + 1 end,
    interval_days = case when not _correct then 1 when interval_days < 7 then 7 when interval_days < 30 then 30 else interval_days end,
    next_review = case when not _correct then current_date + 1 when interval_days < 7 then current_date + 7 when interval_days < 30 then current_date + 30 else current_date + 90 end,
    status = case when _correct and interval_days >= 30 then 'dominado' else 'aberto' end
  where user_id = auth.uid() and fingerprint = _fingerprint;
end $$;

-- Botão "apagar meu histórico de estudos": o aluno apaga só o que é dele.
create or replace function public.clara_delete_my_study_data()
returns void language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from public.essays where user_id = auth.uid();
  delete from public.error_notebook where user_id = auth.uid();
  delete from public.study_events where user_id = auth.uid();
  delete from public.study_profiles where user_id = auth.uid();
end $$;

revoke execute on function public.clara_register_error(text, text, text, text, text, text, text, text) from public, anon;
revoke execute on function public.clara_review_error(text, boolean) from public, anon;
revoke execute on function public.clara_delete_my_study_data() from public, anon;
grant execute on function public.clara_register_error(text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.clara_review_error(text, boolean) to authenticated;
grant execute on function public.clara_delete_my_study_data() to authenticated;
