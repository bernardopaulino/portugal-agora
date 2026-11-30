import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import type { StationObservation } from "@/lib/sources/ipma-observations";
import { capitalize, formatNumber } from "@/lib/time/format";

/**
 * Altura das ondas: "1,5–2,0 m", ou "1,5 m" quando o mínimo e o máximo
 * se escrevem igual. Sem nenhum dos dois, null.
 */
export function seaRange(
  min: number | null | undefined,
  max: number | null | undefined,
  locale: Locale,
): string | null {
  const values = [min, max].filter((v): v is number => v != null);
  const [a, b] = [...new Set(values.map((v) => formatNumber(v, 1, locale)))];
  return a ? `${b ? `${a}–${b}` : a} m` : null;
}

/** O tempo observado numa frase: "18,4 °C, 12 km/h de norte, humidade 70 %, 0,4 mm". */
export function observationSummary(
  observation: StationObservation,
  t: Dictionary,
  locale: Locale,
): string {
  const { windKmh, windDir, humidity, rainMm } = observation;
  const dir = windDir ? t.compass[windDir] : undefined;
  const parts = [
    `${formatNumber(observation.temperature, 1, locale)} °C`,
    windKmh === null
      ? null
      : windKmh === 0
        ? t.observed.calm
        : dir
          ? t.observed.windFrom(String(windKmh), dir)
          : `${windKmh} km/h`,
    humidity === null ? null : `${t.observed.humidity.toLowerCase()} ${Math.round(humidity)} %`,
    rainMm ? `${formatNumber(rainMm, 1, locale)} mm` : null,
  ].filter(Boolean);
  return capitalize(parts.join(", "));
}
