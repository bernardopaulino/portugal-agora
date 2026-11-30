import { describe, expect, it } from "vitest";

import type { CountryState, DistrictStatus } from "@/lib/state/aggregate";
import { countryLevel, districtShownLevel, isBadDay, levelsByDistrict } from "@/lib/state/levels";

function status(slug: string, level: DistrictStatus["level"]): DistrictStatus {
  return { slug, level, warnings: level === "none" ? 0 : 1, activeFires: 0 };
}

function state(levelKnown: boolean, fires: unknown[] = []): CountryState {
  return {
    level: "orange",
    levelKnown,
    districts: { lisboa: status("lisboa", "orange"), porto: status("porto", "none") },
    fires: { id: "fogos", status: "ok", data: fires },
  } as unknown as CountryState;
}

describe("nível mostrado", () => {
  it("com os avisos do IPMA, o nível do país e de cada distrito", () => {
    expect(countryLevel(state(true))).toBe("orange");
    expect(districtShownLevel(state(true), "lisboa")).toBe("orange");
    expect(districtShownLevel(state(true), "porto")).toBe("none");
    expect(levelsByDistrict(state(true))).toEqual({ lisboa: "orange", porto: "none" });
  });

  it("um distrito sem estado conta como sem avisos", () => {
    expect(districtShownLevel(state(true), "faro")).toBe("none");
  });

  it("sem os avisos (ou antes de o estado chegar), tudo fica 'unknown'", () => {
    expect(countryLevel(null)).toBe("unknown");
    expect(countryLevel(state(false))).toBe("unknown");
    expect(districtShownLevel(null, "lisboa")).toBe("unknown");
    expect(levelsByDistrict(state(false))).toEqual({ lisboa: "unknown", porto: "unknown" });
  });
});

describe("isBadDay", () => {
  it("aviso vermelho", () => {
    expect(isBadDay({ ...state(true), level: "red" })).toBe(true);
  });

  it("incêndio importante em curso, mesmo sem aviso vermelho", () => {
    expect(isBadDay(state(true, [{ active: true, severity: "red" }]))).toBe(true);
    expect(isBadDay(state(true, [{ active: false, severity: "red" }]))).toBe(false);
  });

  it("sem estado, ou com o vermelho por confirmar, não é um dia mau", () => {
    expect(isBadDay(null)).toBe(false);
    expect(isBadDay({ ...state(false), level: "red" })).toBe(false);
  });
});
