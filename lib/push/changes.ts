import { districtForIpmaArea, getDistrict } from "@/data/districts";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { localePath, type Locale } from "@/lib/i18n/locales";
import {
  maxSeverity,
  severityRank,
  type EarthquakeEvent,
  type FireEvent,
  type Severity,
  type WarningEvent,
} from "@/lib/sources/types";
import type { CountryState } from "@/lib/state/aggregate";
import { districtHeadline } from "@/lib/state/bulletin";
import { warningTypes } from "@/lib/state/warnings";
import { formatNumber, formatTime } from "@/lib/time/format";

import { chosenAreas, type Threshold } from "./choice";

/*
 * Quando notificar: aparece um aviso de um tipo que não havia numa área do
 * IPMA, ou um que já lá estava sobe de nível, e chega ao limiar que a pessoa
 * escolheu. Compara-se por área e tipo, e não pelo nível do distrito: com um
 * laranja de chuva em vigor, um laranja de vento novo também conta. Descidas
 * e avisos que acabam não notificam: a ideia é avisar, não narrar o tempo.
 */

export interface Subscriber {
  districts: string[];
  /** Áreas do IPMA nas ilhas (ver choice.ts); sem elas, o distrito inteiro. */
  areas?: string[];
  min: Threshold;
  locale: Locale;
}

/** O nível mais alto de cada tipo de aviso em cada área: { "LSB|Vento": "orange" }. */
export type WarningLevels = Record<string, Severity>;

export interface Rise {
  slug: string;
  area: string;
  type: string;
  from: Severity;
  to: Severity;
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  /** Uma notificação por distrito: a nova substitui a anterior. */
  tag: string;
}

const keyOf = (area: string, type: string) => `${area}|${type}`;

/** Os avisos de agora, ou null quando falharam (não se compara nada). */
export function warningLevelsOf(state: CountryState): WarningLevels | null {
  if (!state.levelKnown || !state.warnings.data) return null;
  const levels: WarningLevels = {};
  for (const w of state.warnings.data) {
    if (w.severity === "none") continue;
    const key = keyOf(w.area, w.type);
    if (severityRank[w.severity] > severityRank[levels[key] ?? "none"]) levels[key] = w.severity;
  }
  // Ordem fixa: o tick compara o texto para saber se precisa de gravar.
  return Object.fromEntries(Object.entries(levels).sort(([a], [b]) => a.localeCompare(b)));
}

export function rises(prev: WarningLevels, next: WarningLevels): Rise[] {
  return Object.entries(next).flatMap(([key, to]) => {
    const from = prev[key] ?? "none";
    const area = key.slice(0, key.indexOf("|"));
    const slug = districtForIpmaArea(area)?.slug;
    if (!slug || severityRank[to] <= severityRank[from]) return [];
    return [{ slug, area, type: key.slice(area.length + 1), from, to }];
  });
}

/** Uma notificação por distrito com avisos novos (nas áreas e a partir do nível escolhidos). */
export function notificationsFor(
  subscriber: Subscriber,
  changes: Rise[],
  state: CountryState,
): PushPayload[] {
  const t = getDictionary(subscriber.locale);
  const enough = (level: Severity) => severityRank[level] >= severityRank[subscriber.min];
  return subscriber.districts.flatMap((slug) => {
    const district = getDistrict(slug);
    const areas = chosenAreas(subscriber, slug);
    const mine = changes.filter((c) => c.slug === slug && areas.includes(c.area) && enough(c.to));
    if (!district || mine.length === 0) return [];

    const current = (state.warnings.data ?? []).filter(
      (w) => areas.includes(w.area) && enough(w.severity),
    );
    const changeOf = (w: WarningEvent) => mine.find((c) => c.area === w.area && c.type === w.type);
    const fresh = current.filter((w) => changeOf(w)?.to === w.severity);
    // Os que já lá estavam também se dizem: esta notificação substitui a que falava deles.
    const freshTypes = new Set(fresh.map((w) => w.type));
    const still = current.filter((w) => !changeOf(w) && !freshTypes.has(w.type));
    const zones = [...new Set(mine.map((c) => c.area))];
    const name =
      zones.length === 1 && district.ipmaAreas.length > 1
        ? t.areaName(zones[0]!)
        : t.districtName(district);
    const lines = [
      districtHeadline(district, fresh, true, t),
      ...(still.length > 0 ? [t.push.still(stillText(still, t))] : []),
      t.push.source,
    ];
    return [
      {
        title: t.push.title(name, t.levelAdjective[maxSeverity(mine.map((c) => c.to))]),
        body: lines.join(" "),
        url: localePath(subscriber.locale, `/${slug}/avisos`),
        tag: `aviso-${slug}`,
      },
    ];
  });
}

