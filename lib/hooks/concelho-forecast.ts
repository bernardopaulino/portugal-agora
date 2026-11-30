"use client";

import useSWR from "swr";

import type { Concelho } from "@/data/concelhos";
import type { District } from "@/data/districts";
import type { ForecastDay, LocalForecast } from "@/lib/sources/ipma-forecast";
import type { SourceResult } from "@/lib/sources/types";

type OwnForecast = SourceResult<LocalForecast> & { place?: string };

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const options = { revalidateOnFocus: false, refreshInterval: 60 * 60_000 };

/**
 * A previsão de um concelho: a do próprio concelho (de hora a hora e por
 * dias) e, só se essa falhar, a da capital de distrito. `own` é null sem a
 * previsão do concelho; `place` é o local da previsão do IPMA (pode não ser
 * o nome do concelho); `days` é null enquanto nenhuma chegou.
 */
export function useConcelhoForecast(
  concelho: Concelho,
  district: District,
): { own: LocalForecast | null; place?: string; days: ForecastDay[] | null } {
  const { data: own, error } = useSWR(
    `/api/forecast/concelho/${concelho.dico}`,
    fetchJson<OwnForecast>,
    options,
  );
  const ownFailed = error !== undefined || (own !== undefined && !own.data);
  const { data: capital } = useSWR(
    ownFailed ? `/api/forecast/${district.globalIdLocal}` : null,
    fetchJson<SourceResult<ForecastDay[]>>,
    options,
  );
  const ownData = own?.data ?? null;
  const days = ownData?.days ?? (ownFailed ? capital?.data : null) ?? null;
  return { own: ownData, place: own?.place, days };
}
