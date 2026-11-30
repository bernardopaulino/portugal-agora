"use client";

import useSWR from "swr";

import type { HistoryPoint } from "@/lib/history/points";

const HOUR = 3_600_000;

/** Os períodos que o histórico mostra, em milissegundos. */
export const HISTORY_RANGES = { day: 24 * HOUR, week: 7 * 24 * HOUR } as const;
export type HistoryRange = keyof typeof HISTORY_RANGES;

interface HistoryResponse {
  order: string[];
  points: HistoryPoint[];
}

async function fetchHistory(url: string): Promise<HistoryResponse> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Pontos do histórico (um a cada ~12 min, ver lib/history), renovados a cada 10 min. */
export function useHistory(): HistoryPoint[] | null {
  const { data } = useSWR("/api/history", fetchHistory, { refreshInterval: 10 * 60_000 });
  return data?.points ?? null;
}
