import { maxSeverity, type Severity } from "@/lib/sources/types";

import type { CountryState } from "./aggregate";

/**
 * O nível que se mostra: o dos avisos, ou "unknown" quando os avisos do
 * IPMA falharam (nunca "sem avisos" sem o saber). É o que pinta o mapa, o
 * logótipo, as imagens de partilha e os distintivos.
 */
export type MapLevel = Severity | "unknown";

/** O nível do país (o mais alto dos distritos). Sem estado ainda, "unknown". */
export function countryLevel(state: CountryState | null): MapLevel {
  if (!state?.levelKnown) return "unknown";
  return state.level;
}

/** O nível de um distrito. */
export function districtShownLevel(state: CountryState | null, slug: string): MapLevel {
  if (!state?.levelKnown) return "unknown";
  return state.districts[slug]?.level ?? "none";
}

/** O nível de algumas áreas de aviso do IPMA (um concelho das ilhas, por exemplo). */
export function areasShownLevel(state: CountryState | null, areas: readonly string[]): MapLevel {
  if (!state?.levelKnown) return "unknown";
  return maxSeverity(
    (state.warnings.data ?? []).filter((w) => areas.includes(w.area)).map((w) => w.severity),
  );
}

/** O nível de cada distrito, para os mapas. */
export function levelsByDistrict(state: CountryState): Record<string, MapLevel> {
  return Object.fromEntries(
    Object.values(state.districts).map((d) => [d.slug, districtShownLevel(state, d.slug)]),
  );
}

/**
 * Um dia mau: aviso vermelho em algum distrito ou um incêndio que a ANEPC
 * assinala como importante. A barra do 112 fica então em destaque.
 */
export function isBadDay(state: CountryState | null): boolean {
  if (!state) return false;
  const red = countryLevel(state) === "red";
  const majorFire = (state.fires.data ?? []).some((f) => f.active && f.severity === "red");
  return red || majorFire;
}
