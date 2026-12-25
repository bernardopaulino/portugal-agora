"use client";

import { useState } from "react";

import { fireDataRegions, regionalCivilProtection, type District } from "@/data/districts";
import { useI18n } from "@/lib/i18n/client";
import { riversOfDistrict } from "@/lib/rivers/sites";
import { districtFireRisk } from "@/lib/state/district";

import { AirAndUv } from "@/components/cards/air-uv";
import { FeedLink } from "@/components/cards/feed-link";
import { FireList } from "@/components/cards/fire-list";
import { HotspotsSection } from "@/components/cards/hotspots";
import { WarningsHistorySection } from "@/components/history/history-sections";
import { DistrictYearSection } from "@/components/history/year-history";
import { PushSection } from "@/components/push/push-toggle";
import { QuakeList } from "@/components/cards/quake-list";
import { RiversSection } from "@/components/cards/rivers";
import { RiskTable } from "@/components/cards/risk-table";
import { WarningGroups } from "@/components/cards/warning-groups";
import { EmptyState, Section } from "@/components/status/section";
import { TopicLayout, useTopic } from "./topic";

/*
 * As páginas de cada tema dentro de um distrito (/lisboa/avisos…): a
 * mesma estrutura das páginas nacionais, só com o que é do distrito.
 * O resumo do distrito (/lisboa) fica só com o boletim e a previsão.
 */

type Props = { district: District };

export function DistrictWarningsView({ district }: Props) {
  const { t } = useI18n();
  const { live, state, controls, mapRef, reference } = useTopic(
    ["warnings", "radar"],
    district.region,
  );
  const inPlace = t.inPlace(district);
  const warnings = (state.warnings.data ?? []).filter((w) => w.place.district === district.slug);
  return (
    <TopicLayout
      title={t.districtPages.warningsTitle(inPlace)}
      intro={t.districtPages.warningsIntro(inPlace)}
      state={live}
      controls={controls}
      mapRef={mapRef}
      district={district}
    >
      <Section id="avisos" title={t.pages.warningsList} result={state.warnings}>
        {t.dataNote ? <p className="text-base text-ink-2">{t.dataNote}</p> : null}
        {state.warnings.data ? (
          <WarningGroups
            warnings={warnings}
            reference={reference}
            emptyText={t.empty.warningsDistrict(inPlace)}
            // Nas ilhas os avisos são por grupo ou por zona; num distrito, o local é redundante.
            showPlaces={district.region !== "continente"}
          />
        ) : (
          <EmptyState>{t.empty.warningsDown}</EmptyState>
        )}
        <FeedLink topic="avisos" district={district} />
      </Section>
      <RiversSection sites={riversOfDistrict(district.slug)} />
      <WarningsHistorySection slugs={[district.slug]} />
      <DistrictYearSection slug={district.slug} />
      <PushSection district={district} />
    </TopicLayout>
  );
}

export function DistrictFiresView({ district }: Props) {
  const { t } = useI18n();
  const { live, state, controls, mapRef, reference } = useTopic(["fires"], district.region);
  const inPlace = t.inPlace(district);
  const fires = (state.fires.data ?? []).filter((f) => f.place.district === district.slug);
  const covered = fireDataRegions.includes(district.region);
  const regional = regionalCivilProtection[district.region];
  return (
    <TopicLayout
      title={t.districtPages.firesTitle(inPlace)}
      intro={t.districtPages.firesIntro(district)}
      state={live}
      controls={controls}
      mapRef={mapRef}
      district={district}
    >
      <Section id="incendios" title={t.pages.firesList} result={covered ? state.fires : undefined}>
        {!covered ? (
          <EmptyState>
            {t.empty.firesNotCovered(inPlace)}{" "}
            {regional ? (
              <a href={regional.url} rel="noopener">
                {t.empty.firesRegional} ({regional.name})
              </a>
            ) : (
              t.empty.firesRegional
            )}
            .
          </EmptyState>
        ) : state.fires.data ? (
          <FireList
            fires={fires}
            reference={reference}
            selection={controls.selection}
            onSelect={controls.showOnMap}
          />
        ) : (
          <EmptyState>
            {t.empty.firesDown}{" "}
            <a href="https://fogos.pt" rel="noopener">
              fogos.pt
            </a>
            .
          </EmptyState>
        )}
        {covered ? <FeedLink topic="incendios" district={district} /> : null}
      </Section>
      <HotspotsSection district={district} fires={fires} reference={reference} />
    </TopicLayout>
  );
}

