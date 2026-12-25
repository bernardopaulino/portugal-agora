import { describe, expect, it } from "vitest";

import { riverSites } from "@/data/rivers";
import { riverLevel, roundFlow } from "@/lib/rivers/level";

describe("riverLevel", () => {
  it.each([
    [99.9, 0],
    [100, 1],
    [200, 2],
    [299, 2],
    [300, 3],
  ])("%s m³/s é o nível %s", (flow, level) => {
    expect(riverLevel(flow, [100, 200, 300])).toBe(level);
  });

  // Caudais medidos pela APA nas cheias de fevereiro de 2026 e num dia calmo.
  it.each([
    ["tejo-almourol", 6189, 3],
    ["tejo-belver", 6334, 3],
    ["guadiana-pedrogao", 4197, 3],
    ["mondego-raiva", 1080, 3],
    ["douro-crestuma", 6564, 2],
    ["nabao-matrena", 240, 2],
    ["cavado-canicada", 128, 1],
    ["tejo-almourol", 307.52, 0],
    ["douro-crestuma", 570.16, 0],
  ])("reconhece: %s com %s m³/s é o nível %s", (id, flow, level) => {
    expect(riverLevel(flow, riverSites.find((s) => s.id === id)!.limits)).toBe(level);
  });
});

describe("roundFlow", () => {
  it.each([
    [6189.4, 6200],
    [307.52, 310],
    [16.62, 17],
    [8.36, 8.4],
    [0.04, 0],
    [0, 0],
  ])("%s mostra-se como %s", (flow, shown) => {
    expect(roundFlow(flow)).toBe(shown);
  });
});