/** "aviso laranja de precipitação e aviso amarelo de trovoada." */
function stillText(warnings: WarningEvent[], t: Dictionary): string {
  const parts = (["red", "orange", "yellow"] as const).flatMap((level) => {
    const items = warnings.filter((w) => w.severity === level);
    return items.length > 0 ? [t.caption.level(level, warningTypes(items, t))] : [];
  });
  return `${t.join(parts.map((p) => p.charAt(0).toLowerCase() + p.slice(1)))}.`;
}

/*
 * Incêndios e sismos, para quem os escolheu: uma notificação por ocorrência,
 * só nos distritos escolhidos. Incêndios: os que a ANEPC assinala como
 * importantes ou com muitos operacionais (os pequenos são dezenas por dia no
 * verão). Sismos: os sentidos.
 */

/** A partir daqui, um incêndio ativo notifica mesmo sem a ANEPC o assinalar. */
export const FIRE_NOTIFY_OPERATIVES = 50;
/** Ocorrências já notificadas que se guardam (as mais recentes). */
const SEEN_MAX = 300;

export interface NotableEvent {
  id: string;
  district: string;
  event: FireEvent | EarthquakeEvent;
}

export interface EventSubscriber extends Subscriber {
  fires?: boolean;
  quakes?: boolean;
}

export function notableEvents(state: CountryState): NotableEvent[] {
  const fires = (state.fires.data ?? []).filter(
    (f) => f.active && (f.severity === "red" || f.operatives >= FIRE_NOTIFY_OPERATIVES),
  );
  const quakes = (state.earthquakes.data ?? []).filter((q) => q.felt);
  return [...fires, ...quakes].flatMap((event) =>
    event.place.district ? [{ id: event.id, district: event.place.district, event }] : [],
  );
}

/**
 * As ocorrências novas desde a última vez. Sem registo anterior (a primeira
 * vez), nada é novo: não se notifica o que já lá estava.
 */
export function freshEvents(
  seen: string[] | null,
  current: NotableEvent[],
): { fresh: NotableEvent[]; seen: string[] } {
  const known = new Set(seen ?? current.map((e) => e.id));
  const fresh = seen ? current.filter((e) => !known.has(e.id)) : [];
  const next = [...fresh.map((e) => e.id), ...(seen ?? current.map((e) => e.id))];
  return { fresh, seen: [...new Set(next)].slice(0, SEEN_MAX) };
}

export function eventNotificationsFor(
  subscriber: EventSubscriber,
  events: NotableEvent[],
): PushPayload[] {
  const t = getDictionary(subscriber.locale);
  return events
    .filter((e) => subscriber.districts.includes(e.district))
    .flatMap(({ event, district: slug }): PushPayload[] => {
      const district = getDistrict(slug);
      if (!district) return [];
      if (event.kind === "fire") {
        if (!subscriber.fires) return [];
        return [
          {
            title: t.push.fireTitle(event.place.label),
            body: `${t.push.fireBody(t.term(event.status), event.operatives, t.inPlace(district))} ${t.push.fireSource}`,
            url: localePath(subscriber.locale, `/${slug}/incendios`),
            tag: event.id,
          },
        ];
      }
      if (!subscriber.quakes) return [];
      return [
        {
          title: t.push.quakeTitle(formatNumber(event.magnitude, 1, subscriber.locale)),
          body: `${t.push.quakeBody(event.place.label, formatTime(event.occurredAt, event.place.region))} ${t.push.source}`,
          url: localePath(subscriber.locale, `/${slug}/sismos`),
          tag: event.id,
        },
      ];
    });
}
