// TESTE DO BANCO DA CLARA (isolamento entre alunos, revisao espacada, limites, orcamento).
// Como rodar (numa pasta qualquer com Node): npm install @electric-sql/pglite  e depois  node teste-sql-isolamento.cjs
// Roda os dois SQLs de supabase/migrations num PostgreSQL de teste, com papeis anon/authenticated simulando o Supabase.
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs");
const M = require("path").join(__dirname, "..", "..", "supabase", "migrations") + "/";
const A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", B = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
let pass = 0, fail = [];
const ok = (c, m) => (c ? pass++ : fail.push(m));
(async () => {
  const db = new PGlite();
  // "mini Supabase": papéis, schema auth, auth.users e auth.uid()
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');`);
  const run = async (sql) => { try { return { r: await db.query(sql) }; } catch (e) { return { e: String(e.message || e) }; } };
  const as = async (who, sql) => {
    await db.exec("reset role");
    if (who === "anon") await db.exec("set role anon");
    else { await db.exec("set role authenticated"); await db.exec(`select set_config('request.jwt.claim.sub', '${who === "none" ? "" : who}', false)`); }
    const out = await run(sql); await db.exec("reset role"); return out;
  };
  const su = async (sql) => { await db.exec("reset role"); return (await db.query(sql)).rows; };

  // T1: migrações limpas e idempotentes
  for (const f of ["20261220120000_clara_study_memory.sql", "20261220130000_clara_usage_budget.sql"]) {
    const sql = fs.readFileSync(M + f, "utf8");
    for (let i = 0; i < 2; i++) { try { await db.exec(sql); ok(true); } catch (e) { fail.push(`T1 ${f} (rodada ${i + 1}): ${e.message}`); } }
  }

  // T2: aluno A grava o que é dele; não consegue gravar em nome de B
  ok(!(await as(A, `insert into study_profiles(user_id, goal, board) values ('${A}','concurso','Cebraspe')`)).e, "T2 A grava a própria ficha");
  ok(!!(await as(A, `insert into study_profiles(user_id, goal) values ('${B}','enem')`)).e, "T2 A NÃO pode gravar ficha em nome de B");
  ok(!!(await as(A, `insert into study_events(user_id, kind, subject, correct) values ('${B}','exercicio','x',true)`)).e, "T2 A NÃO pode gravar evento em nome de B");
  ok(!(await as(A, `insert into study_events(user_id, kind, subject, correct) values ('${A}','exercicio','Matemática',false)`)).e, "T2 A grava o próprio evento");

  // T3/T4: caderno de erros e revisão espaçada 1 -> 7 -> 30 -> dominado
  const reg = `select clara_register_error('Matemática','regra de três','Q?','12','15','inverteu','proporção','ab12cd34')`;
  ok(!(await as(A, reg)).e, "T3 registrar erro");
  ok(!(await as(A, reg)).e, "T3 registrar o mesmo erro de novo");
  let e = (await su(`select * from error_notebook where user_id='${A}'`))[0];
  ok(e && e.times_wrong === 2 && e.interval_days === 1 && e.status === "aberto", "T3 reincidência soma e reinicia em 1 dia");
  const rev = (c) => as(A, `select clara_review_error('ab12cd34', ${c})`);
  await rev(true); e = (await su(`select * from error_notebook where user_id='${A}'`))[0];
  ok(e.interval_days === 7 && e.status === "aberto", "T4 acertou: 1 -> 7 dias");
  await rev(true); e = (await su(`select * from error_notebook where user_id='${A}'`))[0];
  ok(e.interval_days === 30 && e.status === "aberto", "T4 acertou: 7 -> 30 dias");
  await rev(true); e = (await su(`select * from error_notebook where user_id='${A}'`))[0];
  ok(e.status === "dominado", "T4 acertou aos 30 dias: dominado");
  await rev(false); e = (await su(`select * from error_notebook where user_id='${A}'`))[0];
  ok(e.interval_days === 1 && e.times_wrong === 3, "T4 errou na revisão: volta para 1 dia e soma erro");

  // T5: limites de dados
  ok(!!(await as(A, `insert into essays(user_id, c1) values ('${A}', 250)`)).e, "T5 nota de competência acima de 200 é recusada");
  ok(!(await as(A, `insert into essays(user_id, theme, c1,c2,c3,c4,c5,total) values ('${A}','Educação',160,160,120,140,100,680)`)).e, "T5 redação válida entra");

  // T6/T7: orçamento diário
  await as(A, `select * from clara_usage_add(1500, 1)`); await as(A, `select * from clara_usage_add(1500, 1)`);
  const today = (await as(A, `select * from clara_usage_today()`)).r.rows[0];
  ok(today && today.tokens === 3000 && today.messages === 2, "T6 consumo de hoje soma 3000 tokens e 2 mensagens");
  await as(A, `select * from clara_usage_add(99999999, 5)`);
  const capped = (await as(A, `select * from clara_usage_today()`)).r.rows[0];
  ok(capped.tokens === 3000 + 100000 && capped.messages === 3, "T6 valor absurdo é limitado (100000 tokens e 1 mensagem por chamada)");
  ok(Number((await as(A, `select * from clara_usage_total()`)).r.rows[0].tokens) === 103000, "T6 total da vida inteira");
  ok(!!(await as(A, `insert into clara_usage_daily(user_id, day, tokens) values ('${A}', current_date + 1, 0)`)).e, "T7 aluno NÃO insere direto no consumo");
  ok((await as(A, `update clara_usage_daily set tokens = 0 where user_id = '${A}'`)).e !== undefined, "T7 aluno NÃO zera o próprio consumo");
  ok(!!(await as(A, `delete from clara_usage_daily where user_id = '${A}'`)).e, "T7 aluno NÃO apaga o próprio consumo");
  ok(!!(await as(A, `select clara_usage_add(-50, -3)`)).e === false && (await as(A, `select * from clara_usage_today()`)).r.rows[0].tokens === 103000, "T7 valores negativos não diminuem o consumo");

  // T8: o aluno B não enxerga nem mexe em nada do A
  for (const t of ["study_profiles", "study_events", "error_notebook", "essays", "clara_usage_daily"]) {
    const n = (await as(B, `select count(*)::int c from ${t}`)).r.rows[0].c; ok(n === 0, `T8 B vê 0 linhas de ${t} (viu ${n})`);
  }
  await as(B, `update study_profiles set level='hack' where user_id='${A}'`); ok((await su(`select level from study_profiles where user_id='${A}'`))[0].level === null, "T8 B NÃO altera a ficha de A");
  await as(B, `delete from error_notebook where user_id='${A}'`); ok((await su(`select count(*)::int c from error_notebook where user_id='${A}'`))[0].c === 1, "T8 B NÃO apaga erros de A");
  await as(B, `select clara_review_error('ab12cd34', true)`); ok((await su(`select interval_days from error_notebook where user_id='${A}'`))[0].interval_days === 1, "T8 B NÃO avança a revisão de A");
  await as(B, `select clara_delete_my_study_data()`); ok((await su(`select count(*)::int c from study_profiles where user_id='${A}'`))[0].c === 1, "T8 B apagando o próprio histórico NÃO apaga o de A");

  // T9: anônimo e sem login
  ok(!!(await as("anon", `select * from study_profiles`)).e, "T9 anônimo NÃO lê a ficha");
  ok(!!(await as("anon", `select * from clara_usage_today()`)).e, "T9 anônimo NÃO chama as funções");
  ok(!!(await as("none", `select * from clara_usage_add(10,1)`)).e, "T9 sem login a função recusa");

  // T10: apagar histórico de estudos NÃO zera o consumo do dia
  await as(A, `select clara_delete_my_study_data()`);
  for (const t of ["study_profiles", "study_events", "error_notebook", "essays"]) ok((await su(`select count(*)::int c from ${t} where user_id='${A}'`))[0].c === 0, `T10 ${t} apagado`);
  ok(Number((await as(A, `select * from clara_usage_total()`)).r.rows[0].tokens) === 103000, "T10 o consumo do dia permanece depois de apagar o histórico");

  console.log(`PASSOU: ${pass} verificações`); console.log(fail.length ? "FALHOU:\n - " + fail.join("\n - ") : "Nenhuma falha.");
  process.exit(fail.length ? 1 : 0);
})();
