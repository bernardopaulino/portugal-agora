import { describe, expect, it } from "vitest";

import { hillshadeLayer, overlayLayers } from "@/lib/map/overlay-layers";
import { levelColor, riskColor, type MapPalette } from "@/lib/map/paint";

const palette: MapPalette = {
  levels: {
    none: "#none",
    yellow: "#yellow",
    orange: "#orange",
    red: "#red",
    unknown: "#unknown",
    info: "#info",
  },
  risk: { 1: "#r1", 2: "#r2", 3: "#r3", 4: "#r4", 5: "#r5" },
  casing: "#casing",
  ink: "#ink",
  districtLine: "#district",
  mask: "#mask",
  selection: "#selection",
  observed: "#observed",
  sea: "#sea",
  rain: { 1: "#c1", 2: "#c2", 3: "#c3", 4: "#c4" },
  fireNone: "#fire-none",
  hillshade: { exaggeration: 0.3, shadow: "#shadow", highlight: "#highlight", accent: "#accent" },
};

const byId = (focus?: string, font?: string[]) =>
  Object.fromEntries(overlayLayers(palette, { focus, font }).map((o) => [o.layer.id, o]));

describe("expressões de cor", () => {
  it("nível: amarelo, laranja, vermelho, desconhecido e, por omissão, sem aviso", () => {
    expect(levelColor(palette.levels)).toEqual([
      "match",
      ["get", "level"],
      "yellow",
      "#yellow",
      "orange",
      "#orange",
      "red",
      "#red",
      "unknown",
      "#unknown",
      "#none",
    ]);
  });

  it("risco: as cinco classes; sem classe, transparente", () => {
    const expr = riskColor(palette.risk) as unknown as unknown[];
    expect(expr.slice(0, 4)).toEqual(["match", ["get", "risk"], 1, "#r1"]);
    expect(expr.at(-1)).toBe("rgba(0,0,0,0)");
  });
});

describe("camadas do mapa", () => {
  it("pela ordem de desenho, e as áreas por baixo dos nomes do mapa base", () => {
    const layers = overlayLayers(palette, {});
    expect(layers.map((o) => o.layer.id)).toEqual([
      "risk-fill",
      "risk-line",
      "risk-extrusion",
      "warnings-fill",
      "warnings-line",
      "radar-fill",
      "radar-line",
      "selected-concelho",
      "selected-district",
      "air-circle",
      "observed-circle",
      "observed-label",
      "sea-circle",
      "sea-label",
      "quakes-circle",
      "fires-halo",
      "fires-circle",
      "selected-point",
    ]);
    expect(layers.filter((o) => o.belowLabels).map((o) => o.layer.id)).toEqual([
      "risk-fill",
      "risk-line",
      "risk-extrusion",
      "warnings-fill",
      "warnings-line",
      "radar-fill",
      "radar-line",
    ]);
  });

  it("numa página de distrito: véu sobre o resto do país e os concelhos dele", () => {
    const layers = overlayLayers(palette, { focus: "porto" }).map((o) => o.layer.id);
    expect(layers.slice(7, 11)).toEqual([
      "focus-mask",
      "concelho-fill",
      "concelho-lines",
      "focus-line",
    ]);
    const all = byId("porto");
    expect(all["focus-mask"]!.belowLabels).toBe(true);
    expect(all["focus-mask"]!.layer).toMatchObject({ filter: ["!=", ["get", "slug"], "porto"] });
    expect(all["warnings-fill"]!.layer).toMatchObject({ filter: ["==", ["get", "slug"], "porto"] });
    expect(byId()["warnings-fill"]!.layer).not.toHaveProperty("filter");
  });

  it("as cores vêm da paleta", () => {
    const all = byId();
    expect(all["fires-circle"]!.layer).toMatchObject({
      paint: {
        "circle-color": [
          "match",
          ["get", "level"],
          "none",
          "#fire-none",
          levelColor(palette.levels),
        ],
        "circle-stroke-color": "#casing",
      },
    });
    expect(all["quakes-circle"]!.layer).toMatchObject({
      paint: { "circle-stroke-color": "#ink" },
    });
    expect(all["selected-point"]!.layer).toMatchObject({
      paint: { "circle-stroke-color": "#selection" },
    });
    expect(all["risk-extrusion"]!.layer).toMatchObject({ layout: { visibility: "none" } });
  });

  it("as etiquetas usam a letra do estilo, ou a Noto Sans sem ela", () => {
    expect(byId(undefined, ["Open Sans"])["sea-label"]!.layer).toMatchObject({
      layout: { "text-font": ["Open Sans"] },
    });
    expect(byId()["observed-label"]!.layer).toMatchObject({
      layout: { "text-font": ["Noto Sans Regular"] },
    });
  });

  it("o sombreado do relevo com as cores do tema", () => {
    expect(hillshadeLayer(palette)).toEqual({
      id: "relief-hillshade",
      type: "hillshade",
      source: "relief-shade",
      paint: {
        "hillshade-exaggeration": 0.3,
        "hillshade-shadow-color": "#shadow",
        "hillshade-highlight-color": "#highlight",
        "hillshade-accent-color": "#accent",
      },
    });
  });
});
