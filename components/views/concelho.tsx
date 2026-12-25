"use client";

import { type Concelho } from "@/data/concelhos";
import { type District } from "@/data/districts";
import { warningAreasOf } from "@/data/warning-areas";
import { useConcelhoForecast } from "@/lib/hooks/concelho-forecast";
import { useLiveState } from "@/lib/hooks/live-state";
import { useWeather } from "@/lib/hooks/weather";
import { useI18n } from "@/lib/i18n/client";
import { riversOfConcelho } from "@/lib/rivers/sites";
import {
  concelhoNearby,
  concelhoTiles,
  FIRE_RADIUS_KM,
  QUAKE_RADIUS_KM,
} from "@/lib/state/concelho";

import { ForecastStrip } from "@/components/boletim/forecast-strip";
import { HourlyStrip } from "@/components/boletim/hourly-strip";
import { ObservationCard, SeaCard } from "@/components/boletim/now-and-sea";
import { PageHead } from "@/components/boletim/page-head";
import { AirAndUv } from "@/components/cards/air-uv";
import { RainAndDrought } from "@/components/cards/rain-drought";
import { FireList } from "@/components/cards/fire-list";
import { QuakeList } from "@/components/cards/quake-list";
import { RiskTable } from "@/components/cards/risk-table";
import { RiversSection } from "@/components/cards/rivers";
import { WarningGroups } from "@/components/cards/warning-groups";
import { ConcelhoMap } from "@/components/concelho/map";
import { ConcelhoSummary } from "@/components/concelho/summary";
import { NearMeCheck } from "@/components/layout/near-me-check";
import { PushSection } from "@/components/push/push-toggle";
import { EmptyState, Section } from "@/components/status/section";

/*
 * A página de um concelho (/lisboa/sintra). Não leva dados no HTML: tudo
 * chega pelo /api/state, /api/weather e /api/forecast (gerados a pedido,
 * em cache na CDN), para as ~600 páginas dos concelhos não contarem para o
 * limite de "ISR writes" da Vercel.
 *
 * Por ordem: um resumo num relance (um mosaico por tema) ao lado do mapa;
 * o tempo (agora e o ar, as próximas horas, os próximos dias); os avisos, o
 * risco de incêndio e o rio, se lá passar um; os incêndios e sismos perto, só
 * quando há alguma coisa (incluem os concelhos vizinhos: um incêndio na
 * fronteira também importa); no fim a chuva, a seca e o mar. Cada linha tem
 * dois cartões da mesma altura.
 */

