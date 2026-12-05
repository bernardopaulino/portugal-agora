import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

// O next.config.ts não resolve o alias "@/" nos módulos que importa: caminhos relativos.
/* eslint-disable no-restricted-imports */
import { concelhos } from "../data/concelhos";
import { districts } from "../data/districts";
/* eslint-enable no-restricted-imports */
import { IN_DISTRICT, NATIONAL } from "./known-pages";

/*
 * Endereços das páginas, resolvidos na camada de encaminhamento da Vercel
 * (redirects e rewrites do next.config), sem nenhuma função a correr.
 *
 * Era o trabalho do proxy.ts, que corria em cada pedido de página e gastava
 * ~2/3 do "Fluid Active CPU" do plano Hobby. As regras fazem o mesmo:
 * - o português vive na raiz (/lisboa) e é reescrito para /pt/lisboa;
 * - /pt/... redireciona (308) para o endereço sem prefixo, menos as imagens
 *   de partilha (opengraph-image), que vivem em /pt/...;
 * - um endereço que não é uma página (isKnownPage em lib/routes.ts) vai
 *   para a página 404 em cache do idioma (/pt/404 ou /en/404), em vez de ser
 *   gerado e guardado como ISR (uma "ISR write" por endereço inventado).
 *
 * Só para o next.config (lê public/ com node:fs): o browser usa lib/routes.ts.
 */

interface Redirect {
  source: string;
  destination: string;
  permanent: boolean;
}
interface Rewrite {
  source: string;
  destination: string;
}

const SLUG = /^[a-z0-9-]+$/;
const alt = (slugs: Iterable<string>) => {
  const list = [...new Set(slugs)].sort();
  for (const s of list) if (!SLUG.test(s)) throw new Error(`page-rules: segmento inválido "${s}"`);
  return list.join("|");
};
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Qualquer segmento menos estes (o segmento acaba numa "/" ou no fim). */
const except = (slugs: Iterable<string>) => `((?!(?:${alt(slugs)})(?:/|$))[^/]+)`;

/**
 * Divide um conjunto de caminhos ("", "/avisos", "/avisos/rss"…) em
 * primeiros segmentos e, para os que têm, os segundos segmentos.
 */
function tree(paths: Set<string>) {
  const firsts = new Set<string>();
  const kids = new Map<string, Set<string>>();
  for (const path of paths) {
    if (!path) continue;
    const [first, second, ...more] = path.slice(1).split("/");
    if (more.length) throw new Error(`page-rules: caminho fundo demais "${path}"`);
    firsts.add(first);
    if (second) kids.set(first, (kids.get(first) ?? new Set()).add(second));
  }
  // Cada caminho com filhos tem de ser também uma página.
  for (const first of kids.keys())
    if (!paths.has(`/${first}`)) throw new Error(`page-rules: falta a página "/${first}"`);
  const childSets = new Set([...kids.values()].map((s) => alt(s)));
  if (childSets.size > 1) throw new Error("page-rules: os filhos têm de ser iguais em todos");
  const children = [...kids.values()][0] ?? new Set<string>();
  const leaves = [...firsts].filter((f) => !kids.has(f));
  return { firsts, withKids: [...kids.keys()], children, leaves };
}

/** Ficheiros de public/, servidos tal como estão (sem passar pelas páginas). */
function publicFiles(): string[] {
  const root = join(process.cwd(), "public");
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"));
  return files;
}

/** Metadados na raiz de app/ (sitemap.ts, robots.ts, manifest.ts, ícones). */
const ROOT_METADATA = [
  "sitemap.xml",
  "robots.txt",
  "manifest.webmanifest",
  "icon.svg",
  "apple-icon.png",
  "favicon.ico",
];

export function pageRedirects(): Redirect[] {
  return [
    { source: "/pt", destination: "/", permanent: true },
    // As imagens de partilha ficam em /pt/...: um redirecionamento fazia alguns
    // serviços (WhatsApp, Facebook) mostrarem a pré-visualização sem imagem.
    {
      source: "/pt/:path((?!(?:.*/)?opengraph-image$).+)",
      destination: "/:path",
      permanent: true,
    },
  ];
}

export function pageRewrites(files: string[] = publicFiles()): Rewrite[] {
  const L = "/:lang(pt|en)";
  const NOT_FOUND = "/:lang/404";
  const national = tree(NATIONAL);
  const inDistrict = tree(IN_DISTRICT);
  const districtSlugs = alt(districts.map((d) => d.slug));

  for (const d of districts)
    if (national.firsts.has(d.slug)) throw new Error(`page-rules: "${d.slug}" é página nacional`);
  for (const c of concelhos)
    if (inDistrict.firsts.has(c.slug)) throw new Error(`page-rules: concelho "${c.slug}" é tema`);

  const passThrough = [...ROOT_METADATA, ...files].map(escape).join("|");

  return [
    // 1. Português sem prefixo → /pt (menos a API, o Next e os ficheiros).
    { source: "/", destination: "/pt" },
    {
      source: `/:path((?!(?:api|_next|_vercel|en|pt)(?:/|$)|(?:${passThrough})$).+)`,
      destination: "/pt/:path",
    },
    // 2. A partir daqui tudo começa por /pt ou /en. O que não for uma página
    //    vai para a 404 do idioma. As regras dos beforeFiles encadeiam-se, e
    //    /:lang/404 não volta a mudar (404 não é distrito nem página).
    //    Primeiro segmento que não é página nacional nem distrito:
    {
      source: `${L}/:a${except([...national.firsts, ...districts.map((d) => d.slug)])}/:rest*`,
      destination: NOT_FOUND,
    },
    // Páginas nacionais sem nada por baixo (/sobre/xyz):
    { source: `${L}/:a(${alt(national.leaves)})/:rest+`, destination: NOT_FOUND },
    // Páginas nacionais com filhos (/avisos/rss): outro filho, ou mais fundo.
    ...(national.withKids.length
      ? [
          {
            source: `${L}/:a(${alt(national.withKids)})/:b${except(national.children)}/:rest*`,
            destination: NOT_FOUND,
          },
          {
            source: `${L}/:a(${alt(national.withKids)})/:b(${alt(national.children)})/:rest+`,
            destination: NOT_FOUND,
          },
        ]
      : []),
    // Distritos: o segundo segmento tem de ser um tema ou um concelho do distrito.
    ...districts.map((d) => ({
      source: `${L}/:a(${d.slug})/:b${except([
        ...inDistrict.firsts,
        ...concelhos.filter((c) => c.district === d.slug).map((c) => c.slug),
      ])}/:rest*`,
      destination: NOT_FOUND,
    })),
    // Temas sem filhos e concelhos: nada por baixo.
    {
      source: `${L}/:a(${districtSlugs})/:b${except(inDistrict.withKids)}/:rest+`,
      destination: NOT_FOUND,
    },
    // Temas com filhos (/lisboa/avisos/rss): outro filho, ou mais fundo.
    ...(inDistrict.withKids.length
      ? [
          {
            source: `${L}/:a(${districtSlugs})/:b(${alt(inDistrict.withKids)})/:c${except(inDistrict.children)}/:rest*`,
            destination: NOT_FOUND,
          },
          {
            source: `${L}/:a(${districtSlugs})/:b(${alt(inDistrict.withKids)})/:c(${alt(inDistrict.children)})/:rest+`,
            destination: NOT_FOUND,
          },
        ]
      : []),
  ];
}
