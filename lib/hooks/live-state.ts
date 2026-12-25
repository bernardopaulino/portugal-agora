"use client";

import { useCallback, useRef, useState } from "react";
import useSWR from "swr";

import type { Region } from "@/data/districts";
import { getDistrict } from "@/data/districts";
import type { Selection } from "@/lib/selection";
import type { LayerId } from "@/lib/map/layers";
import type { CountryState } from "@/lib/state/aggregate";
import { takeEarlyState } from "@/lib/state/early-fetch";

import { useHash } from "./external";

/** Quantas respostas de /api/state chegaram desde que o site abriu (ver useHighlightNew). */
let refreshes = 0;
export const refreshCount = () => refreshes;

const fetcher = async (url: string): Promise<CountryState> => {
  // O primeiro pedido já foi feito pelo <head> (lib/state/early-fetch.ts).
  const early = takeEarlyState();
  const response = (await early?.catch(() => undefined)) ?? (await fetch(url));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const state: CountryState = await response.json();
  refreshes += 1;
  return state;
};

/**
 * O estado do país no browser, renovado a cada minuto: null até chegar.
 *
 * Nenhuma página leva dados no HTML. Assim são todas estáticas (geradas no
 * deploy e nunca renovadas) e não gastam "ISR writes" da Vercel (limite do
 * plano Hobby). Os dados vêm sempre do /api/state, gerado a pedido e
 * guardado 30 s na CDN, que não é ISR.
 */
export function useLiveState(): CountryState | null {
  const { data } = useSWR("/api/state", fetcher, {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
    keepPreviousData: true,
  });
  return data ?? null;
}

/**
 * Estado do mapa detalhado de uma página: a camada mostrada (uma de cada
 * vez, a do tema da página), o que está selecionado e a zona. `showOnMap`
 * seleciona e desce até ao mapa. O endereço pode pedir outra camada da página
 * ("/avisos#radar").
 * O ref da secção do mapa vem à parte: o React Compiler não deixa passar
 * um objeto com um ref durante o render.
 */
export function useMapControls(views: readonly LayerId[], initialRegion: Region = "continente") {
  const asked = useHash();
  // A escolha vale para o endereço em que foi feita: chegar outra vez por uma
  // ligação com "#radar" abre o radar, mesmo com a página guardada pelo Next.
  const [chosen, setChosen] = useState<{ layer: LayerId; hash: string }>();
  const layer =
    (chosen?.hash === asked ? chosen.layer : views.find((v) => v === asked)) ?? views[0]!;
  const setLayer = useCallback((next: LayerId) => setChosen({ layer: next, hash: asked }), [asked]);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [region, setRegion] = useState<Region>(initialRegion);
  const mapRef = useRef<HTMLElement>(null);

  // Em ecrãs largos o mapa está ao lado da lista e já à vista: aí não se desce.
  const scrollToMap = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const { top, bottom } = map.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    map.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const showOnMap = useCallback(
    (s: Selection) => {
      setSelection(s);
      if (s.type === "event") setRegion(s.region);
      else {
        const d = getDistrict(s.type === "concelho" ? s.district : s.slug);
        if (d) setRegion(d.region);
      }
      scrollToMap();
    },
    [scrollToMap],
  );

  return {
    mapRef,
    map: {
      layer,
      setLayer,
      selection,
      setSelection,
      region,
      setRegion,
      showOnMap,
      scrollToMap,
    },
  };
}