export function ConcelhoView({ concelho, district }: { concelho: Concelho; district: District }) {
  const { t, path } = useI18n();
  const state = useLiveState();
  const weather = useWeather();
  const { own: ownData, place: ownPlace, days } = useConcelhoForecast(concelho, district);
  const name = t.concelhoName(concelho.dico, concelho.name);
  const warningAreas = warningAreasOf(concelho);
  const inZone = t.inZone(district, warningAreas);

  const head = (
    <PageHead
      title={name}
      intro={`${t.concelho.kicker(district.region, t.districtName(district))}. ${t.concelho.intro(district.region)}`}
      generatedAt={state?.generatedAt}
      back={{ href: path(`/${district.slug}`), label: t.districtName(district) }}
    />
  );
  if (!state) {
    return (
      <>
        {head}
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <p role="status" className="text-base text-ink-2">
            {t.concelho.loading}
          </p>
        </div>
      </>
    );
  }

  const reference = new Date(state.generatedAt);
  const nearby = concelhoNearby(state, weather, concelho, district, ownData);
  const { warnings, fires, quakes, riskRows, station, seaSpot, air, uv, showFires, showQuakes } =
    nearby;
  // Só uma diferença de altitude que se note no termómetro (300 m ≈ 2 °C).
  const climb =
    station?.climb != null && Math.abs(station.climb) >= 300
      ? Math.round(station.climb / 50) * 50
      : null;
  const tiles = concelhoTiles(state, nearby, concelho, district, days, t);

  /** Uma linha de dois cartões da mesma altura; um cartão sozinho ocupa a linha. */
  const row = "grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 lg:[&>*:only-child]:col-span-2";

  return (
    <>
      {head}
      <NearMeCheck concelho={concelho} />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-8 sm:px-6 lg:gap-8">
        {/* 1. Num relance: o resumo e o mapa. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-8">
          <ConcelhoSummary tiles={tiles} />
          <Section id="mapa" title={t.concelho.mapTitle} size="md">
            <div className="lg:[&_svg]:max-h-[14rem]">
              <ConcelhoMap concelho={concelho} district={district} fires={fires} quakes={quakes} />
            </div>
          </Section>
        </div>

        {/* 2. O tempo: agora, as próximas horas e os próximos dias. */}
        <div id="tempo" className={`${row} scroll-mt-28`}>
          {station && weather ? (
            <ObservationCard
              observation={station.observation}
              result={weather.stations}
              district={district}
              note={
                station.km >= 5 || climb !== null
                  ? t.concelho.stationDistance(Math.round(station.km), climb)
                  : undefined
              }
            />
          ) : null}
          {ownData && ownData.hours.length > 0 ? (
            <HourlyStrip hours={ownData.hours} now={reference} region={district.region} card />
          ) : null}
        </div>
        {days ? (
          <div className="flex flex-col gap-2">
            <ForecastStrip
              days={days}
              reference={reference}
              region={district.region}
              title={
                ownData
                  ? t.concelho.forecastTitle(name)
                  : t.stage.forecastFor(t.capitalName(district))
              }
            />
            {!ownData ? (
              <p className="text-sm text-ink-2">
                {t.concelho.forecastNote(t.capitalName(district))}
              </p>
            ) : ownPlace && ownPlace.toLowerCase() !== concelho.name.toLowerCase() ? (
              <p className="text-sm text-ink-2">{t.concelho.forecastPlace(ownPlace)}</p>
            ) : null}
          </div>
        ) : null}

        {/* 3. Avisos e riscos. */}
        <div className={row}>
          <Section id="avisos" title={t.concelho.warningsTitle} result={state.warnings} size="md">
            <p className="text-base text-ink-2">
              {t.concelho.warningsNote(district.region, inZone)}
            </p>
            {state.warnings.data ? (
              <WarningGroups
                warnings={warnings}
                reference={reference}
                emptyText={t.concelho.warningsNone(inZone)}
                // Na Madeira um concelho tem mais do que uma área (costa e serra).
                showPlaces={district.region !== "continente"}
              />
            ) : (
              <EmptyState>{t.empty.warningsDown}</EmptyState>
            )}
          </Section>
          <Section id="risco" title={t.concelho.riskTitle} result={state.fireRisk} size="md">
            {district.region !== "continente" ? (
              <EmptyState>{t.concelho.riskMainlandOnly}</EmptyState>
            ) : riskRows.length > 0 ? (
              <>
                <RiskTable rows={riskRows} current={concelho.dico} />
                <p className="text-sm text-ink-2">{t.concelho.riskNeighbours}</p>
              </>
            ) : (
              <EmptyState>{t.empty.riskDown}</EmptyState>
            )}
          </Section>
        </div>
        <RiversSection sites={riversOfConcelho(concelho.dico)} size="md" />
        <PushSection district={district} zone={warningAreas} />
        {showFires || showQuakes ? (
          <div className={row}>
            {showFires ? (
              <Section
                id="incendios"
                title={t.concelho.firesNearTitle(FIRE_RADIUS_KM)}
                result={state.fires}
                size="md"
              >
                <FireList fires={fires} reference={reference} />
              </Section>
            ) : null}
            {showQuakes ? (
              <Section
                id="sismos"
                title={t.concelho.quakesTitle(QUAKE_RADIUS_KM)}
                result={state.earthquakes}
                size="md"
              >
                <QuakeList quakes={quakes} reference={reference} initial={12} />
              </Section>
            ) : null}
          </div>
        ) : null}

        {/* 4. O ambiente: o ar, o UV e o pólen; a chuva e a seca; o mar. */}
        <div className={row}>
          <Section id="ar" title={t.concelho.airTitle} result={state.airQuality} size="md">
            <AirAndUv air={air} uv={uv} generatedAt={state.generatedAt} region={district.region} />
            <p className="text-sm text-ink-2">{t.lists.airNoteDistrict(t.capitalName(district))}</p>
          </Section>
          {district.region === "continente" ? (
            <RainAndDrought dico={concelho.dico} />
          ) : seaSpot && weather ? (
            <SeaCard
              spots={[seaSpot]}
              result={weather.sea}
              reference={reference}
              region={district.region}
            />
          ) : null}
        </div>
        {district.region === "continente" && seaSpot && weather ? (
          <SeaCard
            spots={[seaSpot]}
            result={weather.sea}
            reference={reference}
            region={district.region}
          />
        ) : null}
      </div>
    </>
  );
}
