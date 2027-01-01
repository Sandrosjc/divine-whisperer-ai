import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Formato devolvido por GET /api/clara/progress (cópia só dos tipos, para a tela não importar código de servidor). */
export type ProgressData = {
  profile: {
    goal?: string | null;
    exam_name?: string | null;
    organ?: string | null;
    role_name?: string | null;
    board?: string | null;
    exam_date?: string | null;
    level?: string | null;
    daily_minutes?: number | null;
    subjects?: string[] | null;
    last_point?: string | null;
    study_plan?: string | null;
  } | null;
  subjects: { subject: string; total: number; correct: number }[];
  streakDays: number;
  dueCount: number;
  errors: {
    id: string;
    subject: string;
    topic: string | null;
    error_type: string | null;
    times_wrong: number;
    next_review: string;
    status: string;
  }[];
  essays: {
    created_at: string;
    theme: string | null;
    total: number | null;
    c1: number | null;
    c2: number | null;
    c3: number | null;
    c4: number | null;
    c5: number | null;
    feedback?: string | null;
  }[];
  usage?: {
    tokensUsed: number;
    tokenLimit: number;
    percent: number;
    level: "ok" | "economy" | "exceeded";
    messagesToday: number;
  };
};

const card = "rounded-xl border bg-card p-4 text-card-foreground shadow-sm";
const dateBR = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Bar({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="h-2 w-full rounded bg-muted" role="img" aria-label={label}>
      <div
        className="h-2 rounded bg-primary"
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </div>
  );
}

function daysUntil(isoDate: string, now: Date = new Date()): number {
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  return Math.max(0, Math.round((Date.parse(isoDate) - Date.parse(today)) / 86400000));
}

