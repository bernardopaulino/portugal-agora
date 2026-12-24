"use client";

import { useI18n } from "@/lib/i18n/client";
import type { WarningEvent } from "@/lib/sources/types";
import { warningTiming } from "@/lib/state/timing";

/** Por baixo do título do boletim: se o aviso já está em vigor ou é só para mais tarde. */
export function WarningTiming({
  warnings,
  reference,
}: {
  warnings: WarningEvent[];
  reference: Date;
}) {
  const { t } = useI18n();
  const text = warningTiming(warnings, reference, t);
  return text ? <p className="-mt-1 text-lg text-balance text-ink-2">{text}</p> : null;
}
