"use client";

import { ArrowLeft } from "lucide-react";
import Link from "@/components/layout/link";
import type { ReactNode } from "react";

import { BulletinStamp } from "./bulletin-stamp";

/**
 * Cabeçalho das páginas de cada tema: uma faixa do palco, mais baixa do
 * que o boletim, com o título, uma frase sobre o que a página mostra e
 * a hora dos dados. Nas páginas de um distrito, `back` leva ao resumo
 * do distrito.
 */
export function PageHead({
  title,
  intro,
  generatedAt,
  back,
  children,
}: {
  title: string;
  intro: string;
  /** Hora dos dados; sem ela (ainda a carregar), não há carimbo. */
  generatedAt?: string;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="pagina-titulo" className="on-stage relative text-stage-ink">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 pt-10 pb-4 sm:px-6 lg:pt-14">
        {back ? (
          <Link
            href={back.href}
            className="inline-flex min-h-11 items-center gap-2 self-start text-base font-bold no-underline hover:underline"
          >
            <ArrowLeft aria-hidden className="size-4" /> {back.label}
          </Link>
        ) : null}
        <h1
          id="pagina-titulo"
          className="title-in max-w-[18ch] font-display text-display font-semibold text-balance"
        >
          {title}
        </h1>
        <p className="max-w-[60ch] text-lg text-stage-ink-2">{intro}</p>
        {generatedAt ? <BulletinStamp iso={generatedAt} /> : null}
        {children}
      </div>
    </section>
  );
}
