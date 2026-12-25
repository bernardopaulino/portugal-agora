import type { RiverSite } from "@/data/rivers";

/** 0 normal, 1 acima do normal, 2 muito acima, 3 excecional: quão raro é o caudal naquele ponto. */
export type RiverLevel = 0 | 1 | 2 | 3;

/** Os limites (data/rivers.ts) são os do próprio ponto: 18 dias por ano, uma vez em 2 anos, uma vez em 10. */
export const riverLevel = (flow: number, limits: RiverSite["limits"]) =>
  limits.filter((limit) => flow >= limit).length as RiverLevel;

/** Dois algarismos chegam para ler: 6189,4 → 6200, 307,52 → 310, 8,36 → 8,4, 0,04 → 0. */
export const roundFlow = (flow: number) =>
  flow < 10 ? Math.round(flow * 10) / 10 : Number(flow.toPrecision(2));
