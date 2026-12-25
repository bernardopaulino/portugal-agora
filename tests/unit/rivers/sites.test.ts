import { describe, expect, it } from "vitest";

import { concelhoForDico } from "@/data/concelhos";
import { riverSites } from "@/data/rivers";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { riversOfConcelho, riversOfDistrict } from "@/lib/rivers/sites";

const ids = (sites: { id: string }[]) => sites.map((s) => s.id);

describe("rios de cada sítio", () => {
  it("todos os concelhos existem, e nenhum se repete no mesmo ponto", () => {
    for (const { concelhos } of riverSites) {
      expect(concelhos.filter((dico) => !concelhoForDico(dico))).toEqual([]);
      expect(new Set(concelhos).size).toBe(concelhos.length);
    }
  });

  it("os limites vão do mais comum para o mais raro, e cada estação só aparece uma vez", () => {
    for (const { limits } of riverSites) expect(limits).toEqual([...limits].sort((a, b) => a - b));
    expect(new Set(riverSites.map((s) => s.station)).size).toBe(riverSites.length);
  });

  it("um concelho ribeirinho tem o rio, mesmo sem ser o da estação", () => {
    // Golegã e Montemor-o-Velho; Castelo de Paiva, acima da barragem; Tomar tem o Zêzere e o Nabão.
    expect(ids(riversOfConcelho("1412"))).toEqual(["tejo-almourol"]);
    expect(ids(riversOfConcelho("0610"))).toEqual(["mondego-raiva"]);
    expect(ids(riversOfConcelho("0106"))).toEqual(["douro-crestuma"]);
    expect(ids(riversOfConcelho("1418"))).toEqual(["zezere-castelo-do-bode", "nabao-matrena"]);
    // Sintra não tem nenhum.
    expect(riversOfConcelho("1111")).toEqual([]);
  });

  it("um distrito tem os rios dos seus concelhos", () => {
    // Vila Franca de Xira e Azambuja são do distrito de Lisboa; Alcoutim, do de Faro.
    expect(ids(riversOfDistrict("lisboa"))).toEqual(["tejo-almourol"]);
    expect(ids(riversOfDistrict("faro"))).toEqual(["guadiana-pedrogao"]);
    expect(riversOfDistrict("setubal")).toEqual([]);
    expect(riversOfDistrict("acores")).toEqual([]);
  });

  it("escreve o rio e o ponto em cada idioma", () => {
    const [crestuma, almourol, matrena] = ["douro-crestuma", "tejo-almourol", "nabao-matrena"].map(
      (id) => riverSites.find((s) => s.id === id)!,
    );
    const [pt, en] = [getDictionary("pt"), getDictionary("en")];
    expect(pt.rivers.site(crestuma!)).toBe("Douro na barragem de Crestuma");
    expect(pt.rivers.site(almourol!)).toBe("Tejo em Almourol");
    expect(pt.rivers.site(matrena!)).toBe("Nabão na Matrena (Tomar)");
    expect(en.rivers.site(crestuma!)).toBe("Douro at Crestuma dam");
    expect(en.rivers.site(almourol!)).toBe("Tagus at Almourol");
  });
});
