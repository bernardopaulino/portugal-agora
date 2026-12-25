import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { radarGrid, radarGridDistricts, RADAR_GRID_SIZE } from "@/data/radar-grid";
import { districts } from "@/data/districts";
import { WIND_FARMS_ZOOM, windFarms } from "@/data/wind-farms";
import { dropWindEchoes } from "@/lib/radar/clutter";
import { nearestFrame, radarPlaylist } from "@/lib/radar/playlist";
import { decodePng } from "@/lib/radar/png";
import { readRainTile, type RainTile } from "@/lib/radar/rain";
import { dbzOf, pixelLevel, rainLevelOf } from "@/lib/radar/scale";
import { rainByDistrict, summaryTiles } from "@/lib/radar/summary";
import { RADAR_PATH, radarTileUrl } from "@/lib/radar/tiles";

/** Um mosaico real, de 25/12/2026 às 00:20 (tests/fixtures/rainviewer-5-*.png). */
const fixture = (key: string) => {
  const file = readFileSync(`tests/fixtures/rainviewer-5-${key.replace("/", "-")}.png`);
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer;
};
const empty = (): Record<string, RainTile> =>
  Object.fromEntries(summaryTiles.map((k) => [k, new Uint8Array(RADAR_GRID_SIZE ** 2)]));

