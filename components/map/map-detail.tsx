"use client";

import { X } from "lucide-react";
import Link from "@/components/layout/link";

import { SeverityBadge } from "@/components/status/severity";
import { concelhoForDico, type Concelho } from "@/data/concelhos";
import { getDistrict, type District } from "@/data/districts";
import { useRadar } from "@/lib/hooks/radar";
import { useWeather } from "@/lib/hooks/weather";
import { useI18n } from "@/lib/i18n/client";
import { observationSummary, seaRange } from "@/lib/map/labels";
import type { LayerId } from "@/lib/map/layers";
import type { Selection } from "@/lib/selection";
import { fireRiskLabels } from "@/lib/sources/labels";
import type { StationObservation } from "@/lib/sources/ipma-observations";
import type { SeaSpot } from "@/lib/sources/ipma-sea";
import type { Radar } from "@/lib/sources/rainviewer";
import type { EarthquakeEvent, FireEvent } from "@/lib/sources/types";
import type { CountryState } from "@/lib/state/aggregate";
import { districtShownLevel } from "@/lib/state/levels";
import {
  capitalize,
  formatDayTime,
  formatNumber,
  formatTime,
  formatWeekday,
} from "@/lib/time/format";

import { DistrictRainText } from "./radar-panel";

/**
 * O cartão do que está selecionado no mapa, por cima dele: o tempo, o mar ou a
 * chuva no distrito (nessas camadas), os avisos do distrito, o risco do concelho,
 * ou o incêndio ou sismo. Nada, se não houver o que mostrar.
 */
