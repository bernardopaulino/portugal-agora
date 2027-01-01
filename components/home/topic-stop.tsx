"use client";

import { ArrowRight } from "lucide-react";
import Link from "@/components/layout/link";

import { districts } from "@/data/districts";
import { useI18n } from "@/lib/i18n/client";
import { severityRank } from "@/lib/sources/types";
import type { CountryState } from "@/lib/state/aggregate";
import { topicPage } from "@/lib/routes";
import { isNotableQuake, type Topic, type TopicId } from "@/lib/state/topics";
import { capitalize, formatDayTime, formatNumber } from "@/lib/time/format";
import { cn } from "@/lib/utils";

import { LevelMark } from "@/components/boletim/parts";
import { FireRiskSummary } from "@/components/cards/fire-risk";
import { SeverityBadge } from "@/components/status/severity";

/**
 * O painel de um tema. Em ecrãs largos fica à esquerda, a meio do ecrã;
 * em telemóveis e tablets, com a cena, leva por cima o espaço onde a câmara
 * mostra o tema (sem a cena, os painéis seguem-se sem espaços vazios).
 */
export function TopicStop({
  topic,
  step,
  state,
  framed,
}: {
  topic: Topic;
  step: string;
  state: CountryState;
  framed: boolean;
}) {
  const { t, path } = useI18n();
  const id = topic.id;
  return (
    <section
      data-scene={id}
      aria-labelledby={`tema-${id}`}
      className={cn(
        "mx-auto flex max-w-7xl flex-col px-4 sm:px-6 lg:min-h-[92svh] lg:flex-row lg:items-center",
        framed ? "max-lg:pb-6" : "max-lg:py-3",
      )}
    >
      {framed ? <div data-scene-frame className="h-[42svh] shrink-0 lg:hidden" /> : null}
      <article className="pointer-events-auto flex w-full max-w-xl flex-col gap-5 rounded-3xl p-6 glass sm:p-8">
        <p className="kicker">
          {step} · {topic.label}
        </p>
        <div className="flex items-center gap-4">
          <LevelMark level={topic.level} className="size-12" />
          <h2
            id={`tema-${id}`}
            className="font-display text-title font-semibold tracking-[-0.03em]"
          >
            {topic.value}
          </h2>
        </div>
        {topic.detail ? <p className="text-lg text-ink-2">{topic.detail}</p> : null}
        <TopicSummary id={id} state={state} />
        <p className="border-t border-line pt-4 text-sm text-ink-2">{t.home.legend[id]}</p>
        <Link
          href={path(topicPage[id])}
          className="inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-accent px-5 py-2 font-display text-base leading-tight font-semibold text-accent-ink no-underline shadow-[0_0_28px_-6px_var(--glow)] hover:brightness-110"
        >
          {t.home.cta[id]} <ArrowRight aria-hidden className="size-4" />
        </Link>
      </article>
    </section>
  );
}

function TopicSummary({ id, state }: { id: TopicId; state: CountryState }) {
  const { t, path, locale } = useI18n();
  const reference = new Date(state.generatedAt);
  if (id === "avisos") {
    if (!state.warnings.data) return null;
    const warned = districts
      .map((d) => ({ d, level: state.districts[d.slug]?.level ?? "none" }))
      .filter((x) => x.level !== "none")
      .sort((a, b) => severityRank[b.level] - severityRank[a.level]);
    if (warned.length === 0) return <p className="text-base">{t.home.warnedNone}</p>;
    return (
      <ul className="flex flex-wrap gap-2">
        {warned.slice(0, 10).map(({ d, level }) => {
          return (
            <li key={d.slug}>
              <Link
                href={path(`/${d.slug}`)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-glass-line bg-[var(--stage-2)] py-1 pr-4 pl-1.5 text-base text-ink no-underline hover:border-accent"
              >
                <LevelMark level={level} className="size-8 rounded-full" />
                <span>{t.districtName(d)}</span>
                <span className="sr-only">: {t.levels[level]}</span>
              </Link>
            </li>
          );
        })}
        {warned.length > 10 ? (
          <li className="self-center text-ink-2">{t.home.more(warned.length - 10)}</li>
        ) : null}
      </ul>
    );
  }
  if (id === "incendios") {
    const active = (state.fires.data ?? [])
      .filter((f) => f.active)
      .sort((a, b) => b.operatives - a.operatives);
    if (!state.fires.data) return null;
    if (active.length === 0) return <p className="text-base">{t.home.firesNone}</p>;
    return (
      <ul className="flex flex-col divide-y divide-line">
        {active.slice(0, 3).map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
            <SeverityBadge
              level={f.severity === "none" ? "info" : f.severity}
              label={t.term(f.status)}
            />
            <span className="font-display font-semibold">{f.place.label}</span>
            <span className="ml-auto kicker">{t.home.people(f.operatives)}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (id === "sismos") {
    const notable = (state.earthquakes.data ?? []).filter(isNotableQuake);
    if (!state.earthquakes.data) return null;
    if (notable.length === 0) return <p className="text-base">{t.home.quakesNone}</p>;
    return (
      <ul className="flex flex-col divide-y divide-line">
        {notable.slice(0, 3).map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
            <SeverityBadge
              level={q.severity === "none" ? "info" : q.severity}
              label={t.lists.magnitude(formatNumber(q.magnitude, 1, locale))}
            />
            <span className="font-display font-semibold">{capitalize(t.term(q.place.label))}</span>
            <span className="ml-auto kicker">
              {formatDayTime(q.occurredAt, reference, q.place.region, locale)}
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (id === "risco" && state.fireRisk.data) return <FireRiskSummary risk={state.fireRisk.data} />;
  return null;
}
