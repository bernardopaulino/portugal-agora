import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import {
  dropOldFrames,
  normalizeFrames,
  rainIn,
  rainviewerSchema,
  type Radar,
} from "@/lib/sources/rainviewer";
import maps from "@/tests/fixtures/rainviewer-maps.json";

const parsed = rainviewerSchema.parse(maps);
const frames = normalizeFrames(parsed);

describe("radar de chuva (RainViewer)", () => {
  it("as imagens das últimas 2 horas, de 10 em 10 min, da mais antiga para a mais recente", () => {
    expect(frames).toHaveLength(13);
    expect(frames[0]!.time).toBe("2026-12-24T22:20:00.000Z");
    expect(frames.at(-1)).toEqual({
      time: "2026-12-25T00:20:00.000Z",
      path: "/v2/radar/4951a3be2fa4",
    });
  });

  it("outro servidor de imagens, um caminho estranho ou uma lista vazia são falhas da fonte", () => {
    expect(rainviewerSchema.safeParse({ ...maps, host: "https://outro.pt" }).success).toBe(false);
    const past = (value: unknown) =>
      rainviewerSchema.safeParse({ ...maps, radar: { past: value } });
    expect(past([{ time: 1, path: "/v2/radar/../x" }]).success).toBe(false);
    expect(past([]).success).toBe(false);
  });

  it("as imagens com mais de 3 horas saem, e com elas o resumo", () => {
    const radar: Radar = { frames, rain: { braga: { level: 2, share: 0.5 } } };
    expect(dropOldFrames(radar, new Date("2026-12-25T00:30:00Z"))).toEqual(radar);
    const later = dropOldFrames(radar, new Date("2026-12-25T02:30:00Z"));
    expect(later.frames[0]!.time).toBe("2026-12-24T23:40:00.000Z");
    expect(later.rain).toEqual(radar.rain);
    expect(dropOldFrames(radar, new Date("2026-12-25T04:00:00Z"))).toEqual({
      frames: [],
      rain: null,
    });
  });

  /** Responde com os mosaicos reais guardados em tests/fixtures. */
  const tiles = () =>
    vi.fn<typeof fetch>(async (url) => {
      const [, x, y] = String(url).match(/\/512\/5\/(\d+)\/(\d+)\//)!;
      return new Response(readFileSync(`tests/fixtures/rainviewer-5-${x}-${y}.png`));
    });

  it("lê onde chove na imagem mais recente, com 4 mosaicos", async () => {
    const fetchImpl = tiles();
    const rain = await rainIn(frames.at(-1)!, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(4);
    // Nessa hora chovia nos Açores (6 estações do IPMA com chuva) e quase nada no continente
    // (0,1 mm em 2 estações): sem tirar os parques eólicos, apareciam também 6 distritos dele.
    expect(rain).toEqual({ acores: { level: 1, share: 0.13 } });
  });

  it("se uma imagem falhar, não diz que não chove", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const rain = await rainIn(
      frames.at(-1)!,
      vi.fn<typeof fetch>(async () => new Response("não", { status: 404 })),
    );
    expect(rain).toBeNull();
  });
});