export function MapDetail({
  state,
  selection,
  layer,
  onClose,
}: {
  state: CountryState;
  selection: Selection;
  layer: LayerId;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const weather = useWeather(layer === "observed" || layer === "sea");
  const radar = useRadar(layer === "radar")?.data;
  let body: React.ReactNode = null;

  if (selection.type === "district") {
    const d = getDistrict(selection.slug);
    const observation = weather?.observations.data?.[selection.slug];
    const spots = weather?.sea.data?.[selection.slug];
    if (layer === "observed" && observation) body = <Observed d={d} observation={observation} />;
    else if (layer === "sea" && spots?.length) body = <Sea d={d} spots={spots} />;
    else if (layer === "radar" && radar?.rain) body = <Rain d={d} radar={radar} />;
    else body = <DistrictWarnings d={d} slug={selection.slug} state={state} />;
  } else if (selection.type === "concelho") {
    const c = concelhoForDico(selection.dico);
    body = c ? <ConcelhoRisk c={c} state={state} showRisk={layer !== "radar"} /> : null;
  } else {
    const reference = new Date(state.generatedAt);
    const fire = state.fires.data?.find((f) => f.id === selection.id);
    const quake = state.earthquakes.data?.find((q) => q.id === selection.id);
    if (fire) body = <Fire fire={fire} reference={reference} />;
    else if (quake) body = <Quake quake={quake} reference={reference} />;
  }
  if (!body) return null;

  return (
    <div className="absolute inset-x-3 bottom-3 z-10 flex gap-3 rounded-2xl p-4 glass-strong sm:right-auto sm:max-w-md">
      <div className="flex min-w-0 flex-1 flex-col gap-2">{body}</div>
      <button
        type="button"
        onClick={onClose}
        className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-2"
        aria-label={t.map.close}
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/** O nome do distrito em título. */
function DistrictName({ d }: { d: District | undefined }) {
  const { t } = useI18n();
  return <p className="text-lg font-extrabold">{d ? t.districtName(d) : null}</p>;
}

/** "Ver tudo sobre …": a página do distrito. */
function DistrictLink({ d }: { d: District | undefined }) {
  const { t, path } = useI18n();
  return d ? (
    <Link href={path(`/${d.slug}`)} className="text-base font-bold">
      {t.map.seeAllAbout(t.districtName(d))}
    </Link>
  ) : null;
}

function Observed({
  d,
  observation,
}: {
  d: District | undefined;
  observation: StationObservation;
}) {
  const { t, locale } = useI18n();
  return (
    <>
      <DistrictName d={d} />
      <p className="text-base">{observationSummary(observation, t, locale)}.</p>
      <p className="text-sm text-ink-2">
        {t.observed.station(
          observation.station,
          formatTime(observation.time, d?.region === "acores" ? "acores" : undefined),
        )}
      </p>
      <DistrictLink d={d} />
    </>
  );
}

function Sea({ d, spots }: { d: District | undefined; spots: SeaSpot[] }) {
  const { t, locale } = useI18n();
  const dayName = (i: number, date: string) =>
    i === 0 ? t.stage.today : i === 1 ? t.stage.tomorrow : formatWeekday(date, locale);
  return (
    <>
      <DistrictName d={d} />
      {spots.map((spot) => (
        <p key={spot.name} className="text-base">
          <span className="font-bold">{spot.name}:</span>{" "}
          {spot.days
            .slice(0, 3)
            .map(
              (day, i) =>
                `${dayName(i, day.date)} ${seaRange(day.seaMin, day.seaMax, locale) ?? "—"}`,
            )
            .join(" · ")}
        </p>
      ))}
      <DistrictLink d={d} />
    </>
  );
}

function Rain({ d, radar }: { d: District | undefined; radar: Radar }) {
  return (
    <>
      <DistrictName d={d} />
      <p className="text-base">{d ? <DistrictRainText radar={radar} slug={d.slug} /> : null}</p>
      <DistrictLink d={d} />
    </>
  );
}

function DistrictWarnings({
  d,
  slug,
  state,
}: {
  d: District | undefined;
  slug: string;
  state: CountryState;
}) {
  const { t } = useI18n();
  const status = state.districts[slug];
  const warnings = (state.warnings.data ?? []).filter((w) => w.place.district === slug);
  const air = state.airQuality.data?.find((a) => a.district === slug);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge level={districtShownLevel(state, slug)} />
        <DistrictName d={d} />
      </div>
      <p className="text-base">
        {warnings.length === 0
          ? t.map.noWarnings
          : warnings
              .map((w) => t.term(w.title))
              .filter((t, i, all) => all.indexOf(t) === i)
              .join(". ") + "."}
        {status && status.activeFires > 0 ? t.map.firesInProgress(status.activeFires) : ""}
        {air ? t.map.airShort(t.term(air.label)) : ""}
      </p>
      <DistrictLink d={d} />
    </>
  );
}

function ConcelhoRisk({
  c,
  state,
  showRisk,
}: {
  c: Concelho;
  state: CountryState;
  /** Com o radar à vista, o risco de incêndio não vem a propósito. */
  showRisk: boolean;
}) {
  const { t, path } = useI18n();
  const risk = state.fireRisk.data;
  const level = (day: "today" | "tomorrow") => risk?.[day].byDico[c.dico] ?? 0;
  const label = (l: number) => (l ? t.term(fireRiskLabels[l]!) : t.topics.noData);
  return (
    <>
      <p className="text-lg font-extrabold">{t.concelhoName(c.dico, c.name)}</p>
      {showRisk && (level("today") || level("tomorrow")) ? (
        <p className="text-base">
          {t.concelho.riskTitle}: {t.lists.today.toLowerCase()}{" "}
          {label(level("today")).toLowerCase()}, {t.lists.tomorrow.toLowerCase()}{" "}
          {label(level("tomorrow")).toLowerCase()}.
        </p>
      ) : null}
      <Link href={path(`/${c.district}/${c.slug}`)} className="text-base font-bold">
        {t.concelho.seeConcelho(t.concelhoName(c.dico, c.name))}
      </Link>
    </>
  );
}

function Fire({ fire, reference }: { fire: FireEvent; reference: Date }) {
  const { t, locale } = useI18n();
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge
          level={fire.severity === "none" ? "info" : fire.severity}
          label={t.term(fire.status)}
        />
        <p className="text-lg font-extrabold">{fire.place.label}</p>
      </div>
      <p className="text-base">
        {t.map.fireDetail(
          t.term(fire.nature),
          formatDayTime(fire.startedAt, reference, fire.place.region, locale),
          fire.operatives,
          fire.aerialUnits,
        )}
      </p>
      <p className="text-sm text-ink-2">
        {t.source.source}:{" "}
        <a href="https://fogos.pt" rel="noopener">
          Fogos.pt
        </a>
      </p>
    </>
  );
}

function Quake({ quake, reference }: { quake: EarthquakeEvent; reference: Date }) {
  const { t, locale } = useI18n();
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge
          level={quake.severity === "none" ? "info" : quake.severity}
          label={t.lists.magnitude(formatNumber(quake.magnitude, 1, locale))}
        />
        <p className="text-lg font-extrabold">{capitalize(t.term(quake.place.label))}</p>
      </div>
      <p className="text-base">
        {quake.felt ? t.lists.felt : ""}
        {t.map.quakeDetail(
          capitalize(formatDayTime(quake.occurredAt, reference, quake.place.region, locale)),
          quake.depthKm === null ? null : Math.round(quake.depthKm),
        )}
      </p>
      <p className="text-sm text-ink-2">{t.source.source}: IPMA</p>
    </>
  );
}
