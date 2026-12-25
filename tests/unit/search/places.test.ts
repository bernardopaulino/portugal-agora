import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { concelhos } from "@/data/concelhos";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { MAX_RESULTS, searchPlaces, simplify, type Localities } from "@/lib/search/places";

const pt = getDictionary("pt");
const en = getDictionary("en");
const paths = (query: string, t = pt) => searchPlaces(query, t).map((p) => p.path);

// O ficheiro que o browser recebe (scripts/data/build-localities.mjs).
const localities: Localities = JSON.parse(readFileSync("public/geo/localidades.json", "utf8"));
const find = (query: string, t = pt) => searchPlaces(query, t, localities);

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

describe("searchPlaces com as freguesias e localidades", () => {
  it("levam à página do seu concelho, e dizem qual é", () => {
    expect(find("ericeira")).toEqual([
      { path: "lisboa/mafra", name: "Ericeira", detail: "Mafra, Lisboa" },
    ]);
    // Concelho e distrito com o mesmo nome: uma vez chega.
    expect(find("Foz do Douro")[0]).toEqual({
      path: "porto/porto",
      name: "Foz do Douro",
      detail: "Porto",
    });
    expect(find("ericeira", en)[0].detail).toBe("Mafra, Lisbon");
  });

  it("sem o ficheiro (ainda não chegou, ou falhou), só há concelhos e distritos", () => {
    expect(searchPlaces("ericeira", pt)).toEqual([]);
    expect(searchPlaces("mafra", pt)[0].path).toBe("lisboa/mafra");
  });

  it("os distritos e concelhos vêm antes", () => {
    expect(
      find("lagoa")
        .slice(0, 2)
        .map((p) => p.path),
    ).toEqual(["acores/lagoa", "faro/lagoa"]);
    expect(find("gaia")[0].path).toBe("porto/vila-nova-de-gaia");
    expect(find("braganca")[0]).toMatchObject({ path: "braganca", detail: "Distrito" });
  });

  it("cada destino aparece uma só vez", () => {
    // Monsaraz fica em Reguengos de Monsaraz, que já lá está.
    expect(find("monsaraz").map((p) => p.name)).toEqual(["Reguengos de Monsaraz"]);
    for (const query of ["santa", "vila nova", "sao pedro", "torre", "porto", "a"]) {
      const all = find(query).map((p) => p.path);
      expect(new Set(all).size, query).toBe(all.length);
    }
  });

  it("dos nomes repetidos vêm primeiro os sítios maiores, e mostram-se todos", () => {
    expect(find("benfica").map((p) => p.path)[0]).toBe("lisboa/lisboa");
    expect(find("rio tinto")[0].path).toBe("porto/gondomar");
    const towers = find("torre").filter((p) => p.name === "Torre");
    expect(towers.length).toBeGreaterThan(MAX_RESULTS);
    // Com o concelho ou o distrito fica só o que se quer.
    expect(find("torre tomar").map((p) => p.path)).toEqual(["santarem/tomar"]);
    expect(find("santa cruz torres vedras").map((p) => p.path)).toEqual(["lisboa/torres-vedras"]);
  });

  it("não liga às palavras pequenas nem às abreviaturas", () => {
    for (const query of ["costa da caparica", "costa de caparica", "costa caparica"])
      expect(find(query)[0]?.path, query).toBe("setubal/almada");
    expect(find("sta cruz torres vedras")[0].path).toBe("lisboa/torres-vedras");
    expect(find("n. sra. de fátima lisboa")[0].path).toBe("lisboa/lisboa");
    expect(find("S. Martinho do Porto")[0].path).toBe("leiria/alcobaca");
  });

  it("encontra as freguesias de hoje, as de antes de 2013 e os sítios conhecidos", () => {
    const expected: Record<string, string> = {
      "Agualva e Mira-Sintra": "lisboa/sintra",
      "Agualva-Cacém": "lisboa/sintra",
      Moscavide: "lisboa/loures",
      "Cova da Piedade": "setubal/almada",
      Fátima: "santarem/ourem",
      Quarteira: "faro/loule",
      "Praia da Rocha": "faro/portimao",
      "Vila Nova de Milfontes": "beja/odemira",
      Ermesinde: "porto/valongo",
      "Caldas das Taipas": "braga/guimaraes",
      Gerês: "braga/terras-de-bouro",
      "Costa Nova": "aveiro/ilhavo",
      Loriga: "guarda/seia",
      Furnas: "acores/povoacao",
      Caniço: "madeira/santa-cruz",
    };
    for (const [query, path] of Object.entries(expected)) {
      const [first] = find(query);
      expect(first?.path, query).toBe(path);
      expect(first.name, query).toBe(query);
    }
  });

  it("o ficheiro tem todos os concelhos e nomes limpos", () => {
    expect(Object.keys(localities).sort()).toEqual(concelhos.map((c) => c.dico).sort());
    for (const c of concelhos) {
      const lists = localities[c.dico];
      expect(lists).toHaveLength(3);
      const names = lists.flatMap((list) => (list ? list.split("|") : []));
      const keys = names.map(simplify);
      expect(new Set(keys).size, c.name).toBe(keys.length);
      expect(keys, c.name).not.toContain(simplify(c.name));
      for (const name of names)
        expect(name, c.name).toMatch(/^(?!Uni[aã]o d[ae]s? freg)[\p{Lu}][\p{L}\d ,.'’()/-]*$/u);
    }
  });
});
