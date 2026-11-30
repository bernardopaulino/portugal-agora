import type { WarningEvent } from "@/lib/sources/types";

/** Um aviso do IPMA já normalizado (amarelo de trovoada), para os testes. */
export function warning(district: string, overrides: Partial<WarningEvent> = {}): WarningEvent {
  return {
    kind: "warning",
    id: `${district}-${overrides.type ?? "Trovoada"}-${overrides.startsAt ?? "a"}`,
    severity: "yellow",
    title: "Aviso amarelo de trovoada",
    type: "Trovoada",
    description: "Condições favoráveis para trovoada.",
    area: district.toUpperCase(),
    place: { district, region: "continente", label: district },
    startsAt: "2026-10-04T12:00:00.000Z",
    endsAt: "2026-10-04T21:00:00.000Z",
    ...overrides,
  };
}
