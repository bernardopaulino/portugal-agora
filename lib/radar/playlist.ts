/** Uma imagem do radar: a hora a que corresponde (ISO) e o caminho dos mosaicos. */
export interface RadarFrame {
  time: string;
  path: string;
}

/** Imagens mostradas: as últimas 2 horas, de 20 em 20 minutos. */
const SHOWN = 7;
const STEP = 2;

/**
 * As imagens que se podem ver, da mais antiga para a mais recente. A fonte tem
 * uma de 10 em 10 minutos; metade chega para se ver para onde vai a chuva, e
 * fica longe do limite de pedidos dela.
 */
export function radarPlaylist(frames: readonly RadarFrame[]): RadarFrame[] {
  return frames.filter((_, i) => {
    const fromLast = frames.length - 1 - i;
    return fromLast % STEP === 0 && fromLast / STEP < SHOWN;
  });
}

/**
 * A posição da imagem mais perto de uma hora. Quando chega uma imagem nova, as
 * que se mostram mudam 10 minutos: quem estava a ver uma antiga fica na mais
 * parecida, em vez de saltar para a mais recente.
 */
export function nearestFrame(frames: readonly RadarFrame[], time: string): number {
  const gap = (f: RadarFrame) => Math.abs(Date.parse(f.time) - Date.parse(time));
  return frames.reduce((best, f, i) => (gap(f) < gap(frames[best]!) ? i : best), 0);
}