export function DistrictQuakesView({ district }: Props) {
  const { t } = useI18n();
  const { live, state, controls, mapRef, reference } = useTopic(["quakes"], district.region);
  const inPlace = t.inPlace(district);
  const quakes = (state.earthquakes.data ?? []).filter((q) => q.place.district === district.slug);
  return (
    <TopicLayout
      title={t.districtPages.quakesTitle(inPlace)}
      intro={t.districtPages.quakesIntro(inPlace)}
      state={live}
      controls={controls}
      mapRef={mapRef}
      district={district}
    >
      <Section id="sismos" title={t.pages.quakesList} result={state.earthquakes}>
        {state.earthquakes.data ? (
          <QuakeList
            quakes={quakes}
            reference={reference}
            selection={controls.selection}
            onSelect={controls.showOnMap}
            emptyText={t.empty.quakesNoneDistrict(inPlace)}
            initial={12}
          />
        ) : (
          <EmptyState>{t.empty.quakesDown}</EmptyState>
        )}
        <FeedLink topic="sismos" district={district} />
      </Section>
    </TopicLayout>
  );
}

/** Risco de incêndio por concelho (só no continente), qualidade do ar e UV. */
export function DistrictRiskView({ district }: Props) {
  const { t } = useI18n();
  // O risco de incêndio por concelho só existe no continente.
  const hasRisk = district.region === "continente";
  const { live, state, controls, mapRef } = useTopic(
    hasRisk ? ["risk", "air"] : ["air"],
    district.region,
  );
  const [allRisk, setAllRisk] = useState(false);
  const inPlace = t.inPlace(district);
  const liveRisk = districtFireRisk(state, district.slug);
  // Só os concelhos acima de "reduzido" hoje ou amanhã; os outros ficam dobrados.
  const notableRisk = liveRisk.filter((r) => r.today >= 2 || r.tomorrow >= 2);
  const air = state.airQuality.data?.find((a) => a.district === district.slug);
  const uv = state.uv.data?.filter((u) => u.district === district.slug);

  return (
    <TopicLayout
      title={hasRisk ? t.districtPages.riskTitle(inPlace) : t.districtPages.airTitle(inPlace)}
      intro={
        hasRisk
          ? t.districtPages.riskIntro(t.capitalName(district))
          : t.districtPages.airIntro(t.capitalName(district))
      }
      state={live}
      controls={controls}
      mapRef={mapRef}
      district={district}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-14 @3xl:grid-cols-2">
        {hasRisk ? (
          <Section id="risco" title={t.sections.riskByConcelho} result={state.fireRisk}>
            {!state.fireRisk.data ? (
              <EmptyState>{t.empty.riskDown}</EmptyState>
            ) : notableRisk.length === 0 && !allRisk ? (
              <EmptyState>{t.empty.riskLow}</EmptyState>
            ) : (
              <RiskTable rows={allRisk ? liveRisk : notableRisk} />
            )}
            {liveRisk.length > notableRisk.length ? (
              <button
                type="button"
                onClick={() => setAllRisk((v) => !v)}
                aria-expanded={allRisk}
                className="inline-flex min-h-11 items-center self-start text-base font-bold text-accent underline underline-offset-4"
              >
                {allRisk ? t.lists.riskOnlyNotable : t.lists.riskAll(liveRisk.length)}
              </button>
            ) : null}
          </Section>
        ) : null}

        <Section id="ar" title={t.sections.airUv} result={state.airQuality}>
          <AirAndUv air={air} uv={uv} generatedAt={state.generatedAt} region={district.region} />
          <p className="text-sm text-ink-2">{t.lists.airNoteDistrict(t.capitalName(district))}</p>
        </Section>
      </div>
    </TopicLayout>
  );
}
