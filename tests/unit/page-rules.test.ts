import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";

import { concelhos } from "@/data/concelhos";
import { districts } from "@/data/districts";
import { IN_DISTRICT, NATIONAL } from "@/lib/known-pages";
import { pageRedirects, pageRewrites } from "@/lib/page-rules";
import { isKnownPage } from "@/lib/routes";

/*
 * Simula o encaminhamento do Next (e da Vercel) com as regras do
 * next.config: os redirects primeiro, depois os rewrites dos beforeFiles,
 * aplicados em cadeia. O resultado tem de bater com isKnownPage.
 */
const FILES = [
  "sw.js",
  "geo/distritos.json",
  "icons/icon-192.png",
  "maplibre/maplibre-gl-worker.mjs",
];
const redirects = pageRedirects().map((r) => ({ ...r, match: getPathMatch(r.source) }));
const rewrites = pageRewrites(FILES).map((r) => ({ ...r, match: getPathMatch(r.source) }));

function fill(destination: string, params: Record<string, string | string[]>) {
  return destination.replace(/:(\w+)/g, (_, key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value.join("/") : (value ?? "");
  });
}

function route(path: string): { redirect?: string; path: string } {
  for (const r of redirects) {
    const params = r.match(path);
    if (params) return { redirect: fill(r.destination, params) || "/", path };
  }
  let current = path;
  for (const r of rewrites) {
    const params = r.match(current);
    if (params) current = fill(r.destination, params);
  }
  return { path: current };
}

const knownPaths = [
  ...NATIONAL,
  ...districts.flatMap((d) => [...IN_DISTRICT].map((t) => `/${d.slug}${t}`)),
  ...concelhos.map((c) => `/${c.district}/${c.slug}`),
].map((p) => p || "/");

const invented = [
  "/xyz",
  "/wp-login.php",
  "/.env",
  "/404",
  "/lisboa/xyz",
  "/porto/sintra",
  "/sobre/x",
  "/avisos/xyz",
  "/avisos/rss/x",
  "/lisboa/risco/x",
  "/lisboa/sintra/x",
  "/lisboa/avisos/xyz",
  "/lisboa/avisos/rss/x",
  "/lisboa/opengraph-image/x",
  "/xyz/avisos",
  "/xyz/avisos/rss",
  "/geo/xyz.json",
  "/icons/x.png",
  "/a/b/c/d",
  "/lisboax",
  "/avisosx",
  "/en",
  "/en/en",
  "/en/pt/lisboa",
];

describe("regras de endereços (next.config)", () => {
  it("as páginas portuguesas vão para /pt sem mudar o endereço", () => {
    for (const page of knownPaths) {
      expect(isKnownPage(page), page).toBe(true);
      expect(route(page), page).toEqual({ path: page === "/" ? "/pt" : `/pt${page}` });
    }
  });

  it("as páginas inglesas ficam como estão", () => {
    for (const page of knownPaths) {
      const en = page === "/" ? "/en" : `/en${page}`;
      expect(route(en), en).toEqual({ path: en });
    }
  });

  it("os endereços inventados vão para a 404 em cache do idioma", () => {
    for (const path of invented) {
      if (path === "/en") continue;
      const expected = path.startsWith("/en/") ? "/en/404" : "/pt/404";
      expect(isKnownPage(path.replace(/^\/en(?=\/)/, "")), path).toBe(false);
      expect(route(path), path).toEqual({ path: expected });
    }
  });

  it("/pt/... redireciona para o endereço sem prefixo, menos as imagens de partilha", () => {
    expect(route("/pt").redirect).toBe("/");
    expect(route("/pt/lisboa/avisos").redirect).toBe("/lisboa/avisos");
    expect(route("/pt/xyz").redirect).toBe("/xyz");
    expect(route("/pt/opengraph-image")).toEqual({ path: "/pt/opengraph-image" });
    expect(route("/pt/lisboa/opengraph-image")).toEqual({ path: "/pt/lisboa/opengraph-image" });
    expect(route("/pt/xyz/opengraph-image")).toEqual({ path: "/pt/404" });
  });

  it("a API, o Next e os ficheiros passam sem mexer", () => {
    for (const path of [
      "/api/state",
      "/_next/static/chunks/a.js",
      "/sw.js",
      "/sitemap.xml",
      "/robots.txt",
      "/geo/distritos.json",
      "/icons/icon-192.png",
      "/maplibre/maplibre-gl-worker.mjs",
    ]) {
      expect(route(path), path).toEqual({ path });
    }
  });
});
