/*
 * Da cor de cada píxel do radar à intensidade da chuva. O RainViewer só dá as
 * imagens já pintadas ("Universal Blue"); como cada dBZ tem a sua cor, dá para
 * voltar atrás. O site pinta depois a chuva com as suas cores: o amarelo, o
 * laranja e o vermelho são aqui os dos avisos do IPMA.
 */

/** Intensidade da chuva: 1 fraca, 2 moderada, 3 forte, 4 muito forte. */
export type RainLevel = 1 | 2 | 3 | 4;

/** Da mais forte para a mais fraca. */
export const rainLevels = [4, 3, 2, 1] as const satisfies readonly RainLevel[];

/** Refletividade (dBZ) de uma chuva de `mm` por hora (Marshall-Palmer: Z = 200 R^1,6). */
export const dbzOf = (mm: number) => 10 * Math.log10(200 * mm ** 1.6);

/**
 * Abaixo disto (~0,3 mm/h) os ecos são sobretudo ruído: insetos, relevo,
 * interferências. Ficam de fora.
 */
export const MIN_DBZ = 15;

/** Os limites da Organização Meteorológica Mundial (Guia n.º 8, capítulo 14), em mm/h. */
const MODERATE = 2.5;
const HEAVY = 10;
const VERY_HEAVY = 50;

/** A intensidade de um valor em dBZ; 0 abaixo do mínimo. */
export function rainLevelOf(dbz: number): RainLevel | 0 {
  if (dbz >= dbzOf(VERY_HEAVY)) return 4;
  if (dbz >= dbzOf(HEAVY)) return 3;
  if (dbz >= dbzOf(MODERATE)) return 2;
  return dbz >= MIN_DBZ ? 1 : 0;
}

/**
 * As cores "Universal Blue" de 15 a 64 dBZ, uma por dBZ (tabela pública do
 * RainViewer). Abaixo de 15 são semitransparentes; de 65 a 74, branco; daí
 * para cima (granizo), verde.
 */
const COLORS =
  "88ddee 6cd1eb 51c5e8 36bae5 1baee2 00a3e0 009ad5 0091ca 0088bf 007fb4 " +
  "0077aa 0070a3 00699c 006295 005b8e 005588 005180 004e78 004a70 004768 " +
  "ffee00 ffe000 ffd200 ffc500 ffb700 ffaa00 ff9f00 ff9500 ff8b00 ff8100 " +
  "ff4400 f23600 e62800 d91b00 cd0d00 c10000 a80000 8f0000 760000 5d0000 " +
  "ffaaff ff9fff ff95ff ff8bff ff81ff ff77ff ff6cff ff62ff ff58ff ff4eff";

const table = new Map<number, RainLevel>([
  ...COLORS.split(" ").map((hex, i): [number, RainLevel] => [
    parseInt(hex, 16),
    rainLevelOf(MIN_DBZ + i) as RainLevel,
  ]),
  [0xffffff, 4],
  [0x00ff00, 4],
]);

const distance = (a: number, b: number) =>
  ((a >> 16) - (b >> 16)) ** 2 +
  (((a >> 8) & 255) - ((b >> 8) & 255)) ** 2 +
  ((a & 255) - (b & 255)) ** 2;

/** Até esta distância, uma cor fora da tabela conta como a mais parecida. */
const TOLERANCE = 40 ** 2;
/** As cores fora da tabela já resolvidas. */
const similar = new Map<number, RainLevel>();

/**
 * A intensidade de um píxel: só os opacos são chuva (os outros são ecos abaixo
 * do mínimo). Uma cor que não se parece com nenhuma da tabela é um erro: o
 * RainViewer mudou as cores, e adivinhar daria chuva errada.
 */
export function pixelLevel(r: number, g: number, b: number, a: number): RainLevel | 0 {
  if (a < 255) return 0;
  const rgb = (r << 16) | (g << 8) | b;
  const known = table.get(rgb) ?? similar.get(rgb);
  if (known) return known;
  let best: [number, RainLevel] = [Infinity, 1];
  for (const [color, level] of table) {
    const d = distance(color, rgb);
    if (d < best[0]) best = [d, level];
  }
  if (best[0] > TOLERANCE)
    throw new Error(`Cor desconhecida no radar: #${rgb.toString(16).padStart(6, "0")}`);
  similar.set(rgb, best[1]);
  return best[1];
}
