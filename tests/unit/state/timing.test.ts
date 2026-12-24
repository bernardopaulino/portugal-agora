import { describe, expect, it } from "vitest";

import { getDistrict } from "@/data/districts";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { districtHeadline } from "@/lib/state/bulletin";
import { warningTiming } from "@/lib/state/timing";

import { warning } from "./fixtures";

const pt = getDictionary("pt");
const en = getDictionary("en");
/** 4 de outubro, 10:00 em Lisboa. */
const now = new Date("2026-10-04T09:00:00.000Z");
const at = (day: number, hour: number) =>
  `2026-10-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00.000Z`;
const active = { startsAt: at(4, 6), endsAt: at(4, 21) };
const tomorrow = { startsAt: at(4, 23), endsAt: at(5, 21) };
const azores = (area: string, window = active) =>
  warning("acores", {
    area,
    place: { district: "acores", region: "acores", label: area },
    ...window,
  });

describe("warningTiming", () => {
  it("diz se já está em vigor ou se é só para amanhã", () => {
    expect(warningTiming([warning("lisboa", active)], now, pt)).toBe("Em vigor até hoje às 22:00.");
    expect(warningTiming([warning("lisboa", tomorrow)], now, pt)).toBe(
      "Previsto a partir de amanhã às 00:00.",
    );
    expect(warningTiming([warning("lisboa", tomorrow)], now, en)).toBe(
      "Expected from tomorrow at 00:00.",
    );
  });

  it("com dois níveis, diz de cada um", () => {
    const warnings = [
      warning("lisboa", { ...tomorrow, severity: "orange" }),
      warning("lisboa", active),
    ];
    expect(warningTiming(warnings, now, pt)).toBe(
      "Laranja previsto a partir de amanhã às 00:00; amarelo em vigor até hoje às 22:00.",
    );
  });

  it("janelas seguidas contam como uma; uma pausa diz-se", () => {
    const next = { startsAt: at(4, 21), endsAt: at(5, 5) };
    expect(
      warningTiming(
        [warning("lisboa", active), warning("lisboa", { ...next, type: "Vento" })],
        now,
        pt,
      ),
    ).toBe("Em vigor até amanhã às 06:00.");
    expect(warningTiming([warning("lisboa", active), warning("lisboa", tomorrow)], now, pt)).toBe(
      "Em vigor até hoje às 22:00 e de novo a partir de amanhã às 00:00.",
    );
  });

  it("no país, um nível que só vigora em parte dos distritos diz onde", () => {
    const warnings = [
      warning("porto", active),
      warning("lisboa", tomorrow),
      warning("faro", tomorrow),
    ];
    expect(warningTiming(warnings, now, pt)).toBe("Em vigor no Porto, previsto nos restantes.");
  });

  it("nos Açores, a hora é a dos Açores, e diz em que grupo já vigora", () => {
    expect(warningTiming([azores("ACE")], now, pt)).toBe(
      "Em vigor até hoje às 21:00 (hora dos Açores).",
    );
    expect(warningTiming([azores("ACE"), azores("AOC", tomorrow)], now, pt)).toBe(
      "Em vigor no Grupo Central dos Açores, previsto nos restantes.",
    );
  });

  it("sem avisos, nada", () => {
    expect(warningTiming([], now, pt)).toBe("");
  });
});

describe("districtHeadline nas ilhas", () => {
  const acores = getDistrict("acores")!;
  it("diz em que grupo de ilhas é o aviso", () => {
    expect(districtHeadline(acores, [azores("ACE")], true, pt)).toBe(
      "Aviso amarelo de trovoada no Grupo Central dos Açores.",
    );
  });

  it("repete o lugar só quando muda de um nível para o outro", () => {
    const orange = { ...azores("AOR"), severity: "orange" as const, type: "Vento" };
    expect(districtHeadline(acores, [orange, azores("ACE")], true, pt)).toBe(
      "Aviso laranja de vento no Grupo Oriental dos Açores. Aviso amarelo de trovoada no Grupo Central dos Açores.",
    );
    expect(districtHeadline(acores, [orange, azores("AOR")], true, pt)).toBe(
      "Aviso laranja de vento no Grupo Oriental dos Açores. Aviso amarelo de trovoada.",
    );
  });
});
