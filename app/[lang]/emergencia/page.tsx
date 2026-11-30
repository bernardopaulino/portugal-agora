import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmergencyView } from "@/components/views/emergency";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/locales";
import { inheritedOgImage, pageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata(props: PageProps<"/[lang]/emergencia">): Promise<Metadata> {
  const { lang } = await props.params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({
    locale: lang,
    path: "/emergencia",
    title: t.meta.emergencyTitle,
    description: t.meta.emergencyDescription,
    image: inheritedOgImage(lang, t.site.ogAlt),
  });
}

export default async function EmergenciaPage(props: PageProps<"/[lang]/emergencia">) {
  const { lang } = await props.params;
  if (!isLocale(lang)) notFound();
  return <EmergencyView locale={lang} />;
}
