import { afterEach, describe, expect, it, vi } from "vitest";
import {
  compareTerms,
  found,
  isFound,
  missing,
  parseTermId,
  valueOr,
  DISCIPLINE_STATUSES,
  DISCIPLINE_STATUS_LABEL,
} from "@/core/domain";
import { AppError, ERROR_CODES, getUserMessage, toAppError, USER_MESSAGES } from "@/core/errors";
import { logEvent, sanitizeMeta, setLogSink } from "@/core/logging/logger";
import { formatBytes } from "@/lib/format";

describe("Field<T>", () => {
  it("diferencia dado encontrado de ausente", () => {
    expect(isFound(found(8.5))).toBe(true);
    expect(isFound(missing())).toBe(false);
    expect(valueOr(found(7), "—")).toBe(7);
    expect(valueOr(missing<number>("sem CRA"), "—")).toBe("—");
  });
  it("preserva o texto original quando informado", () => {
    expect(found(9, "9,0")).toEqual({ status: "found", value: 9, raw: "9,0" });
  });
});

describe("períodos letivos", () => {
  it("interpreta '2023.1'", () => expect(parseTermId("2023.1")).toEqual({ id: "2023.1", year: 2023, period: 1 }));
  it("tolera espaços", () => expect(parseTermId(" 2024.2 ")?.id).toBe("2024.2"));
  it.each(["2023", "23.1", "2023/1", "abc", "1800.1", ""])("rejeita %s", (t) => expect(parseTermId(t)).toBeNull());
  it("ordena cronologicamente", () => {
    const terms = ["2024.1", "2023.2", "2023.1"].map((t) => parseTermId(t)!);
    expect(terms.sort(compareTerms).map((t) => t.id)).toEqual(["2023.1", "2023.2", "2024.1"]);
  });
});

describe("situações de disciplina", () => {
  it("toda situação tem rótulo em português", () => {
    for (const s of DISCIPLINE_STATUSES) expect(DISCIPLINE_STATUS_LABEL[s]).toBeTruthy();
  });
});

describe("erros", () => {
  it("todo código tem mensagem com título e descrição", () => {
    for (const code of ERROR_CODES) {
      expect(USER_MESSAGES[code].title.length).toBeGreaterThan(3);
      expect(USER_MESSAGES[code].description.length).toBeGreaterThan(10);
    }
  });
  it("mensagem de histórico não reconhecido é a especificada", () => {
    expect(getUserMessage("HISTORY_UNRECOGNIZED").description).toContain("histórico completo do SIGAA");
  });
  it("toAppError preserva AppError e normaliza o resto", () => {
    const e = new AppError("PDF_NO_TEXT");
    expect(toAppError(e)).toBe(e);
    expect(toAppError(new Error("x")).code).toBe("UNEXPECTED");
    expect(toAppError("string").code).toBe("UNEXPECTED");
    expect(toAppError(new DOMException("a", "AbortError")).code).toBe("PROCESSING_ABORTED");
  });
});

describe("logger (privacidade)", () => {
  afterEach(() => setLogSink(() => {}));
  it("descarta chaves com dados pessoais", () => {
    expect(
      sanitizeMeta({ code: "X", durationMs: 10, studentName: "Ana", matricula: "123", fileName: "a.pdf", nota: 9 }),
    ).toEqual({ code: "X", durationMs: 10 });
  });
  it("envia apenas metadados sanitizados ao destino", () => {
    const sink = vi.fn();
    setLogSink(sink);
    logEvent("info", "evt", { code: "OK", name: "Fulano" });
    expect(sink).toHaveBeenCalledWith("info", "evt", { code: "OK" });
  });
});

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [512, "512 B"],
    [1536, "1,5 KB"],
    [10 * 1024 * 1024, "10 MB"],
    [-1, "—"],
  ])("%d → %s", (n, out) => expect(formatBytes(n)).toBe(out));
});
