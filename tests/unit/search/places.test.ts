import { describe, expect, it } from "vitest";

import { concelhos } from "@/data/concelhos";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { MAX_RESULTS, searchPlaces } from "@/lib/search/places";

const pt = getDictionary("pt");
const en = getDictionary("en");
const paths = (query: string, t = pt) => searchPlaces(query, t).map((p) => p.path);

describe("searchPlaces", () => {
  it("encontra sem acentos nem maiúsculas", () => {
    expect(searchPlaces("evora", pt)[0]).toEqual({
      path: "evora",
      name: "Évora",
      detail: "Distrito",
    });
    expect(paths("ÓBIDOS")).toEqual(["leiria/obidos"]);
  });

  it("um concelho diz de que distrito é", () => {
    expect(searchPlaces("Sintra", pt)).toEqual([
      { path: "lisboa/sintra", name: "Sintra", detail: "Concelho, Lisboa" },
    ]);
  });

  it("com o mesmo nome, o distrito vem antes do concelho", () => {
    expect(paths("lisboa").slice(0, 2)).toEqual(["lisboa", "lisboa/lisboa"]);
  });

  it("procura pelo início de qualquer palavra do nome", () => {
    expect(paths("gaia")).toContain("porto/vila-nova-de-gaia");
    expect(paths("nova foz")).toContain("guarda/vila-nova-de-foz-coa");
    // Quem começa pelo texto vem antes de quem só tem uma palavra assim.
    const monte = searchPlaces("monte", pt).map((p) => p.name);
    expect(monte.at(-1)).toBe("Sobral de Monte Agraço");
    expect(monte).toContain("Montemor-o-Novo");
  });

  it("nomes repetidos aparecem todos, e o distrito desempata", () => {
    expect(paths("lagoa")).toEqual(expect.arrayContaining(["acores/lagoa", "faro/lagoa"]));
    expect(paths("lagoa acores")).toEqual(["acores/lagoa"]);
    expect(paths("lagoa faro")).toEqual(["faro/lagoa"]);
  });

  it("o distrito sozinho não traz todos os seus concelhos", () => {
    expect(paths("braganca")).toEqual(["braganca", "braganca/braganca"]);
  });

  it("em inglês, aceita o nome nas duas línguas", () => {
    expect(searchPlaces("Lisbon", en)[0]).toMatchObject({ path: "lisboa", name: "Lisbon" });
    expect(paths("Lisboa", en)[0]).toBe("lisboa");
    expect(paths("azores", en)[0]).toBe("acores");
  });

  it("sem texto, ou sem correspondência, nada; e nunca mais do que o limite", () => {
    expect(paths("  ")).toEqual([]);
    expect(paths("xyz")).toEqual([]);
    expect(paths("v")).toHaveLength(MAX_RESULTS);
  });

  it("todos os concelhos se encontram pelo nome completo", () => {
    for (const c of concelhos) expect(paths(c.name), c.name).toContain(`${c.district}/${c.slug}`);
  });
});
