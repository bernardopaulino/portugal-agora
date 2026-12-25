import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib/i18n/dictionaries";
import { cubicInOut, cubicOut, ENTRY_MS, view3dTiming } from "@/lib/map/camera";
import { clickableLayers, selectionFromFeature } from "@/lib/map/picking";
import {
  boundariesAttribution,
  firstNameLayer,
  mapLocale,
  radarAttribution,
  usesEnglishName,
} from "@/lib/map/style";
import { layerVisibility, mapLayersOf } from "@/lib/map/visibility";

const point = { type: "Point" as const, coordinates: [-9.1, 38.7] };
const polygon = { type: "Polygon" as const, coordinates: [] };

describe("tocar no mapa", () => {
  it("um incêndio ou sismo: o evento, com as coordenadas e a região", () => {
    expect(selectionFromFeature({ eventId: "f1", region: "madeira" }, point)).toEqual({
      type: "event",
      id: "f1",
      coordinates: [-9.1, 38.7],
      region: "madeira",
    });
    expect(selectionFromFeature({ eventId: "f1" }, point)).toMatchObject({ region: "continente" });
  });

  it("um concelho, um distrito (pelo slug ou pelo distrito do ponto), ou nada", () => {
    expect(selectionFromFeature({ dico: "1106", district: "lisboa" }, polygon)).toEqual({
      type: "concelho",
      dico: "1106",
      district: "lisboa",
    });
    expect(selectionFromFeature({ slug: "porto" }, polygon)).toEqual({
      type: "district",
      slug: "porto",
    });
    expect(selectionFromFeature({ district: "faro", label: "18°" }, point)).toEqual({
      type: "district",
      slug: "faro",
    });
    // Um evento sem ponto não é evento.
    expect(selectionFromFeature({ eventId: "x", slug: "beja" }, polygon)).toEqual({
      type: "district",
      slug: "beja",
    });
    expect(selectionFromFeature({}, polygon)).toBeNull();
  });

  it("as camadas tocáveis são camadas do mapa", () => {
    const known = new Set([...Object.values(mapLayersOf).flat(), "concelho-fill"]);
    for (const id of clickableLayers) expect(known.has(id)).toBe(true);
  });
});

describe("visibilidade das camadas", () => {
  const visible = (layer: Parameters<typeof layerVisibility>[0], view3d: boolean) =>
    layerVisibility(layer, view3d)
      .filter(([, v]) => v === "visible")
      .map(([id]) => id);

  it("só as da camada mostrada; a extrusão do risco só em 3D", () => {
    expect(visible("fires", false)).toEqual(["fires-halo", "fires-circle", "focus-mask"]);
    expect(visible("fires", true)).toEqual(["fires-halo", "fires-circle", "focus-mask"]);
    expect(visible("risk", false)).toEqual(["risk-fill", "risk-line", "focus-mask"]);
    expect(visible("risk", true)).toEqual(["risk-extrusion", "focus-mask"]);
  });

  it("todas as camadas recebem um valor", () => {
    const layers = layerVisibility("warnings", false).map(([id]) => id);
    expect(layers).toEqual([...Object.values(mapLayersOf).flat(), "focus-mask"]);
  });

  it("no radar, o resto do país não fica esbatido: vê-se a chuva a chegar ao distrito", () => {
    expect(visible("radar", false)).toEqual(["radar-fill", "radar-line"]);
    expect(visible("warnings", false)).toEqual(["warnings-fill", "warnings-line", "focus-mask"]);
  });
});

describe("câmara da vista 3D", () => {
  it("a primeira entrada é longa, as seguintes normais; sem movimento, tudo instantâneo", () => {
    expect(view3dTiming(true, 600)).toEqual({ camera: ENTRY_MS, grow: 1300, growDelay: 400 });
    expect(view3dTiming(false, 600)).toEqual({ camera: 600, grow: 600, growDelay: 0 });
    expect(view3dTiming(true, 0)).toMatchObject({ camera: 0, grow: 0 });
  });

  it("as curvas vão de 0 a 1", () => {
    for (const curve of [cubicInOut, cubicOut]) {
      expect(curve(0)).toBe(0);
      expect(curve(1)).toBe(1);
    }
    expect(cubicInOut(0.5)).toBe(0.5);
  });
});

describe("estilo base", () => {
  const t = getDictionary("en");

  it("controlos e créditos no idioma da página", () => {
    expect(mapLocale(t)["NavigationControl.ZoomIn"]).toBe(t.map.zoomIn);
    expect(boundariesAttribution(t)).toContain("CAOP 2025");
    // Condição do RainViewer: uma ligação para eles junto do mapa.
    expect(radarAttribution(t)).toContain('href="https://www.rainviewer.com"');
  });

  it("as nossas áreas ficam por cima das estradas e por baixo dos nomes das terras", () => {
    const base = (id: string, type: string) => ({ id, type, source: "openmaptiles" });
    // O estilo escuro do OpenFreeMap tem os nomes das águas antes das estradas.
    const dark = [
      { id: "background", type: "background" },
      base("water_name", "symbol"),
      base("highway", "line"),
      base("highway_name", "symbol"),
      base("boundary_country", "line"),
      base("place_town", "symbol"),
      base("place_city", "symbol"),
    ];
    expect(firstNameLayer(dark)).toBe("place_town");
    // Com as camadas do site já no mapa, a resposta é a mesma.
    const ours = { id: "selected-district", type: "line", source: "districts" };
    expect(firstNameLayer([...dark, ours])).toBe("place_town");
    expect(firstNameLayer([base("highway", "line")])).toBeUndefined();
  });

  it("deteta os nomes em inglês do OpenFreeMap", () => {
    expect(usesEnglishName(["coalesce", ["get", "name_en"], ["get", "name"]])).toBe(true);
    expect(usesEnglishName(["get", "name"])).toBe(false);
    expect(usesEnglishName(undefined)).toBe(false);
  });
});
