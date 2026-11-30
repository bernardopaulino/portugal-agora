"use client";

import { Map as MapLibreMap, NavigationControl, type MapMouseEvent } from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { getDistrict, regionBounds, type Region } from "@/data/districts";
import { useResolvedTheme } from "@/lib/hooks/external";
import { useI18n } from "@/lib/i18n/client";
import { FIT_PADDING } from "@/lib/map/camera";
import { clickableLayers, selectionFromFeature } from "@/lib/map/picking";
import { BASE_STYLES, boundariesAttribution, mapLocale } from "@/lib/map/style";
import { isSameSelection, type OnSelect, type Selection } from "@/lib/selection";

import { initialCamera, refit, tilt, type CameraState } from "./camera";
import { applyPortugueseLabels, fillMissingImages, removeBrokenLayers } from "./style-setup";

interface Options {
  focus?: string;
  region: Region;
  selection: Selection | null;
  onSelect: OnSelect;
  onClear: () => void;
  onWebglLost?: () => void;
}

/**
 * O mapa MapLibre: criado uma vez, com o estilo base do tema. Devolve os
 * refs que os outros efeitos usam e `styleVersion`, que muda a cada estilo
 * carregado (é quando as camadas do site têm de ser criadas de novo).
 */
export function useMapInstance({
  focus,
  region,
  selection,
  onSelect,
  onClear,
  onWebglLost,
}: Options) {
  const { t } = useI18n();
  const theme = useResolvedTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const navRef = useRef<NavigationControl | null>(null);
  const cameraRef = useRef<CameraState>(initialCamera());
  // Falso entre um setStyle() e o "style.load" seguinte: nesse intervalo o
  // estilo não está pronto (getStyle() devolve undefined, addLayer falha).
  const styleReadyRef = useRef(false);
  const [styleVersion, setStyleVersion] = useState(0);

  // Lidos só ao criar o mapa (o enquadramento inicial e os textos dos controlos)
  // ou quando a pessoa toca no mapa: nada disto deve recriar o mapa.
  const initialView = useEffectEvent(() => ({
    bounds: regionBounds[(focus ? getDistrict(focus) : undefined)?.region ?? region],
    attribution: boundariesAttribution(t),
    locale: mapLocale(t),
  }));
  const pick = useEffectEvent((next: Selection) => {
    // Segundo toque no que já está selecionado: tira a seleção (e o mapa afasta).
    if (isSameSelection(selection, next)) onClear();
    else onSelect(next);
  });
  const contextLost = useEffectEvent(() => onWebglLost?.());

  // Criar o mapa uma vez. (O efeito volta a correr quando a página reaparece:
  // o Next guarda escondidas as páginas já visitadas e o React desmonta e volta
  // a montar os efeitos. Cada mapa novo começa do zero, também na vista 3D.)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const camera = cameraRef.current;
    delete container.dataset.pitch;
    camera.was3d = false;
    camera.entered = false;
    camera.userMoved = false;
    camera.hadSelection = false;
    const { bounds, attribution, locale } = initialView();
    const map = new MapLibreMap({
      container,
      style: BASE_STYLES[document.documentElement.dataset.theme === "dark" ? "dark" : "light"],
      bounds,
      fitBoundsOptions: { padding: FIT_PADDING },
      attributionControl: { compact: true, customAttribution: attribution },
      cooperativeGestures: true,
      locale,
      dragRotate: false,
      pitchWithRotate: false,
      maxZoom: 13,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    navRef.current = new NavigationControl({ showCompass: false });
    map.addControl(navRef.current, "top-right");
    // Ao remover o mapa, o MapLibre liberta o contexto; isso não é uma falha.
    let removed = false;
    map.on("webglcontextlost", () => {
      if (!removed) contextLost();
    });
    fillMissingImages(map);
    map.on("style.load", () => {
      removeBrokenLayers(map);
      styleReadyRef.current = true;
      applyPortugueseLabels(map);
      setStyleVersion((v) => v + 1);
    });
    // Créditos fechados por defeito (continuam acessíveis no botão "i").
    map.once("load", () => {
      const attrib = container.querySelector(".maplibregl-ctrl-attrib");
      attrib?.classList.remove("maplibregl-compact-show");
      attrib?.removeAttribute("open");
    });

    for (const id of clickableLayers) {
      map.on("mouseenter", id, () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", id, () => (map.getCanvas().style.cursor = ""));
    }
    map.on("click", (e: MapMouseEvent) => {
      const hit = map.queryRenderedFeatures(e.point, {
        layers: clickableLayers.filter((id) => map.getLayer(id)),
      })[0];
      if (!hit) return;
      const next = selectionFromFeature(hit.properties as Record<string, string>, hit.geometry);
      if (next) pick(next);
    });

    // O primeiro enquadramento pode acontecer antes de o contentor ter a
    // largura final (em ecrãs largos, Portugal ficava encostado à esquerda).
    // A cada mudança de tamanho, o mapa ajusta-se e volta a enquadrar, até a
    // pessoa arrastar ou ampliar (só esses movimentos trazem originalEvent).
    camera.fit = (duration) =>
      map.fitBounds(bounds, { padding: FIT_PADDING, duration, ...tilt(map) });
    map.on("movestart", (e) => {
      if ((e as { originalEvent?: Event }).originalEvent) camera.userMoved = true;
    });
    // A inclinação no fim de cada movimento (para os testes verem a vista 3D).
    map.on("moveend", () => {
      container.dataset.pitch = String(Math.round(map.getPitch()));
    });
    const observer = new ResizeObserver(() => {
      map.resize();
      refit(map, cameraRef);
    });
    observer.observe(container);

    mapRef.current = map;
    return () => {
      observer.disconnect();
      removed = true;
      map.remove();
      mapRef.current = null;
      // Quando a página volta a aparecer, nasce um mapa novo: até o estilo
      // dele carregar, os outros efeitos não podem acrescentar camadas.
      styleReadyRef.current = false;
    };
  }, []);

  // Mudar o estilo base quando o tema muda (depois do primeiro estilo: o
  // mapa já nasce com o tema da página).
  const styleLoaded = styleVersion > 0;
  const swapStyle = useEffectEvent((next: "light" | "dark") => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;
    styleReadyRef.current = false;
    map.setStyle(BASE_STYLES[next]);
  });
  useEffect(() => swapStyle(theme), [theme]);

  return { containerRef, mapRef, navRef, cameraRef, styleReadyRef, styleVersion, theme };
}
