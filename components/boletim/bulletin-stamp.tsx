"use client";

import { useI18n } from "@/lib/i18n/client";
import { capitalize, formatLongDate, formatTime, localDate } from "@/lib/time/format";

import { RelativeTime } from "@/components/status/relative-time";

/**
 * Carimbo do boletim: "Domingo, 4 de outubro · 16:07 · atualizado há 1 min".
 * Sem hora (o estado ainda não chegou do /api/state), "A atualizar os dados…".
 */
export function BulletinStamp({ iso }: { iso?: string }) {
  const { locale, t } = useI18n();
  if (!iso) {
    return (
      <p
        role="status"
        className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.8rem] tracking-[0.08em] text-stage-ink-2 uppercase"
      >
        <span aria-hidden className="size-2 rounded-full bg-stage-ink-2" />
        <span className="text-stage-ink">{t.stage.refreshing}</span>
      </p>
    );
  }
  // Texto corrido em pedaços que não se partem, com o separador no fim de cada
  // um: a linha parte entre pedaços, o ponto fica com a data e nenhuma linha
  // começa por "·". No telemóvel a data fica numa linha e a hora na seguinte.
  return (
    <p className="font-mono text-[0.8rem] leading-relaxed tracking-[0.08em] text-stage-ink-2 uppercase">
      <time dateTime={iso} className="text-stage-ink">
        <span className="max-sm:block min-[360px]:whitespace-nowrap">
          <span
            aria-hidden
            className="mr-2 inline-block size-2 rounded-full bg-accent align-middle shadow-[0_0_12px_var(--accent)]"
          />
          {capitalize(formatLongDate(localDate(iso), locale).replace("-feira", ""))}
          <span className="max-sm:hidden"> ·</span>
        </span>{" "}
        <span className="whitespace-nowrap">{formatTime(iso)} ·</span>
      </time>{" "}
      <span className="whitespace-nowrap">
        {t.stage.updated} <RelativeTime iso={iso} />
      </span>
    </p>
  );
}
