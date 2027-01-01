import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClaraProgressView, type ProgressData } from "./ClaraProgress";

afterEach(cleanup);
const NOW = new Date("2027-03-01T15:00:00Z");

const DATA: ProgressData = {
  profile: {
    goal: "concurso",
    exam_name: "PF",
    organ: "Polícia Federal",
    role_name: "Agente",
    board: "Cebraspe",
    exam_date: "2027-03-10",
    level: "iniciante",
    daily_minutes: 120,
    subjects: ["Português", "Matemática"],
    last_point: "Regra de três inversa",
    study_plan: "Seg: Português\nTer: Matemática",
  },
  subjects: [
    { subject: "Matemática", total: 10, correct: 7 },
    { subject: "Português", total: 4, correct: 1 },
  ],
  streakDays: 7,
  dueCount: 3,
  errors: [
    {
      id: "1",
      subject: "Matemática",
      topic: "regra de três",
      error_type: "inverteu a proporção",
      times_wrong: 2,
      next_review: "2027-03-01",
      status: "aberto",
    },
    {
      id: "2",
      subject: "Matemática",
      topic: "porcentagem",
      error_type: null,
      times_wrong: 1,
      next_review: "2027-03-20",
      status: "aberto",
    },
    {
      id: "3",
      subject: "Português",
      topic: "crase",
      error_type: "regra",
      times_wrong: 3,
      next_review: "2027-04-01",
      status: "dominado",
    },
  ],
  essays: [
    {
      created_at: "2027-02-20T10:00:00Z",
      theme: "Desinformação",
      total: 680,
      c1: 120,
      c2: 160,
      c3: 120,
      c4: 160,
      c5: 120,
      feedback: "Boa estrutura; faltou detalhar a proposta.",
    },
  ],
  usage: { tokensUsed: 248000, tokenLimit: 400000, percent: 62, level: "ok", messagesToday: 40 },
};
const noop = () => undefined;

describe("ClaraProgressView", () => {
  it("mostra sequência, revisão do dia e o limite de estudo em linguagem simples", () => {
    render(<ClaraProgressView data={DATA} now={NOW} onReview={noop} onDelete={noop} />);
    expect(screen.getByText("7 dias seguidos de estudo")).toBeTruthy();
    expect(screen.getByText("3 erros para revisar hoje")).toBeTruthy();
    expect(screen.getByText("Seu limite de estudo de hoje: 62%")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\btokens?\b|\bAPI\b|erro 4\d\d/i);
  });

  it("mostra o objetivo com os dias que faltam para a prova e o plano de estudos", () => {
    render(<ClaraProgressView data={DATA} now={NOW} onReview={noop} onDelete={noop} />);
    expect(screen.getByText("Cebraspe")).toBeTruthy();
    expect(screen.getByText(/faltam 9 dias/)).toBeTruthy();
    expect(screen.getByText("Regra de três inversa")).toBeTruthy();
    expect(document.body.textContent).toContain("Seg: Português");
  });

  it("mostra o desempenho por matéria com acertos e porcentagem", () => {
    render(<ClaraProgressView data={DATA} now={NOW} onReview={noop} onDelete={noop} />);
    expect(screen.getByText("7 de 10 (70%)")).toBeTruthy();
    expect(screen.getByText("1 de 4 (25%)")).toBeTruthy();
  });

  it("agrupa o caderno de erros por matéria, marca o que vence hoje e o que já foi dominado", () => {
    render(<ClaraProgressView data={DATA} now={NOW} onReview={noop} onDelete={noop} />);
    const notebook = screen.getByLabelText("Caderno de erros");
    expect(notebook.textContent).toContain("regra de três — inverteu a proporção");
    expect(notebook.textContent).toContain("errou 2× · revisar hoje");
    expect(notebook.textContent).toContain("revisar em 20/03/2027");
    expect(screen.getByText("dominado")).toBeTruthy();
  });

  it("redações: nota estimada, aviso de que não é oficial e comentário", () => {
    render(<ClaraProgressView data={DATA} now={NOW} onReview={noop} onDelete={noop} />);
    expect(screen.getByText("680 de 1000")).toBeTruthy();
    expect(screen.getByText(/Não é a nota oficial do INEP/)).toBeTruthy();
    expect(screen.getByText("C5: 120")).toBeTruthy();
    expect(document.body.textContent).toContain("faltou detalhar a proposta");
  });

  it('"Revisar agora" chama a ação e some quando não há nada para revisar', () => {
    const onReview = vi.fn();
    const { rerender } = render(
      <ClaraProgressView data={DATA} now={NOW} onReview={onReview} onDelete={noop} />,
    );
    fireEvent.click(screen.getByText("Revisar agora"));
    expect(onReview).toHaveBeenCalledTimes(1);
    rerender(
      <ClaraProgressView
        data={{ ...DATA, dueCount: 0 }}
        now={NOW}
        onReview={onReview}
        onDelete={noop}
      />,
    );
    expect(screen.queryByText("Revisar agora")).toBeNull();
    expect(screen.getByText("Nada para revisar hoje")).toBeTruthy();
  });

  it("apagar histórico exige confirmação dentro da página; cancelar não apaga e confirmar apaga", () => {
    const onDelete = vi.fn();
    render(<ClaraProgressView data={DATA} now={NOW} onReview={noop} onDelete={onDelete} />);
    fireEvent.click(screen.getByText("Apagar meu histórico de estudos"));
    expect(screen.getByRole("dialog").textContent).toContain("Não dá para desfazer");
    fireEvent.click(screen.getByText("Cancelar"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Apagar meu histórico de estudos"));
    fireEvent.click(screen.getByText("Apagar tudo"));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("avisa com gentileza no modo economia e quando o limite do dia acabou", () => {
    const { rerender } = render(
      <ClaraProgressView
        data={{ ...DATA, usage: { ...DATA.usage!, percent: 90, level: "economy" } }}
        now={NOW}
        onReview={noop}
        onDelete={noop}
      />,
    );
    expect(screen.getByText(/respostas mais diretas/)).toBeTruthy();
    rerender(
      <ClaraProgressView
        data={{ ...DATA, usage: { ...DATA.usage!, percent: 100, level: "exceeded" } }}
        now={NOW}
        onReview={noop}
        onDelete={noop}
      />,
    );
    expect(screen.getByText(/volta à meia-noite/)).toBeTruthy();
  });

  it("sem dados: mensagem amigável e nenhum bloco vazio", () => {
    render(
      <ClaraProgressView
        data={{ profile: null, subjects: [], streakDays: 0, dueCount: 0, errors: [], essays: [] }}
        now={NOW}
        onReview={noop}
        onDelete={noop}
      />,
    );
    expect(screen.getByTestId("empty").textContent).toContain("Resolva uma questão com a Clara");
    expect(screen.queryByLabelText("Caderno de erros")).toBeNull();
    expect(screen.queryByLabelText("Redações")).toBeNull();
  });

  it("um erro e um dia usam o singular", () => {
    render(
      <ClaraProgressView
        data={{ ...DATA, streakDays: 1, dueCount: 1 }}
        now={NOW}
        onReview={noop}
        onDelete={noop}
      />,
    );
    expect(screen.getByText("1 dia seguido de estudo")).toBeTruthy();
    expect(screen.getByText("1 erro para revisar hoje")).toBeTruthy();
  });
});
