"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * O <Link> do Next, mas a página de destino só é pedida de antemão (prefetch)
 * quando alguém mostra intenção de a abrir: rato por cima, toque ou foco.
 *
 * Por omissão o Next pede todas as ligações que aparecem no ecrã, e cada uma
 * são vários pedidos à CDN e leituras ISR (limites do plano Hobby da Vercel).
 * Os robots que abrem as páginas num browser a sério também os faziam: eram a
 * maior parte do consumo do site. Ver docs/OPERACAO.md.
 */
export default function Link({
  onMouseEnter,
  onTouchStart,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof NextLink>, "prefetch">) {
  const [wanted, setWanted] = useState(false);
  return (
    <NextLink
      {...props}
      prefetch={wanted ? null : false}
      onMouseEnter={(event) => {
        setWanted(true);
        onMouseEnter?.(event);
      }}
      onTouchStart={(event) => {
        setWanted(true);
        onTouchStart?.(event);
      }}
      onFocus={(event) => {
        setWanted(true);
        onFocus?.(event);
      }}
    />
  );
}
