"use client";

import useSWR from "swr";

import type { Rivers } from "@/lib/sources/snirh";
import type { SourceResult } from "@/lib/sources/types";

const fetcher = async (url: string): Promise<SourceResult<Rivers>> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

const DOWN: SourceResult<Rivers> = { id: "snirh", status: "unavailable", data: null };

/** O caudal dos rios (/api/rivers), só onde é mostrado: null enquanto chega. */
export function useRivers(enabled: boolean): SourceResult<Rivers> | null {
  const { data, error } = useSWR(enabled ? "/api/rivers" : null, fetcher, {
    // Há medições novas uma vez por dia.
    refreshInterval: 60 * 60_000,
    revalidateOnFocus: false,
  });
  return data ?? (error ? DOWN : null);
}
