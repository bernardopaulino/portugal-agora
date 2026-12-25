"use client";

import Link from "next/link";

import type { RiverSite } from "@/data/rivers";
import { useRivers } from "@/lib/hooks/rivers";
import { useI18n } from "@/lib/i18n/client";
import { riverLevel, roundFlow, type RiverLevel } from "@/lib/rivers/level";
import type { RiverFlow } from "@/lib/sources/snirh";
import { formatLongDate, formatNumber } from "@/lib/time/format";

import { EmptyState, Section } from "@/components/status/section";
import { SeverityBadge, type Level } from "@/components/status/severity";

/*
 * Os rios de um concelho, de um distrito ou do país: o caudal medido no último
 * dia, e quão raro é quando não é o normal. É de ontem ou de anteontem: diz-se
 * o dia, "Normal" não leva o verde de "tudo bem", e aponta-se para os alertas
 * oficiais, que são de agora.
 */
const badge = ["info", "yellow", "orange", "red"] as const satisfies Level[];

interface River extends RiverFlow {
  site: RiverSite;
  level: RiverLevel;
}

export function RiversSection({
  sites,
  summary = false,
  size,
}: {
  /** Sem pontos de medição, não se mostra nada. */
  sites: RiverSite[];
  /** No país todo: só se listam os rios que saem do normal. */
  summary?: boolean;
  size?: "lg" | "md";
}) {
  const { t, locale, path } = useI18n();
  const result = useRivers(sites.length > 0);
  if (!result || sites.length === 0) return null;

  const flows = result.data?.flows ?? {};
  const rivers = sites.flatMap((site): River[] => {
    const measured = flows[site.id];
    return measured ? [{ site, ...measured, level: riverLevel(measured.flow, site.limits) }] : [];
  });
  const rows = (summary ? rivers.filter((r) => r.level > 0) : rivers).toSorted(
    (a, b) => b.level - a.level,
  );
  const normal = summary ? rivers.filter((r) => r.level === 0).map((r) => r.site) : [];
  const missing = sites.filter((site) => !flows[site.id]);
  const names = [...new Set(sites.map(t.rivers.riverName))];
  const list = (some: RiverSite[]) => t.join(some.map(t.rivers.site));

  return (
    <Section
      id="rios"
      title={names.length === 1 ? t.rivers.titleOf(names[0]!) : t.rivers.title}
      result={result}
      size={size}
    >
      {rivers.length === 0 || !result.data ? (
        <EmptyState>{t.rivers.down}</EmptyState>
      ) : (
        <>
          <p className="text-base">{t.rivers.measured(formatLongDate(result.data.day, locale))}</p>
          {rows.length > 0 ? (
            <ul className="flex flex-col border-t border-line">
              {rows.map((river) => (
                <RiverRow key={river.site.id} river={river} />
              ))}
            </ul>
          ) : (
            <EmptyState>
              {missing.length === 0
                ? t.rivers.allNormal(t.join(names))
                : t.rivers.othersNormal(list(normal))}
            </EmptyState>
          )}
          {rows.length > 0 && normal.length > 0 ? (
            <p className="text-base">{t.rivers.othersNormal(list(normal))}</p>
          ) : null}
          {missing.length > 0 ? (
            <p className="text-base">{t.rivers.missing(list(missing))}</p>
          ) : null}
        </>
      )}
      <div className="flex flex-col gap-1.5 text-sm text-ink-2">
        {/* Cada nível que está na lista explica-se uma vez só. */}
        {([1, 2, 3] as const)
          .filter((level) => rows.some((r) => r.level === level))
          .map((level) => (
            <p key={level}>
              <strong>{t.rivers.levels[level]}:</strong> {t.rivers.rarity[level]}
            </p>
          ))}
        <p>
          {t.rivers.note} <Link href={path("/fontes#rios")}>{t.rivers.howWeRead}</Link>.
        </p>
        <p>
          {t.rivers.official}{" "}
          <a href={t.rivers.officialUrl} rel="noopener">
            {t.rivers.officialName}
          </a>
          .
        </p>
      </div>
    </Section>
  );
}

function RiverRow({ river: { site, flow, before, level } }: { river: River }) {
  const { t, locale } = useI18n();
  const shown = (value: number) => {
    const rounded = roundFlow(value);
    return formatNumber(rounded, Number.isInteger(rounded) ? 0 : 1, locale);
  };
  return (
    <li className="flex flex-col gap-1.5 border-b border-line py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-lg font-bold">{t.rivers.site(site)}</span>
        <SeverityBadge level={badge[level]} label={t.rivers.levels[level]} />
      </div>
      {/* A véspera só interessa a quem está a ver o rio subir ou descer. */}
      <p className="text-base">
        {flow === 0
          ? t.rivers.noFlow
          : t.rivers.flow(shown(flow), level > 0 && before !== null ? shown(before) : null)}
      </p>
    </li>
  );
}
