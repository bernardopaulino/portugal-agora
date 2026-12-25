"use client";

import { Pause, Play } from "lucide-react";

import { RelativeTime } from "@/components/status/relative-time";
import { SourceLine } from "@/components/status/source-line";
import { districts, getDistrict, type Region } from "@/data/districts";
import { useResolvedTheme } from "@/lib/hooks/external";
import type { RadarPlayer } from "@/lib/hooks/radar";
import { useI18n } from "@/lib/i18n/client";
import { rainLevels, type RainLevel } from "@/lib/radar/scale";
import type { Radar } from "@/lib/sources/rainviewer";
import type { SourceResult } from "@/lib/sources/types";
import { formatTime } from "@/lib/time/format";

import { mapPalette } from "./live-map/palette";

/** A chuva de um distrito em palavras, segundo a imagem mais recente. null sem resumo. */
export function DistrictRainText({ radar, slug }: { radar: Radar; slug: string }) {
  const { t } = useI18n();
  const district = getDistrict(slug);
  const newest = radar.frames.at(-1);
  if (!district || !newest || !radar.rain) return null;
  const time = formatTime(newest.time, district.region);
  const rain = radar.rain[slug];
  return rain
    ? t.radar.district(time, rain.level, rain.share, district.region !== "continente")
    : t.radar.districtNone(time, t.inPlace(district));
}

/**
 * Por baixo do mapa, com o radar aberto: a hora da imagem, os comandos para
 * ver as últimas 2 horas, a legenda e, em palavras, onde chove na imagem mais
 * recente (é a mesma informação para quem não vê o mapa).
 */
export function RadarPanel({
  result,
  player,
  region,
  focus,
}: {
  /** null enquanto chega. */
  result: SourceResult<Radar> | null;
  /** null se o browser não conseguir mostrar o mapa: fica só o texto. */
  player: RadarPlayer | null;
  region: Region;
  /** Distrito da página, se for o caso. */
  focus?: string;
}) {
  const { t } = useI18n();
  if (!result) return <p className="text-base text-ink-2">{t.radar.loading}</p>;
  const newest = result.data?.frames.at(-1);
  if (!result.data || !newest) return <p className="text-base">{t.radar.down}</p>;
  return (
    <div className="flex flex-col gap-3">
      {player ? <Player player={player} region={region} /> : null}
      <RainWhere radar={result.data} time={formatTime(newest.time, region)} focus={focus} />
      <p className="text-sm text-ink-2">{t.radar.note}</p>
      <SourceLine result={result} />
    </div>
  );
}

/** A hora da imagem à vista e os comandos: ver as 2 horas seguidas ou escolher a hora. */
function Player({ player, region }: { player: RadarPlayer; region: Region }) {
  const { t } = useI18n();
  const { images, index, playing, loading, complete } = player;
  const shown = images[index];
  const newest = images.at(-1);
  if (!shown || !newest) return null;

  const time = (iso: string) => formatTime(iso, region);
  const status = loading ? t.radar.loadingImage : complete ? null : t.radar.partial;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {images.length > 1 ? (
          <button
            type="button"
            onClick={playing ? player.stop : player.play}
            className="inline-flex min-h-11 items-center gap-2 rounded-full glass-button px-4 font-display text-base font-medium"
          >
            {playing ? (
              <Pause aria-hidden className="size-4" />
            ) : (
              <Play aria-hidden className="size-4" />
            )}
            {playing ? t.radar.stop : t.radar.play}
          </button>
        ) : null}
        <p className="text-base">
          <span className="font-bold tabular-nums">{t.radar.image(time(shown.time))}</span>
          {shown === newest && !loading ? (
            <>
              , <RelativeTime iso={newest.time} region={region} />
            </>
          ) : null}
          <span role="status">{status ? `, ${status}` : null}</span>
        </p>
      </div>
      {images.length > 1 ? (
        <div className="flex items-center gap-3 text-sm text-ink-2 tabular-nums">
          <span aria-hidden>{time(images[0]!.time)}</span>
          <input
            type="range"
            min={0}
            max={images.length - 1}
            step={1}
            value={index}
            onChange={(event) => player.seek(Number(event.target.value))}
            aria-label={t.radar.slider}
            aria-valuetext={time(shown.time)}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-accent"
          />
          <span aria-hidden>{time(newest.time)}</span>
        </div>
      ) : null}
    </>
  );
}

/** A legenda das cores, com os distritos onde chove em cada intensidade. */
function RainWhere({ radar, time, focus }: { radar: Radar; time: string; focus?: string }) {
  const { t } = useI18n();
  const { rain: colors } = mapPalette[useResolvedTheme()];
  const { rain } = radar;
  const places = (level: RainLevel) =>
    focus || !rain
      ? []
      : districts.filter((d) => rain[d.slug]?.level === level).map((d) => t.districtName(d));
  const raining = rain !== null && Object.keys(rain).length > 0;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-base">
        {rain === null ? (
          t.radar.noSummary
        ) : focus ? (
          <DistrictRainText radar={radar} slug={focus} />
        ) : raining ? (
          t.radar.where(time)
        ) : (
          t.radar.nowhere(time)
        )}
      </p>
      <ul data-testid="map-legend" className="flex flex-col gap-1 text-sm text-ink-2">
        {rainLevels.map((level) => (
          <li key={level} className="flex items-start gap-2">
            <span
              aria-hidden
              className="mt-0.5 size-3.5 shrink-0 rounded-sm border border-line"
              style={{ background: colors[level] }}
            />
            <span>
              {t.radar.levels[level]}
              {places(level).length > 0 ? (
                <>
                  : <span className="font-semibold text-ink">{t.join(places(level))}</span>
                </>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
