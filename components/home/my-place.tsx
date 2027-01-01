"use client";

import { ArrowRight } from "lucide-react";
import Link from "@/components/layout/link";

import { getConcelho } from "@/data/concelhos";
import { getDistrict } from "@/data/districts";
import { warningAreasOf } from "@/data/warning-areas";
import { useStoredValue } from "@/lib/hooks/external";
import { useI18n } from "@/lib/i18n/client";
import type { CountryState } from "@/lib/state/aggregate";
import { areasShownLevel, districtShownLevel } from "@/lib/state/levels";

import { MY_CONCELHO_KEY, MY_DISTRICT_KEY } from "@/components/layout/near-me";
import { SeverityBadge } from "@/components/status/severity";

/**
 * "O seu concelho": depois de usar o "Perto de mim", um atalho na página
 * inicial para o concelho (ou o distrito) encontrado, com o nível de aviso da
 * sua área (nas ilhas, só o do seu grupo ou zona). Fica só no browser; nada vai para o servidor.
 */
export function MyPlace({ state }: { state: CountryState | null }) {
  const { t, path } = useI18n();
  const districtSlug = useStoredValue(MY_DISTRICT_KEY);
  const concelhoPath = useStoredValue(MY_CONCELHO_KEY);
  const district = districtSlug ? getDistrict(districtSlug) : undefined;
  if (!district) return null;
  const [d, c] = concelhoPath?.split("/") ?? [];
  const concelho = d === district.slug && c ? getConcelho(d, c) : undefined;
  const name = concelho ? t.concelhoName(concelho.dico, concelho.name) : t.districtName(district);
  const href = path(concelho ? `/${district.slug}/${concelho.slug}` : `/${district.slug}`);
  const level = concelho
    ? areasShownLevel(state, warningAreasOf(concelho))
    : districtShownLevel(state, district.slug);
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-4 text-base">
      <span className="text-ink-2">{concelho ? t.home.myConcelho : t.home.myDistrict}</span>
      <SeverityBadge level={level} />
      <Link href={href} className="inline-flex items-center gap-1.5 font-semibold">
        {name} <ArrowRight aria-hidden className="size-4" />
      </Link>
    </p>
  );
}
