import { getDistrict, type Region } from "@/data/districts";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { WarningEvent } from "@/lib/sources/types";
import { capitalize, formatDayTime } from "@/lib/time/format";

import { placesPhrase } from "./bulletin";

/*
 * "Agora" ou "amanhã": o título diz o nível mais alto em vigor ou previsto,
 * e um aviso laranja para amanhã não é o mesmo que um laranja neste momento.
 * Esta linha, por baixo do título, diz qual dos dois é, para cada nível.
 */

const LEVELS = ["red", "orange", "yellow"] as const;

/** Até quando dura, sem interrupção, o que já está em vigor (janelas seguidas contam como uma). */
function endOfRun(items: WarningEvent[], now: Date): string {
  let end = now.toISOString();
  for (const w of [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt)))
    if (w.startsAt <= end && w.endsAt > end) end = w.endsAt;
  return end;
}

/** Onde já vigora, se for só em parte dos sítios do nível: "no Porto", "no Grupo Central dos Açores". */
function partOf(items: WarningEvent[], active: WarningEvent[], t: Dictionary): string | null {
  const slugs = (list: WarningEvent[]) => [...new Set(list.flatMap((w) => w.place.district ?? []))];
  const areas = (list: WarningEvent[]) => new Set(list.map((w) => w.area));
  const all = slugs(items);
  const here = slugs(active);
  if (here.length < all.length) return placesPhrase(here, t);
  const only = all.length === 1 ? getDistrict(all[0]!) : undefined;
  return only && areas(active).size < areas(items).size ? t.inZone(only, [...areas(active)]) : null;
}

/**
 * "Em vigor até hoje às 22:00.", "Previsto a partir de amanhã às 00:00." ou,
 * com mais do que um nível, "Laranja previsto a partir de…; amarelo em vigor
 * até…". Um nível que só vigora em parte dos distritos (ou das ilhas) diz
 * onde. Texto vazio sem avisos.
 */
export function warningTiming(warnings: WarningEvent[], now: Date, t: Dictionary): string {
  const shown = warnings.filter((w) => w.severity !== "none");
  // Como nas listas dos avisos: só Açores, na hora deles; misturado, diz-se qual é a hora.
  const allAzores = shown.every((w) => w.place.region === "acores");
  const mixed = !allAzores && shown.some((w) => w.place.region === "acores");
  const region: Region = allAzores ? "acores" : "continente";
  const zone = allAzores ? t.lists.azoresTime : mixed ? t.lists.mainlandTime : "";
  const when = (iso: string) => formatDayTime(iso, now, region, t.locale) + zone;

  const parts = LEVELS.flatMap((level) => {
    const items = shown.filter((w) => w.severity === level);
    if (items.length === 0) return [];
    const active = items.filter((w) => w.startsAt <= now.toISOString());
    if (active.length === 0) {
      const start = items.map((w) => w.startsAt).sort()[0]!;
      return [{ level, clause: t.timing.from(when(start)) }];
    }
    const part = partOf(items, active, t);
    if (part) return [{ level, clause: t.timing.partly(part) }];
    const end = endOfRun(items, now);
    const next = items
      .map((w) => w.startsAt)
      .filter((start) => start > end)
      .sort()[0];
    const until = t.timing.until(when(end));
    return [{ level, clause: next ? t.timing.again(until, when(next)) : until }];
  });
  if (parts.length === 0) return "";
  const text =
    parts.length === 1
      ? parts[0]!.clause
      : parts.map((p) => `${t.levelAdjective[p.level]} ${p.clause}`).join("; ");
  return `${capitalize(text)}.`;
}
