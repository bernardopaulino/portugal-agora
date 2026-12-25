/*
 * Leitor de PNG para as imagens do radar, igual no servidor e no browser. No
 * browser podia usar-se um canvas, mas alguns (Brave, Firefox com proteção
 * contra identificação) alteram as cores lidas de um canvas, e o mapa
 * desenharia chuva que não existe.
 *
 * Só lê o formato que o RainViewer usa (8 bits por canal, com transparência,
 * sem entrelaçamento); outro é um erro, nunca uma imagem errada.
 */

export interface Pixels {
  width: number;
  height: number;
  /** RGBA, linha a linha. */
  data: Uint8Array;
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS = 4;

async function inflate(parts: Uint8Array<ArrayBuffer>[]): Promise<Uint8Array> {
  const stream = new Blob(parts).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function decodePng(file: ArrayBuffer): Promise<Pixels> {
  const bytes = new Uint8Array(file);
  if (!SIGNATURE.every((byte, i) => bytes[i] === byte)) throw new Error("Não é um PNG");
  const view = new DataView(file);
  let width = 0;
  let height = 0;
  const compressed: Uint8Array<ArrayBuffer>[] = [];
  for (let at = SIGNATURE.length; at + 8 <= bytes.length;) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const start = at + 8;
    if (type === "IHDR") {
      width = view.getUint32(start);
      height = view.getUint32(start + 4);
      const [depth, color, , , interlace] = bytes.subarray(start + 8, start + 13);
      if (depth !== 8 || color !== 6 || interlace !== 0)
        throw new Error(`PNG noutro formato (${depth} bits, cor ${color})`);
    } else if (type === "IDAT") compressed.push(bytes.subarray(start, start + length));
    else if (type === "IEND") break;
    // Tamanho, tipo, conteúdo e soma de verificação.
    at = start + length + 4;
  }

  const raw = await inflate(compressed);
  const stride = width * CHANNELS;
  if (width === 0 || raw.length !== (stride + 1) * height) throw new Error("PNG incompleto");

  // Cada linha começa pelo filtro que diz como foi subtraída dos vizinhos.
  const data = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const from = y * (stride + 1) + 1;
    const to = y * stride;
    if (filter === 0) {
      data.set(raw.subarray(from, from + stride), to);
      continue;
    }
    for (let i = 0; i < stride; i++) {
      const left = i >= CHANNELS ? data[to + i - CHANNELS]! : 0;
      const up = y > 0 ? data[to + i - stride]! : 0;
      let predicted: number;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else {
        const corner = i >= CHANNELS && y > 0 ? data[to + i - stride - CHANNELS]! : 0;
        const p = left + up - corner;
        const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
        predicted = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      // O Uint8Array guarda só os 8 bits de baixo, como o formato pede.
      data[to + i] = raw[from + i]! + predicted;
    }
  }
  return { width, height, data };
}
