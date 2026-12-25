"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import useSWR from "swr";

import { nearestFrame, radarPlaylist, type RadarFrame } from "@/lib/radar/playlist";
import type { Radar } from "@/lib/sources/rainviewer";
import type { SourceResult } from "@/lib/sources/types";

const fetcher = async (url: string): Promise<SourceResult<Radar>> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

const DOWN: SourceResult<Radar> = { id: "rainviewer", status: "unavailable", data: null };

/**
 * O radar de chuva (/api/radar), só com a camada aberta: null enquanto chega;
 * se o pedido falhar sem haver nada antes, a fonte aparece como indisponível.
 */
export function useRadar(enabled: boolean): SourceResult<Radar> | null {
  const { data, error } = useSWR(enabled ? "/api/radar" : null, fetcher, {
    // Há uma imagem nova de 10 em 10 min.
    refreshInterval: 3 * 60_000,
    revalidateOnFocus: true,
    focusThrottleInterval: 60_000,
  });
  return data ?? (error ? DOWN : null);
}

/** O que o mapa precisa de saber do radar. */
export interface RadarView {
  /** As imagens a carregar: só a mais recente, até a pessoa pedir as outras. */
  frames: RadarFrame[];
  /** O caminho da imagem à vista. */
  shown?: string;
  /** Estas imagens acabaram de carregar; `complete` é falso se faltar alguma parte. */
  onSettled: (frames: RadarFrame[], complete: boolean) => void;
}

/** Tempo de cada imagem quando se veem as 2 horas seguidas. */
const STEP_MS = 600;
/** Se as imagens demorarem mais do que isto a carregar, avança-se na mesma. */
const MAX_WAIT_MS = 8000;

const keyOf = (frames: RadarFrame[]) => frames.map((f) => f.path).join();

/**
 * Os comandos do radar: que imagem está à vista e a passagem pelas últimas 2
 * horas, que só anda quando a pessoa pede e para sozinha na mais recente.
 */
export function useRadarPlayer(frames: RadarFrame[] | undefined) {
  const images = useMemo(() => radarPlaylist(frames ?? []), [frames]);
  const last = images.length - 1;
  // A hora da imagem escolhida; null é a mais recente (e continua a ser, quando chega outra).
  const [time, setTime] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [playing, setPlaying] = useState(false);
  // As imagens que já acabaram de carregar.
  const [settled, setSettled] = useState("");
  const [complete, setComplete] = useState(true);

  const index = time === null ? last : nearestFrame(images, time);
  const wanted = useMemo(() => (all ? images : images.slice(-1)), [all, images]);
  const loading = settled !== keyOf(wanted);

  const step = useEffectEvent(() => {
    if (loading) setSettled(keyOf(wanted));
    else if (index < last) setTime(images[index + 1]!.time);
    else {
      setPlaying(false);
      setTime(null);
    }
  });
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(step, loading ? MAX_WAIT_MS : STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, loading, index]);

  return {
    images,
    index,
    playing,
    loading,
    complete,
    play: () => {
      setAll(true);
      setTime(images[0]?.time ?? null);
      setPlaying(true);
    },
    stop: () => setPlaying(false),
    seek: (i: number) => {
      setAll(true);
      setPlaying(false);
      setTime(i >= last ? null : images[i]!.time);
    },
    view: {
      frames: wanted,
      shown: images[index]?.path,
      onSettled: (done, ok) => {
        setSettled(keyOf(done));
        setComplete(ok);
      },
    } satisfies RadarView,
  };
}

export type RadarPlayer = ReturnType<typeof useRadarPlayer>;
