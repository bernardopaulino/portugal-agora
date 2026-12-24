"use client";

import { useEffect } from "react";

import { reportClientError } from "@/lib/errors/client-error";

/*
 * O último recurso: só aparece se falhar o próprio layout. Substitui a página
 * inteira e não tem os estilos, o tema nem o idioma do site, por isso traz os
 * seus e fala nas duas línguas. O 112 vem primeiro.
 */

const css = `
  :root { color-scheme: light dark; }
  body { margin: 0; font: 1.125rem/1.55 system-ui, sans-serif; background: Canvas; color: CanvasText; }
  main { max-width: 40rem; margin: 0 auto; padding: 3rem 1.25rem; }
  h1 { font-size: 1.9rem; line-height: 1.15; margin: 0 0 1rem; }
  a { color: LinkText; }
  button { font: inherit; font-weight: 600; min-height: 3rem; padding: 0 1.5rem; border-radius: 999px;
    border: 2px solid currentColor; background: transparent; color: inherit; cursor: pointer; }
`;

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportClientError(error), [error]);
  return (
    <html lang="pt-PT">
      <body>
        <title>Portugal Agora</title>
        <style>{css}</style>
        <main role="alert">
          <h1>O site teve um problema.</h1>
          <p>
            Em caso de emergência, ligue <a href="tel:112">112</a>. Os avisos oficiais estão em{" "}
            <a href="https://www.ipma.pt">ipma.pt</a> e os incêndios em{" "}
            <a href="https://fogos.pt">fogos.pt</a>.
          </p>
          <p lang="en-GB">
            The site ran into a problem. In an emergency, call <a href="tel:112">112</a>. Official
            warnings are at <a href="https://www.ipma.pt/en/">ipma.pt</a>.
          </p>
          <button type="button" onClick={() => retry()}>
            Tentar de novo <span lang="en-GB">(Try again)</span>
          </button>
        </main>
      </body>
    </html>
  );
}