describe("escala do radar", () => {
  it("os limites da OMM em dBZ: 2,5, 10 e 50 mm por hora", () => {
    expect(dbzOf(2.5)).toBeCloseTo(29.4, 1);
    expect(dbzOf(10)).toBeCloseTo(39, 1);
    expect(dbzOf(50)).toBeCloseTo(50.2, 1);
    expect([14, 15, 29, 30, 39, 40, 50, 51].map(rainLevelOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });

  it("de cada cor à intensidade: do azul-claro ao branco e ao verde do granizo", () => {
    expect(pixelLevel(0x88, 0xdd, 0xee, 255)).toBe(1);
    expect(pixelLevel(0x00, 0x55, 0x88, 255)).toBe(2);
    expect(pixelLevel(0xff, 0xaa, 0x00, 255)).toBe(3);
    expect(pixelLevel(0xc1, 0x00, 0x00, 255)).toBe(3);
    expect(pixelLevel(0xa8, 0x00, 0x00, 255)).toBe(4);
    expect(pixelLevel(255, 255, 255, 255)).toBe(4);
    expect(pixelLevel(0, 255, 0, 255)).toBe(4);
  });

  it("os ecos fracos (semitransparentes) não são chuva", () => {
    expect(pixelLevel(0xce, 0xc0, 0x87, 0x96)).toBe(0);
    expect(pixelLevel(0, 0, 0, 0)).toBe(0);
  });

  it("uma cor quase igual conta como a mais parecida; uma estranha é um erro", () => {
    expect(pixelLevel(0x89, 0xdc, 0xef, 255)).toBe(1);
    expect(() => pixelLevel(0x80, 0x20, 0x80, 255)).toThrow(/Cor desconhecida no radar: #802080/);
  });
});

describe("leitura das imagens", () => {
  const address = (key: string) => {
    const [x, y] = key.split("/").map(Number) as [number, number];
    return { z: 5, x, y };
  };

  it("lê um mosaico real, píxel a píxel como o Chrome", async () => {
    const { width, height, data } = await decodePng(fixture("15/12"));
    expect([width, height, data.length]).toEqual([512, 512, 512 * 512 * 4]);
    // Os píxeis opacos que o Chrome encontra na mesma imagem.
    expect(data.filter((v, i) => i % 4 === 3 && v === 255)).toHaveLength(3814);
  });

  it("a intensidade em cada píxel: muita fraca, menos moderada, pouca forte", async () => {
    const levels = await readRainTile(fixture("15/12"), address("15/12"));
    const count = (l: number) => levels.filter((v) => v === l).length;
    expect(count(1)).toBeGreaterThan(count(2));
    expect(count(2)).toBeGreaterThan(count(3));
    expect(count(3)).toBeGreaterThan(0);
  });

  it("um mosaico sem chuva é todo zero", async () => {
    const levels = await readRainTile(fixture("14/12"), address("14/12"));
    expect(levels.every((v) => v === 0)).toBe(true);
  });

  it("o que não é um PNG deste formato é um erro, não uma imagem sem chuva", async () => {
    const html = new TextEncoder().encode("<html>404</html>").buffer as ArrayBuffer;
    await expect(decodePng(html)).rejects.toThrow("Não é um PNG");
    const palette = new Uint8Array(fixture("14/12").slice(0));
    palette[25] = 3; // tipo de cor: paleta
    await expect(decodePng(palette.buffer)).rejects.toThrow(/noutro formato/);
    const cut = fixture("14/12").slice(0, 300);
    await expect(decodePng(cut)).rejects.toThrow();
  });
});

describe("ecos dos parques eólicos", () => {
  const SIZE = 512;
  /** Um troço comprido perto de turbinas, no mosaico 15/12 (zoom 5). */
  const row = (() => {
    for (let i = 0; i < windFarms.length; i += 3) {
      const [r, from, to] = windFarms.slice(i, i + 3) as [number, number, number];
      const inTile = r >= 12 * SIZE + 20 && r < 13 * SIZE - 20 && from >= 15 * SIZE + 60;
      if (inTile && to < 16 * SIZE - 60 && to - from >= 4)
        return { y: r - 12 * SIZE, from: from - 15 * SIZE, to: to - 15 * SIZE };
    }
    throw new Error("sem turbinas no mosaico");
  })();
  const tile = { z: WIND_FARMS_ZOOM, x: 15, y: 12 };
  const paint = (levels: RainTile, level: number, y: number, from: number, to: number) =>
    levels.fill(level, y * SIZE + from, y * SIZE + to + 1);

  it("uma mancha pequena em cima de turbinas sai; ao lado, fica", () => {
    const levels = new Uint8Array(SIZE ** 2);
    paint(levels, 3, row.y, row.from, row.to);
    paint(levels, 1, 5, 0, 4);
    dropWindEchoes(levels, SIZE, tile);
    expect(levels.subarray(row.y * SIZE, (row.y + 1) * SIZE).every((v) => v === 0)).toBe(true);
    expect([...levels.subarray(5 * SIZE, 5 * SIZE + 6)]).toEqual([1, 1, 1, 1, 1, 0]);
  });

  it("chuva a sério por cima de turbinas fica, com a intensidade que há à volta", () => {
    const levels = new Uint8Array(SIZE ** 2);
    for (let y = row.y - 15; y <= row.y + 15; y++) paint(levels, 1, y, row.from - 50, row.to + 50);
    paint(levels, 4, row.y, row.from, row.to);
    dropWindEchoes(levels, SIZE, tile);
    const across = levels.subarray(row.y * SIZE + row.from - 50, row.y * SIZE + row.to + 51);
    expect(across.every((v) => v === 1)).toBe(true);
  });

  it("o mesmo com o mapa afastado: no zoom 4, um píxel vale 4 do 5", () => {
    const levels = new Uint8Array(SIZE ** 2);
    const [column, line] = [(15 * SIZE + row.from) >> 1, (12 * SIZE + row.y) >> 1];
    paint(levels, 2, line % SIZE, column % SIZE, (column % SIZE) + 1);
    dropWindEchoes(levels, SIZE, { z: 4, x: 7, y: 6 });
    expect(levels.every((v) => v === 0)).toBe(true);
  });

  it("na noite de 25/12/2026, sem chuva no continente, quase todos os ecos em terra saem", async () => {
    const land = (levels: RainTile, key: string) => {
      const spans = radarGrid[key]!;
      let n = 0;
      for (let i = 0; i < spans.length; i += 4)
        for (let x = spans[i + 1]!; x <= spans[i + 2]!; x++)
          if (levels[spans[i]! * SIZE + x]) n += 1;
      return n;
    };
    let [before, after] = [0, 0];
    for (const key of ["15/11", "15/12"]) {
      const { data } = await decodePng(fixture(key));
      const raw = new Uint8Array(SIZE ** 2).map((_, i) => (data[i * 4 + 3] === 255 ? 1 : 0));
      const [x, y] = key.split("/").map(Number) as [number, number];
      before += land(raw, key);
      after += land(await readRainTile(fixture(key), { z: 5, x, y }), key);
    }
    expect(before).toBeGreaterThan(400);
    expect(after).toBeLessThan(40);
  });
});

describe("onde chove", () => {
  it("a grelha cobre todos os distritos, dentro dos mosaicos", () => {
    expect([...radarGridDistricts].sort()).toEqual(districts.map((d) => d.slug).sort());
    const seen = new Set<number>();
    for (const spans of Object.values(radarGrid)) {
      expect(spans.length % 4).toBe(0);
      for (let i = 0; i < spans.length; i += 4) {
        const [row, from, to, district] = spans.slice(i, i + 4) as [number, number, number, number];
        expect(from).toBeLessThanOrEqual(to);
        expect(Math.min(row, from)).toBeGreaterThanOrEqual(0);
        expect(Math.max(row, to)).toBeLessThan(RADAR_GRID_SIZE);
        seen.add(district);
      }
    }
    expect(seen.size).toBe(districts.length);
  });

  /** Pinta uma parte dos píxeis de um distrito com uma intensidade. */
  const paint = (tiles: Record<string, RainTile>, slug: string, level: number, share: number) => {
    const wanted = radarGridDistricts.indexOf(slug);
    const pixels: [string, number][] = [];
    for (const [key, spans] of Object.entries(radarGrid))
      for (let i = 0; i < spans.length; i += 4)
        if (spans[i + 3] === wanted)
          for (let x = spans[i + 1]!; x <= spans[i + 2]!; x++)
            pixels.push([key, spans[i]! * RADAR_GRID_SIZE + x]);
    for (const [key, at] of pixels.slice(0, Math.round(pixels.length * share)))
      tiles[key]![at] = level;
  };

  it("sem chuva, nenhum distrito", () => {
    expect(rainByDistrict(empty())).toEqual({});
  });

  it("a intensidade mais forte que se nota e a parte do distrito em que chove", () => {
    const tiles = empty();
    paint(tiles, "braga", 1, 0.4);
    paint(tiles, "braga", 3, 0.1);
    paint(tiles, "acores", 2, 1);
    expect(rainByDistrict(tiles)).toEqual({
      braga: { level: 3, share: 0.4 },
      acores: { level: 2, share: 1 },
    });
  });

  it("um eco isolado não conta: nem como chuva, nem como chuva mais forte", () => {
    const tiles = empty();
    paint(tiles, "beja", 2, 0.015);
    paint(tiles, "lisboa", 1, 0.5);
    paint(tiles, "lisboa", 4, 0.015);
    expect(rainByDistrict(tiles)).toEqual({ lisboa: { level: 1, share: 0.5 } });
  });

  it("sem um dos mosaicos, é um erro e não 'sem chuva'", () => {
    const tiles = empty();
    delete tiles["15/12"];
    expect(() => rainByDistrict(tiles)).toThrow(/15\/12/);
  });
});

describe("imagens mostradas", () => {
  const frames = Array.from({ length: 13 }, (_, i) => ({ time: `t${i}`, path: `/p${i}` }));

  it("7 imagens, de 20 em 20 min, a acabar na mais recente", () => {
    expect(radarPlaylist(frames).map((f) => f.time)).toEqual([
      "t0",
      "t2",
      "t4",
      "t6",
      "t8",
      "t10",
      "t12",
    ]);
    expect(radarPlaylist(frames.slice(0, 12)).at(-1)?.time).toBe("t11");
  });

  it("com menos imagens, as que houver", () => {
    expect(radarPlaylist(frames.slice(0, 1)).map((f) => f.time)).toEqual(["t0"]);
    expect(radarPlaylist([])).toEqual([]);
  });

  it("quando chega uma imagem nova, fica-se na mais perto da que se estava a ver", () => {
    const at = (...times: string[]) =>
      times.map((t) => ({ time: `2026-12-25T${t}:00Z`, path: `/v2/radar/${t}` }));
    const now = at("00:10", "00:30", "00:50", "01:10");
    expect(nearestFrame(now, "2026-12-25T00:30:00Z")).toBe(1);
    expect(nearestFrame(now, "2026-12-25T00:48:00Z")).toBe(2);
    expect(nearestFrame(now, "2026-12-24T22:00:00Z")).toBe(0);
    expect(nearestFrame([], "2026-12-25T00:30:00Z")).toBe(0);
  });
});

describe("endereço das imagens", () => {
  it("cores que se podem ler: sem suavização nem neve à parte", () => {
    expect(radarTileUrl("/v2/radar/4951a3be2fa4", 5, 15, 12)).toBe(
      "https://tilecache.rainviewer.com/v2/radar/4951a3be2fa4/512/5/15/12/2/0_0.png",
    );
  });

  it("só aceita caminhos do radar", () => {
    expect(RADAR_PATH.test("/v2/radar/4951a3be2fa4")).toBe(true);
    expect(RADAR_PATH.test("/v2/radar/../../x")).toBe(false);
    expect(RADAR_PATH.test("https://exemplo.pt/x")).toBe(false);
  });
});
