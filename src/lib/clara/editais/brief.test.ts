import { describe, expect, it, vi } from "vitest";
import { prepararContextoEditais } from "./brief";

describe("prepararContextoEditais — leitura de link", () => {
  it("usa deps.fetchText quando allowFetch está ativo", async () => {
    const url = "https://exemplo.gov.br/edital.pdf";
    const fetchText = vi.fn(async () =>
      [
        "CONTEÚDO PROGRAMÁTICO",
        "LÍNGUA PORTUGUESA",
        "1 Interpretação de textos.",
        "2 Ortografia oficial.",
      ].join("\n"),
    );

    const result = await prepararContextoEditais(
      `Analise este edital do concurso: ${url}`,
      { allowFetch: true, fetchText },
    );

    expect(fetchText).toHaveBeenCalledTimes(1);
    expect(fetchText).toHaveBeenCalledWith(url);
    expect(result?.kind).toBe("link");
    expect(result?.context).toContain("ANÁLISE 80/20 DO EDITAL");
  });

  it("trata falha de rede ao ler link sem interromper a execução", async () => {
    const url = "https://exemplo.gov.br/edital.pdf";
    const fetchText = vi.fn(async () => {
      throw new Error("falha de rede");
    });

    const result = await prepararContextoEditais(
      `Analise este edital do concurso: ${url}`,
      { allowFetch: true, fetchText },
    );

    expect(fetchText).toHaveBeenCalledTimes(1);
    expect(fetchText).toHaveBeenCalledWith(url);
    expect(result?.kind).toBe("link");
    expect(result?.context).toContain("Não consegui ler o link do edital");
    expect(result?.context).toContain("colar o texto do CONTEÚDO PROGRAMÁTICO");
  });
});
