import type { Dictionary } from "@/lib/i18n/dictionaries";
import { severityRank, type Severity, type WarningEvent } from "@/lib/sources/types";

/*
 * Os avisos do IPMA arrumados para se lerem: agrupados por tipo, nível e
 * texto, com as janelas de tempo e os locais de cada grupo.
 */

export interface WarningWindow {
  startsAt: string;
  endsAt: string;
  /** Avisos desta janela (um por área), por ordem alfabética do local. */
  items: WarningEvent[];
}

export interface WarningGroup {
  key: string;
  severity: Severity;
  type: string;
  description?: string;
  /** Janelas de tempo, por ordem de início. */
  windows: WarningWindow[];
  /** Todos os avisos do grupo. */
  items: WarningEvent[];
}

/**
 * Agrupa avisos com o mesmo tipo, nível e texto. O IPMA emite o mesmo
 * aviso para muitos distritos e para vários dias; mostramos o texto uma
 * vez, com cada janela de tempo e os seus locais.
 */
export function groupWarnings(warnings: WarningEvent[]): WarningGroup[] {
  const groups = new Map<string, WarningGroup>();
  for (const w of warnings) {
    const key = [w.type, w.severity, w.description ?? ""].join("|");
    const group = groups.get(key) ?? {
      key,
      severity: w.severity,
      type: w.type,
      description: w.description,
      windows: [],
      items: [],
    };
    group.items.push(w);
    const window = group.windows.find((x) => x.startsAt === w.startsAt && x.endsAt === w.endsAt);
    if (window) window.items.push(w);
    else group.windows.push({ startsAt: w.startsAt, endsAt: w.endsAt, items: [w] });
    groups.set(key, group);
  }
  for (const g of groups.values()) {
    g.windows.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    for (const x of g.windows)
      x.items.sort((a, b) => a.place.label.localeCompare(b.place.label, "pt"));
  }
  return [...groups.values()].sort(
    (a, b) =>
      severityRank[b.severity] - severityRank[a.severity] ||
      a.windows[0]!.startsAt.localeCompare(b.windows[0]!.startsAt) ||
      b.items.length - a.items.length,
  );
}

/** Tipos de aviso em minúsculas, sem repetições: "trovoada e precipitação". */
export function warningTypes(warnings: WarningEvent[], t: Dictionary): string {
  return t.join([...new Set(warnings.map((w) => t.term(w.type.toLowerCase())))]);
}
