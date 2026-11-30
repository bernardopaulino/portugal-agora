import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AboutView } from "@/components/views/about";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/locales";
import { inheritedOgImage, pageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata(props: PageProps<"/[lang]/sobre">): Promise<Metadata> {
  const { lang } = await props.params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({
    locale: lang,
    path: "/sobre",
    title: t.meta.aboutTitle,
    description: t.meta.aboutDescription,
    image: inheritedOgImage(lang, t.site.ogAlt),
  });
}

export default async function SobrePage(props: PageProps<"/[lang]/sobre">) {
  const { lang } = await props.params;
  if (!isLocale(lang)) notFound();
  return <AboutView locale={lang} />;
}
