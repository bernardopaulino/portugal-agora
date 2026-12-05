/*
 * As páginas que existem, sem idioma. Lidas por isKnownPage (lib/routes.ts)
 * e pelas regras de endereços do next.config (lib/page-rules.ts).
 */

/** Páginas e rotas do país (sem idioma; "" é a página inicial). */
export const NATIONAL = new Set([
  "",
  "/avisos",
  "/incendios",
  "/sismos",
  "/risco",
  "/fontes",
  "/privacidade",
  "/sobre",
  "/emergencia",
  "/avisos/rss",
  "/incendios/rss",
  "/sismos/rss",
  "/opengraph-image",
]);

/** Páginas e rotas de cada distrito, depois de /<distrito>. */
export const IN_DISTRICT = new Set([
  "",
  "/avisos",
  "/incendios",
  "/sismos",
  "/risco",
  "/avisos/rss",
  "/incendios/rss",
  "/sismos/rss",
  "/opengraph-image",
]);
