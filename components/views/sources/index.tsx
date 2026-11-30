import type { Locale } from "@/lib/i18n/locales";

import { SourcesEn } from "./en";
import { SourcesPt } from "./pt";

/**
 * Fontes e como lemos os dados: de onde vem cada tema, de quanto em quanto
 * tempo é consultado e como classificamos os níveis. Texto fixo, um
 * ficheiro por idioma (pt.tsx e en.tsx), porque é comprido.
 */
export function SourcesView({ locale }: { locale: Locale }) {
  return locale === "en" ? <SourcesEn /> : <SourcesPt />;
}
