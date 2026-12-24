import { describe, expect, it } from "vitest";

import { concelhos, getConcelho } from "@/data/concelhos";
import { getDistrict } from "@/data/districts";
import { warningAreasOf } from "@/data/warning-areas";
import { getDictionary } from "@/lib/i18n/dictionaries";

const areas = (district: string, slug: string) => warningAreasOf(getConcelho(district, slug)!);

describe("warningAreasOf", () => {
  it("no continente, a área do distrito", () => {
    expect(areas("lisboa", "sintra")).toEqual(["LSB"]);
  });

  it("nos Açores, o grupo de ilhas do concelho", () => {
    expect(areas("acores", "corvo")).toEqual(["AOC"]);
    expect(areas("acores", "horta")).toEqual(["ACE"]);
    expect(areas("acores", "ponta-delgada")).toEqual(["AOR"]);
  });

  it("na Madeira, a costa do concelho e a serra; o Porto Santo é à parte", () => {
    expect(areas("madeira", "funchal")).toEqual(["MCS", "MRM"]);
    expect(areas("madeira", "sao-vicente")).toEqual(["MCN", "MRM"]);
    expect(areas("madeira", "machico")).toEqual(["MCN", "MCS", "MRM"]);
    expect(areas("madeira", "porto-santo")).toEqual(["MPS"]);
  });

  it("todos os concelhos têm pelo menos uma área, e só do seu distrito", () => {
    for (const c of concelhos) {
      const own = warningAreasOf(c);
      expect(own.length, c.name).toBeGreaterThan(0);
      const known = getDistrict(c.district)!.ipmaAreas;
      expect(own.every((a) => known.includes(a))).toBe(true);
    }
  });
});

describe("inZone", () => {
  const pt = getDictionary("pt");
  const en = getDictionary("en");
  const acores = getDistrict("acores")!;
  const madeira = getDistrict("madeira")!;

  it("nomeia as zonas, em português e em inglês", () => {
    expect(pt.inZone(acores, ["ACE"])).toBe("no Grupo Central dos Açores");
    expect(en.inZone(acores, ["ACE"])).toBe("in the Central Group of the Azores");
    expect(pt.inZone(madeira, ["MRM", "MCS"])).toBe(
      "na costa sul e nas regiões montanhosas da Madeira",
    );
    expect(pt.inZone(madeira, ["MPS"])).toBe("no Porto Santo");
    expect(pt.inZone(madeira, ["MCN", "MPS"])).toBe("na costa norte da Madeira e no Porto Santo");
  });

  it("com todas as áreas (ou no continente), o nome do distrito", () => {
    expect(pt.inZone(acores, ["AOC", "ACE", "AOR"])).toBe("nos Açores");
    expect(pt.inZone(getDistrict("porto")!, ["PTO"])).toBe("no Porto");
    expect(en.inZone(getDistrict("lisboa")!, ["LSB"])).toBe("in Lisbon");
  });
});
