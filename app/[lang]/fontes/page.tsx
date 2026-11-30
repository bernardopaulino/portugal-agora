import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SourcesView } from "@/components/views/sources";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/locales";
import { inheritedOgImage, pageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata(props: PageProps<"/[lang]/fontes">): Promise<Metadata> {
  const { lang } = await props.params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({
    locale: lang,
    path: "/fontes",
    title: t.meta.sourcesTitle,
    description: t.meta.sourcesDescription,
    image: inheritedOgImage(lang, t.site.ogAlt),
  });
}

export default async function FontesPage(props: PageProps<"/[lang]/fontes">) {
  const { lang } = await props.params;
  if (!isLocale(lang)) notFound();
  return <SourcesView locale={lang} />;
}
