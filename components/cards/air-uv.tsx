"use client";

import { getDistrict, type Region } from "@/data/districts";
import { useI18n } from "@/lib/i18n/client";
import type { AirQualityReading, UvReading } from "@/lib/sources/types";
import { formatNumber, localDate } from "@/lib/time/format";

import { EmptyState } from "@/components/status/section";
import { SeverityBadge } from "@/components/status/severity";

/** Na página do risco: só as capitais com qualidade do ar moderada ou pior. */
export function AirQualitySummary({ readings }: { readings: AirQualityReading[] }) {
  const { t } = useI18n();
  const concerning = readings.filter((r) => r.severity !== "none").sort((a, b) => b.eaqi - a.eaqi);
  if (readings.length === 0) return <EmptyState>{t.empty.airNone}</EmptyState>;
  if (concerning.length === 0)
    return <EmptyState>{t.empty.airAllGood(readings.length)}</EmptyState>;
  return (
    <ul className="flex flex-col border-t border-line">
      {concerning.map((r) => {
        const district = getDistrict(r.district);
        return (
          <li
            key={r.district}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-3"
          >
            <SeverityBadge level={r.severity} label={t.term(r.label)} />
            <span className="text-lg font-bold">{district ? t.capitalName(district) : null}</span>
            <span className="text-ink-2">{t.lists.airIndex(r.eaqi, r.pollutant)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Na página do distrito: qualidade do ar e UV da capital. */
export function AirAndUv({
  air,
  uv,
  generatedAt,
  region,
}: {
  air?: AirQualityReading;
  uv?: UvReading[];
  /** Hora dos dados: o UV "de hoje" é o do dia local, não o primeiro da lista. */
  generatedAt: string;
  region: Region;
}) {
  const { t, locale } = useI18n();
  // Depois da meia-noite, até o IPMA publicar o ficheiro novo, o primeiro dia ainda é ontem.
  const day = localDate(generatedAt, region);
  const today = uv?.find((u) => u.date === day);
  return (
    <dl className="grid gap-y-5">
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <dt className="text-base text-ink-2">{t.lists.airNow}</dt>
        <dd className="flex flex-wrap items-center gap-3">
          {air ? (
            <>
              <SeverityBadge level={air.severity} label={t.term(air.label)} />
              <span>{t.lists.airEuropean(air.eaqi, air.pollutant)}</span>
            </>
          ) : (
            t.lists.noReading
          )}
        </dd>
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <dt className="text-base text-ink-2">{t.lists.uvToday}</dt>
        <dd className="text-lg">
          {today ? (
            <>
              <span className="text-2xl font-extrabold">
                {formatNumber(today.index, 1, locale)}
              </span>{" "}
              {t.term(today.label).toLowerCase()}
              {today.index >= 6 ? t.lists.uvAdvice : "."}
            </>
          ) : (
            t.lists.noForecast
          )}
        </dd>
      </div>
      {air && air.pollen !== undefined ? (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <dt className="text-base text-ink-2">{t.lists.pollenToday}</dt>
          <dd className="text-lg">
            {air.pollen === null
              ? t.lists.pollenNotCovered
              : air.pollen.length === 0
                ? t.lists.pollenNone
                : air.pollen
                    .slice(0, 3)
                    .map((p) => t.lists.pollenType(t.term(p.type), p.grains))
                    .join(" · ")}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
