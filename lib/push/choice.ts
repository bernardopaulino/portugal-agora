import { getDistrict } from "@/data/districts";
import type { Severity } from "@/lib/sources/types";

/*
 * O que cada pessoa escolheu receber. Guarda-se por distrito; nas ilhas, onde
 * o IPMA avisa por grupo de ilhas ou por zona, também as áreas. Um distrito
 * sem áreas escolhidas vale por todas: é o caso do continente e das
 * subscrições feitas antes de haver zonas.
 */

export type Threshold = Exclude<Severity, "none">;

export interface PushChoice {
  districts: string[];
  /** Áreas de aviso do IPMA (só das regiões com mais do que uma, e só se não forem todas). */
  areas?: string[];
  min: Threshold;
  /** Também incêndios importantes e sismos sentidos. */
  fires?: boolean;
  quakes?: boolean;
}

/** As áreas de um distrito para as quais esta pessoa quer avisos (nenhuma, se não o escolheu). */
export function chosenAreas(
  choice: Pick<PushChoice, "districts" | "areas"> | null,
  slug: string,
): string[] {
  if (!choice?.districts.includes(slug)) return [];
  const all = getDistrict(slug)?.ipmaAreas ?? [];
  const picked = all.filter((a) => choice.areas?.includes(a));
  return picked.length > 0 ? picked : all;
}

/** A mesma escolha, com estas áreas (e só estas) neste distrito; sem nenhuma, o distrito sai. */
export function withAreas<T extends PushChoice>(
  choice: T,
  slug: string,
  areas: readonly string[],
): T {
  const all = getDistrict(slug)?.ipmaAreas ?? [];
  const picked = all.filter((a) => areas.includes(a));
  const others = (choice.areas ?? []).filter((a) => !all.includes(a));
  const listed = picked.length < all.length ? [...others, ...picked] : others;
  const next = {
    ...choice,
    districts: [
      ...choice.districts.filter((s) => s !== slug),
      ...(picked.length > 0 ? [slug] : []),
    ],
  };
  if (listed.length > 0) next.areas = listed;
  else delete next.areas;
  return next;
}
