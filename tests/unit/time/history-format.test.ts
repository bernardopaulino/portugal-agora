import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatDuration, formatShortDay, formatStamp } from "@/lib/time/format";

const t = getDictionary("pt");
const MIN = 60_000;

describe("formatDuration", () => {
  it("dias e horas, só horas ou minutos", () => {
    expect(formatDuration((2 * 1440 + 5 * 60) * MIN, t)).toBe("2 d 5 h");
    expect(formatDuration(2 * 1440 * MIN, t)).toBe("2 d");
    expect(formatDuration(3 * 60 * MIN, t)).toBe("3 h");
    expect(formatDuration(40 * MIN, t)).toBe("40 min");
  });

  it("nunca menos de 10 min (a resolução do histórico)", () => {
    expect(formatDuration(2 * MIN, t)).toBe("10 min");
  });
});

describe("formatShortDay e formatStamp", () => {
  // Domingo, 8 de novembro de 2026, 14:20 em Lisboa (UTC no inverno).
  const ms = Date.parse("2026-11-08T14:20:00Z");

  it("dia da semana abreviado e dia do mês, em cada idioma", () => {
    expect(formatShortDay(ms, "pt")).toBe("dom. 8");
    expect(formatShortDay(ms, "en")).toBe("Sun 8");
  });

  it("perto da meia-noite conta o dia de Lisboa, não o UTC", () => {
    // 23:30 UTC de 31 de março = 00:30 de 1 de abril em Lisboa (hora de verão).
    expect(formatShortDay(Date.parse("2026-03-31T23:30:00Z"), "pt")).toBe("qua. 1");
  });

  it("com a hora", () => {
    expect(formatStamp(ms, "pt")).toBe("dom. 8, 14:20");
  });
});
