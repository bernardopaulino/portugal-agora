import type { SourceResult, SourceStatus } from "@/lib/sources/types";

import type { CountryState } from "./aggregate";

/**
 * Idade máxima aceitável dos dados de cada fonte, em minutos. Cada uma
 * tem a sua cache (2 min a 1 h, ver lib/sources/loaders.ts); o limite dá
 * folga para algumas falhas seguidas antes de alertar.
 */
export const maxAgeMinutes = {
  warnings: 20,
  earthquakes: 20,
  fires: 15,
  fireRisk: 180,
  uv: 180,
  airQuality: 45,
} as const;

type Key = keyof typeof maxAgeMinutes;

/**
 * Fontes que não vão no estado do país (só a página do distrito e o mapa
 * dos avisos as usam, via /api/weather). O IPMA publica as observações de
 * hora a hora, ~35 min depois; o estado do mar muda por corrida do modelo.
 */
export const extraMaxAgeMinutes = {
  observations: 120,
  sea: 240,
} as const;

export type ExtraSources = Partial<Record<keyof typeof extraMaxAgeMinutes, SourceResult<unknown>>>;

/**
 * Uma fonte pode responder sempre e servir um ficheiro parado há dias: para o
 * site está "confirmada há 1 min", mas os dados são velhos. Por isso vê-se
 * também de quando são os próprios dados: a hora que vem neles (observações e
 * qualidade do ar) ou a do ficheiro (Last-Modified do IPMA). O Fogos.pt não
 * diz nenhuma das duas, por isso não se verifica.
 *
 * Limites em horas, com folga: o IPMA refaz as observações de hora a hora e o
 * risco de incêndio, o UV e o mar uma ou mais vezes por dia. Os avisos e os
 * sismos não têm hora certa (sem novidades, o ficheiro fica igual mais de uma
 * hora): 12 h apanha uma fonte parada sem dar alarmes falsos numa noite calma.
 */
export const maxDataAgeHours: Partial<Record<Key | keyof typeof extraMaxAgeMinutes, number>> = {
  warnings: 12,
  earthquakes: 12,
  fireRisk: 36,
  uv: 36,
  airQuality: 4,
  observations: 4,
  sea: 36,
};

export interface SourceHealth {
  id: string;
  /** "ok"; "stale": a mostrar dados antigos; "down": sem dados ou desligada. */
  health: "ok" | "stale" | "down";
  status: SourceStatus;
  fetchedAt?: string;
  ageMinutes?: number;
  maxAgeMinutes: number;
  /** De quando são os próprios dados, quando a fonte o diz. */
  dataAt?: string;
  /** A fonte responde, mas os dados pararam (dataAt para lá do limite). */
  frozen?: boolean;
}

/** A hora mais recente que os próprios dados trazem (observações e qualidade do ar). */
function newestReading(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const times = Object.values(data).flatMap((item: { time?: unknown; observedAt?: unknown }) => {
    const time = item?.observedAt ?? item?.time;
    return typeof time === "string" && Number.isFinite(Date.parse(time)) ? [time] : [];
  });
  return times.sort().at(-1);
}

function check(
  key: keyof typeof maxDataAgeHours,
  result: SourceResult<unknown>,
  max: number,
  now: Date,
): SourceHealth {
  const ageMinutes = result.fetchedAt
    ? Math.round((now.getTime() - Date.parse(result.fetchedAt)) / 60_000)
    : undefined;
  const dataAt =
    key === "observations" || key === "airQuality" ? newestReading(result.data) : result.dataAt;
  const maxHours = maxDataAgeHours[key];
  const frozen =
    dataAt !== undefined &&
    maxHours !== undefined &&
    now.getTime() - Date.parse(dataAt) > maxHours * 3_600_000;
  const health =
    result.status === "unavailable" || result.status === "disabled" || !result.data
      ? "down"
      : result.status === "stale" || ageMinutes === undefined || ageMinutes > max || frozen
        ? "stale"
        : "ok";
  return {
    id: result.id,
    health,
    status: result.status,
    fetchedAt: result.fetchedAt,
    ageMinutes,
    maxAgeMinutes: max,
    ...(dataAt ? { dataAt } : {}),
    ...(frozen ? { frozen } : {}),
  };
}

/** Estado de cada fonte para a monitorização externa (/api/health/sources). */
export function sourcesHealth(state: CountryState, now: Date, extra: ExtraSources = {}) {
  const sources = [
    ...(Object.keys(maxAgeMinutes) as Key[]).map((key) =>
      check(key, state[key], maxAgeMinutes[key], now),
    ),
    ...(Object.keys(extraMaxAgeMinutes) as (keyof typeof extraMaxAgeMinutes)[]).flatMap((key) =>
      extra[key] ? [check(key, extra[key], extraMaxAgeMinutes[key], now)] : [],
    ),
  ];
  return { ok: sources.every((s) => s.health === "ok"), sources };
}
