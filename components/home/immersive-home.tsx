"use client";

import { ArrowDown, ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "@/components/layout/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { getDistrict } from "@/data/districts";
import { useLiveState } from "@/lib/hooks/live-state";
import { useWebGLEnhancement } from "@/lib/hooks/webgl";
import { useI18n } from "@/lib/i18n/client";
import { countryLevel, levelsByDistrict } from "@/lib/state/levels";
import { districtRisk, mapMarkers, sceneMarkers } from "@/lib/state/markers";
import { PENDING_STATE } from "@/lib/state/pending";
import { topicPage } from "@/lib/routes";
import { countryHeadline, districtCaption, nationalCaption } from "@/lib/state/bulletin";
import { nationalTopics } from "@/lib/state/topics";
import { cn } from "@/lib/utils";

import { MyPlace } from "./my-place";
import { TopicStop } from "./topic-stop";

import { BulletinMap } from "@/components/boletim/bulletin-map";
import { startNavigationFeedback } from "@/components/layout/navigation-progress";
import { DistrictIndex } from "@/components/boletim/district-index";
import { BulletinStamp } from "@/components/boletim/bulletin-stamp";
import { LowerThird, MapLegend, TopicList } from "@/components/boletim/parts";
import { WarningTiming } from "@/components/boletim/warning-timing";
import { Section } from "@/components/status/section";

// A cena (three) chega depois do primeiro desenho; até lá, e sem WebGL, fica o mapa SVG.
const PortugalScene = dynamic(() => import("@/components/scene/portugal-scene"), { ssr: false });

/**
 * A página inicial: o país em 3D, fixo atrás da página, e um painel de
 * vidro por cima. O primeiro painel é o boletim (título, hora, temas e a
 * legenda que acompanha o distrito apontado); depois, um painel por tema,
 * e a câmara viaja até ele com o scroll. No fim, todos os distritos.
 */
export function ImmersiveHome() {
  const { t, path } = useI18n();
  const router = useRouter();
  // O HTML não leva dados (página estática): até o /api/state responder, o
  // mapa e a cena ficam a cinzento e o boletim diz "A atualizar os dados…".
  const live = useLiveState();
  const state = live ?? PENDING_STATE;
  const [pointed, setPointed] = useState<string | null>(null);
  const enhance = useWebGLEnhancement();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const scene = enhance && !failed;

  const levels = levelsByDistrict(state);
  const topics = nationalTopics(state, t);
  const reference = new Date(state.generatedAt);
  const caption = pointed ? districtCaption(state, pointed, t) : null;
  const national = countryLevel(state);
  const { fires, quakes } = sceneMarkers(state);
  const pointedDistrict = pointed ? getDistrict(pointed) : undefined;

  return (
    <div className="relative">
      {scene ? (
        <div
          aria-hidden
          data-scene-ready={ready ? "on" : "off"}
          className={cn(
            "fixed inset-0 z-0 transition-opacity duration-700",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          <PortugalScene
            levels={levels}
            risk={districtRisk(state)}
            fires={fires}
            quakes={quakes}
            pointed={pointed}
            onPoint={setPointed}
            onOpen={(slug) => {
              startNavigationFeedback(path(`/${slug}`));
              router.push(path(`/${slug}`));
            }}
            onReady={() => setReady(true)}
            onFailed={() => setFailed(true)}
            regionLabels={{ acores: t.stage.acores, madeira: t.stage.madeira }}
            pointedLabel={
              pointedDistrict
                ? {
                    name: t.districtName(pointedDistrict),
                    level: t.levels[levels[pointedDistrict.slug] ?? "unknown"],
                    open: t.caption.open(t.districtName(pointedDistrict)),
                  }
                : undefined
            }
          />
        </div>
      ) : null}
      {/* Vinheta: o texto fica legível por cima da cena, sem esconder o país. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(120%_90%_at_75%_40%,transparent_35%,var(--bg)_100%)] max-lg:bg-[linear-gradient(to_bottom,transparent_55%,var(--bg)_100%)]"
      />

      <div className="pointer-events-none relative z-10">
        {/* O boletim. */}
        <section
          data-scene="hero"
          aria-labelledby="boletim-titulo"
          className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-2 pb-10 sm:px-6 lg:min-h-[calc(100svh-8rem)] lg:grid-cols-12 lg:items-center lg:pt-10"
        >
          {/*
           * Telemóveis e tablets: o espaço do país, entre o cabeçalho e o painel.
           * A cena enquadra-o aqui; sem ela (a carregar, sem WebGL ou a poupar
           * dados) fica cá o mapa plano. Em ecrãs baixos encolhe, e abaixo de
           * 600 px de altura desaparece: aí o título tem de aparecer no
           * primeiro ecrã, e o país aparece logo no primeiro tema.
           */}
          {/*
           * Um só mapa plano para todos os ecrãs (eram dois, um escondido por
           * CSS: ~53 KB a mais em cada HTML, lidos da cache ISR da Vercel a
           * cada visita). Em ecrãs largos o espaço do país passa a
           * display: contents (a cena mede-o como vazio, tal como quando
           * estava escondido) e o mapa vai para a coluna da direita.
           */}
          <div
            data-scene-frame
            className="flex h-[clamp(8rem,100svh_-_27rem,22rem)] justify-center lg:contents max-lg:[@media(max-height:600px)]:hidden"
          >
            {!ready ? (
              <div className="flex h-full w-full justify-center lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:h-auto xl:col-span-7 xl:col-start-6">
                <BulletinMap
                  levels={levels}
                  markers={mapMarkers(state)}
                  pointed={pointed}
                  onPoint={setPointed}
                  className="pointer-events-auto max-lg:h-full max-lg:w-auto max-lg:max-w-full lg:max-w-[480px]"
                />
              </div>
            ) : null}
          </div>

          {/* Em ecrãs largos, a cena enquadra o país e as ilhas à direita deste painel. */}
          <div
            data-scene-panel
            className="pointer-events-auto flex flex-col gap-5 rounded-3xl p-6 glass sm:p-8 lg:col-span-6 xl:col-span-5"
          >
            <p className="flex items-center gap-2 kicker">
              <span
                aria-hidden
                className="size-2 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]"
              />
              {t.home.kicker}
            </p>
            <h1
              id="boletim-titulo"
              className="title-in font-display text-[clamp(2.1rem,1.1rem+2.6vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance"
            >
              {live ? countryHeadline(live.levelKnown, live.districts, t) : t.meta.homeKicker}
            </h1>
            {live?.levelKnown ? (
              <WarningTiming warnings={live.warnings.data ?? []} reference={reference} />
            ) : null}
            <BulletinStamp iso={live?.generatedAt} />
            <MyPlace state={live ?? null} />
            {live ? (
              <TopicList topics={topics} hrefFor={(id) => path(topicPage[id])} compact />
            ) : null}
            <p className="text-sm text-ink-2">
              {t.stage.levelRule} <Link href={path("/fontes#niveis")}>{t.stage.howWeRead}</Link>
            </p>
          </div>

          <div className="pointer-events-auto flex flex-col gap-3 lg:col-span-12">
            {caption ? (
              <LowerThird
                level={caption.level}
                levelLabel={t.levels[caption.level]}
                captionKey={caption.slug}
                action={
                  <Link
                    href={path(`/${caption.slug}`)}
                    className="inline-flex items-center gap-1.5 font-semibold"
                  >
                    {t.caption.open(caption.name)} <ArrowRight aria-hidden className="size-4" />
                  </Link>
                }
              >
                <span className="font-display text-2xl font-semibold tracking-[-0.02em]">
                  {caption.name}
                </span>
                <span className="text-base text-ink-2">
                  {caption.line}
                  {caption.activeFires > 0 ? t.caption.fires(caption.activeFires) : ""}.
                </span>
              </LowerThird>
            ) : (
              <LowerThird level={national} levelLabel={t.levels[national]} captionKey="pais">
                <span className="font-display text-2xl font-semibold tracking-[-0.02em]">
                  {t.caption.country}
                </span>
                <span className="text-base text-ink-2">
                  {live ? nationalCaption(live, reference, t) : t.concelho.loading}
                </span>
              </LowerThird>
            )}
            {/* Abaixo de 1024px a legenda fica por cima da terra: vai num vidro. */}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-lg:rounded-2xl max-lg:px-4 max-lg:py-3 max-lg:glass">
              <MapLegend />
              <p className="flex items-center gap-2 kicker">
                {t.home.scroll} <ArrowDown aria-hidden className="size-3.5" />
              </p>
            </div>
          </div>
        </section>

        {/* Um painel por tema; a câmara viaja até cada um. */}
        {(live ? topics : []).map((topic, i) => (
          <TopicStop
            key={topic.id}
            topic={topic}
            step={t.home.step(i + 1, topics.length)}
            state={state}
            framed={scene}
          />
        ))}

        <section
          data-scene="distritos"
          className={cn("mx-auto max-w-7xl px-4 sm:px-6 lg:pt-[30svh]", scene ? "" : "max-lg:pt-6")}
        >
          {scene ? <div data-scene-frame className="h-[30svh] lg:hidden" /> : null}
          <div className="pointer-events-auto">
            <Section id="distritos" title={t.sections.allDistricts}>
              <DistrictIndex state={state} />
            </Section>
          </div>
        </section>
      </div>
    </div>
  );
}
