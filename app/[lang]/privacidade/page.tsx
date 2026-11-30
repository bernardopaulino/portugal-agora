import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PrivacyView } from "@/components/views/privacy";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/locales";
import { inheritedOgImage, pageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata(props: PageProps<"/[lang]/privacidade">): Promise<Metadata> {
  const { lang } = await props.params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({
    locale: lang,
    path: "/privacidade",
    title: t.meta.privacyTitle,
    description: t.meta.privacyDescription,
    image: inheritedOgImage(lang, t.site.ogAlt),
  });
}

export default async function PrivacidadePage(props: PageProps<"/[lang]/privacidade">) {
  const { lang } = await props.params;
  if (!isLocale(lang)) notFound();
  return <PrivacyView locale={lang} />;
}
