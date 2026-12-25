import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { riverSites } from "@/data/rivers";
import { dropOldRivers, normalizeRivers, snirhUrl } from "@/lib/sources/snirh";

// Resposta real de 25/12/2026, à 1 da manhã. Os acentos vêm estragados: o SNIRH responde em latin1.
const real = readFileSync("tests/fixtures/snirh.csv", "utf8");

const HEADER = `,${riverSites
  .map(() => "Caudal médio diário (m3/s),FLAG,Caudal efluente médio diário (m3/s),FLAG")
  .join(",")},`;

/** Um ficheiro como os do SNIRH, com 20 m³/s em todos os pontos menos nos indicados. */
function csv(days: Record<string, Record<string, number | null>>): string {
  const rows = Object.entries(days).map(([date, flows]) => {
    const cells = riverSites.flatMap(({ id, dam }) => {
      const flow = id in flows ? flows[id] : 20;
      return dam ? ["", "", flow ?? "", ""] : [flow ?? "", "", "", ""];
    });
    return `${date} 00:00,${cells.join(",")},`;
  });
  return ["SNIRH", "", "DATA,", HEADER, ...rows, "", "Dados obtidos através do site"].join("\n");
}

describe("normalizeRivers", () => {
  it("lê a média do último dia de cada ponto, e a da véspera", () => {
    const { day, flows } = normalizeRivers(real);
    expect(day).toBe("2026-12-23");
    expect(Object.keys(flows)).toEqual(riverSites.map((s) => s.id));
    // Almourol mede no rio; Crestuma, à saída da barragem: são colunas diferentes.
    expect(flows["tejo-almourol"]).toEqual({ flow: 307.52, before: 260.89 });
    expect(flows["douro-crestuma"]).toEqual({ flow: 570.16, before: 289.85 });
    // Zero é uma medição: a barragem não largou água.
    expect(flows["mondego-raiva"]).toEqual({ flow: 0, before: 9.7 });
  });

  it("fora das barragens, zero não é uma medição: o rio não pára", () => {
    // Aconteceu em Almourol a 20 e a 29 de julho de 2025.
    const { flows } = normalizeRivers(
      csv({
        "22/12/2026": { "nabao-matrena": 0 },
        "23/12/2026": { "tejo-almourol": 0, "tejo-belver": 0 },
      }),
    );
    expect(flows["tejo-almourol"]).toBeUndefined();
    expect(flows["nabao-matrena"]).toEqual({ flow: 20, before: null });
    expect(flows["tejo-belver"]).toEqual({ flow: 0, before: 20 });
  });

  it("fica com o último dia em que já há valores de metade dos pontos", () => {
    const missing = Object.fromEntries(riverSites.map((s) => [s.id, null]));
    const { day, flows } = normalizeRivers(
      csv({
        "22/12/2026": {},
        "23/12/2026": { "tejo-almourol": null },
        "24/12/2026": { ...missing, "tejo-almourol": 300 },
      }),
    );
    expect(day).toBe("2026-12-23");
    // Sem valor nesse dia, o ponto não aparece: não se mistura com o de outro dia.
    expect(flows["tejo-almourol"]).toBeUndefined();
    expect(flows["tejo-belver"]).toEqual({ flow: 20, before: 20 });
  });

  it("não acredita num caudal impossível nem num muito alto logo depois de uma falha", () => {
    const { flows } = normalizeRivers(
      csv({
        "22/12/2026": { "tejo-almourol": null, "nabao-matrena": null, "tejo-belver": null },
        "23/12/2026": { "tejo-almourol": 75058, "nabao-matrena": 621, "tejo-belver": 300 },
      }),
    );
    expect(flows["tejo-almourol"]).toBeUndefined();
    expect(flows["nabao-matrena"]).toBeUndefined();
    // Um caudal normal depois de uma falha serve.
    expect(flows["tejo-belver"]).toEqual({ flow: 300, before: null });
  });

  it("recusa um ficheiro com outras colunas, para nunca trocar dois rios", () => {
    const days = { "22/12/2026": {}, "23/12/2026": {} };
    const fewer = csv(days).replace("Caudal médio diário (m3/s),FLAG,", "");
    expect(() => normalizeRivers(fewer)).toThrow(/colunas/);
    const swapped = csv(days).replace(
      "Caudal médio diário (m3/s),FLAG,Caudal efluente médio diário (m3/s),FLAG",
      "Caudal efluente médio diário (m3/s),FLAG,Caudal médio diário (m3/s),FLAG",
    );
    expect(() => normalizeRivers(swapped)).toThrow(/colunas/);
    expect(() => normalizeRivers("<html>Em manutenção</html>")).toThrow(/colunas/);
    expect(() => normalizeRivers(csv({}))).toThrow(/medições recentes/);
  });
});

describe("dropOldRivers", () => {
  it("deita fora medições com mais de 3 dias", () => {
    const data = normalizeRivers(real);
    expect(dropOldRivers(data, new Date("2026-12-26T20:00:00Z"))).toEqual(data);
    expect(dropOldRivers(data, new Date("2026-12-27T08:00:00Z")).flows).toEqual({});
  });
});

describe("snirhUrl", () => {
  it("pede todos os pontos de uma vez, pela ordem da tabela, nos últimos dias", () => {
    const { searchParams } = new URL(snirhUrl(new Date("2027-01-02T00:30:00Z")));
    expect(searchParams.get("sites")).toBe(riverSites.map((s) => s.station).join(","));
    expect(searchParams.get("tmin")).toBe("27/12/2026");
    expect(searchParams.get("tmax")).toBe("02/01/2027");
  });
});
