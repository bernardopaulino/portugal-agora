import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib/i18n/dictionaries";
import { groupWarnings, warningTypes } from "@/lib/state/warnings";

import { warning } from "./fixtures";

describe("groupWarnings", () => {
  it("mostra uma vez o mesmo aviso emitido para vários distritos", () => {
    const groups = groupWarnings([warning("porto"), warning("braga"), warning("aveiro")]);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.windows[0]!.items.map((w) => w.place.label)).toEqual([
      "aveiro",
      "braga",
      "porto",
    ]);
  });

  it("junta horários diferentes do mesmo aviso num só grupo, com uma janela cada", () => {
    const groups = groupWarnings([
      warning("porto"),
      warning("braga", { startsAt: "2026-10-05T12:00:00.000Z" }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.windows).toHaveLength(2);
  });

  it("separa avisos com nível ou texto diferentes", () => {
    const groups = groupWarnings([
      warning("porto"),
      warning("beja", { severity: "orange" }),
      warning("faro", { description: "Outro texto." }),
    ]);
    expect(groups).toHaveLength(3);
    // O nível mais alto vem primeiro.
    expect(groups[0]!.severity).toBe("orange");
  });
});

describe("warningTypes", () => {
  it("junta os tipos sem repetir", () => {
    expect(
      warningTypes(
        [
          warning("porto"),
          warning("braga", { type: "Precipitação" }),
          warning("faro", { type: "Trovoada" }),
        ],
        getDictionary("pt"),
      ),
    ).toBe("trovoada e precipitação");
  });
});