export function ClaraProgressView({
  data,
  now = new Date(),
  onReview,
  onDelete,
  deleting = false,
}: {
  data: ProgressData;
  now?: Date;
  onReview: () => void;
  onDelete: () => void;
  deleting?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const p = data.profile;
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const empty =
    !p && data.subjects.length === 0 && data.errors.length === 0 && data.essays.length === 0;
  const bySubject = new Map<string, ProgressData["errors"]>();
  for (const e of data.errors) bySubject.set(e.subject, [...(bySubject.get(e.subject) ?? []), e]);
  const u = data.usage;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Meu progresso</h1>

      {empty && (
        <section className={card} data-testid="empty">
          <p>
            Ainda não temos dados do seu estudo. Resolva uma questão com a Clara e volte aqui para
            ver sua evolução.
          </p>
        </section>
      )}

      <section className={`${card} grid gap-3 sm:grid-cols-2`} aria-label="Hoje">
        <div>
          <p className="text-sm text-muted-foreground">Sequência de estudo</p>
          <p className="text-lg font-medium">
            {plural(data.streakDays, "dia seguido", "dias seguidos")} de estudo
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Revisão do dia</p>
          {data.dueCount > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-medium">
                {plural(data.dueCount, "erro", "erros")} para revisar hoje
              </p>
              <Button type="button" size="sm" onClick={onReview}>
                Revisar agora
              </Button>
            </div>
          ) : (
            <p className="text-lg font-medium">Nada para revisar hoje</p>
          )}
        </div>
        {u && (
          <div className="sm:col-span-2">
            <p className="text-sm text-muted-foreground">
              Seu limite de estudo de hoje: {u.percent}%
            </p>
            <Bar pct={u.percent} label={`Limite de estudo de hoje: ${u.percent}%`} />
            {u.level === "economy" && (
              <p className="mt-1 text-xs text-muted-foreground">
                Hoje vou caprichar em respostas mais diretas para o seu dia render.
              </p>
            )}
            {u.level === "exceeded" && (
              <p className="mt-1 text-xs text-muted-foreground">
                Seu limite de hoje acabou e ele volta à meia-noite.
              </p>
            )}
          </div>
        )}
      </section>

      {p && (
        <section className={card} aria-label="Seu objetivo">
          <h2 className="mb-2 text-lg font-medium">Seu objetivo</h2>
          <dl className="grid gap-1 text-sm sm:grid-cols-2">
            {p.goal && (
              <>
                <dt className="text-muted-foreground">Foco</dt>
                <dd>{p.goal === "enem" ? "ENEM" : "Concurso público"}</dd>
              </>
            )}
            {(p.exam_name || p.organ || p.role_name) && (
              <>
                <dt className="text-muted-foreground">Concurso</dt>
                <dd>{[p.exam_name, p.organ, p.role_name].filter(Boolean).join(" / ")}</dd>
              </>
            )}
            {p.board && (
              <>
                <dt className="text-muted-foreground">Banca</dt>
                <dd>{p.board}</dd>
              </>
            )}
            {p.exam_date && (
              <>
                <dt className="text-muted-foreground">Prova</dt>
                <dd>
                  {dateBR(p.exam_date)} (faltam {plural(daysUntil(p.exam_date, now), "dia", "dias")}
                  )
                </dd>
              </>
            )}
            {p.level && (
              <>
                <dt className="text-muted-foreground">Nível</dt>
                <dd>{p.level}</dd>
              </>
            )}
            {!!p.daily_minutes && (
              <>
                <dt className="text-muted-foreground">Tempo por dia</dt>
                <dd>{p.daily_minutes} minutos</dd>
              </>
            )}
            {!!p.subjects?.length && (
              <>
                <dt className="text-muted-foreground">Disciplinas</dt>
                <dd>{p.subjects.join(", ")}</dd>
              </>
            )}
            {p.last_point && (
              <>
                <dt className="text-muted-foreground">Onde parou</dt>
                <dd>{p.last_point}</dd>
              </>
            )}
          </dl>
          {p.study_plan && (
            <div className="mt-3">
              <h3 className="text-sm font-medium">Seu plano de estudos</h3>
              <p className="whitespace-pre-wrap text-sm">{p.study_plan}</p>
            </div>
          )}
        </section>
      )}

      {data.subjects.length > 0 && (
        <section className={card} aria-label="Desempenho por matéria">
          <h2 className="mb-2 text-lg font-medium">Desempenho por matéria</h2>
          <ul className="space-y-3">
            {data.subjects.map((s) => {
              const pct = s.total ? Math.round((s.correct / s.total) * 100) : 0;
              return (
                <li key={s.subject}>
                  <div className="flex justify-between text-sm">
                    <span>{s.subject}</span>
                    <span>
                      {s.correct} de {s.total} ({pct}%)
                    </span>
                  </div>
                  <Bar pct={pct} label={`${s.subject}: ${pct}% de acertos`} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {data.errors.length > 0 && (
        <section className={card} aria-label="Caderno de erros">
          <h2 className="mb-2 text-lg font-medium">Caderno de erros</h2>
          {[...bySubject.entries()].map(([subject, list]) => (
            <div key={subject} className="mb-3">
              <h3 className="text-sm font-medium">{subject}</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {list.map((e) => (
                  <li
                    key={e.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-1"
                  >
                    <span>
                      {e.topic ?? "Sem assunto"}
                      {e.error_type ? ` — ${e.error_type}` : ""}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {e.status === "dominado" ? (
                        <b className="rounded bg-muted px-1.5 py-0.5 text-foreground">dominado</b>
                      ) : (
                        <>
                          errou {e.times_wrong}× ·{" "}
                          {e.next_review.slice(0, 10) <= today
                            ? "revisar hoje"
                            : `revisar em ${dateBR(e.next_review)}`}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {data.essays.length > 0 && (
        <section className={card} aria-label="Redações">
          <h2 className="mb-1 text-lg font-medium">Redações</h2>
          <p className="mb-2 text-xs text-muted-foreground">
            A nota da Clara é uma estimativa pedagógica pelas 5 competências do ENEM. Não é a nota
            oficial do INEP.
          </p>
          <ul className="space-y-3">
            {data.essays.map((e, i) => (
              <li key={`${e.created_at}-${i}`}>
                <div className="flex justify-between text-sm">
                  <span>
                    {e.theme ?? "Sem tema"} · {dateBR(e.created_at)}
                  </span>
                  <span>{e.total ?? "-"} de 1000</span>
                </div>
                <div className="mt-1 grid grid-cols-5 gap-1">
                  {[e.c1, e.c2, e.c3, e.c4, e.c5].map((n, k) => (
                    <div key={k} className="text-center text-[11px]">
                      <Bar
                        pct={((n ?? 0) / 200) * 100}
                        label={`Competência ${k + 1}: ${n ?? 0} de 200`}
                      />
                      C{k + 1}: {n ?? 0}
                    </div>
                  ))}
                </div>
                {e.feedback && (
                  <details className="mt-1 text-sm">
                    <summary className="cursor-pointer">Ver comentário</summary>
                    <p className="whitespace-pre-wrap">{e.feedback}</p>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card} aria-label="Privacidade">
        <h2 className="mb-1 text-lg font-medium">Seus dados de estudo</h2>
        <p className="mb-2 text-sm text-muted-foreground">
          Você pode apagar tudo o que a Clara guardou sobre o seu estudo quando quiser.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirming(true)}
          disabled={deleting}
        >
          Apagar meu histórico de estudos
        </Button>
      </section>

      {confirming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-xl bg-background p-4 shadow-lg">
            <h2 id="del-title" className="text-lg font-medium">
              Apagar histórico de estudos?
            </h2>
            <p className="mt-1 text-sm">
              Isso apaga sua ficha, exercícios, caderno de erros e redações. Não dá para desfazer.
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleting}
                onClick={() => {
                  setConfirming(false);
                  onDelete();
                }}
              >
                Apagar tudo
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
