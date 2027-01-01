"use client";

import Link from "@/components/layout/link";
import { useEffect } from "react";

import { reportClientError } from "@/lib/errors/client-error";
import { useI18n } from "@/lib/i18n/client";

/**
 * Quando uma página falha a desenhar-se. O cabeçalho, o 112 e o rodapé
 * (do layout) continuam no sítio; aqui explica-se e oferece-se saída.
 */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t, path } = useI18n();
  useEffect(() => reportClientError(error), [error]);
  return (
    <div role="alert" className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pt-16 sm:px-6">
      <h1 className="text-display font-extrabold">{t.error.title}</h1>
      <p className="text-xl text-ink-2">{t.error.body}</p>
      <button
        type="button"
        onClick={() => retry()}
        className="inline-flex min-h-12 items-center self-start rounded-full bg-ink px-6 font-display text-lg font-semibold text-bg"
      >
        {t.error.retry}
      </button>
      <p className="flex flex-wrap gap-x-6 gap-y-2 text-xl font-bold">
        <Link href={path("/")}>{t.notFound.link}</Link>
        <Link href={path("/emergencia")}>{t.error.emergency}</Link>
      </p>
      <p className="text-base text-ink-2">
        {t.error.sources} <a href="https://www.ipma.pt">ipma.pt</a>,{" "}
        <a href="https://fogos.pt">fogos.pt</a>,{" "}
        <a href="https://www.prociv.gov.pt">prociv.gov.pt</a>.
      </p>
    </div>
  );
}
