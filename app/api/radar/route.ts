import { connection } from "next/server";

import { getRadar } from "@/lib/sources/registry";

/**
 * Radar de chuva (RainViewer): que imagens há das últimas 2 horas e onde chove
 * na mais recente. Só o mapa com o radar aberto o pede. A pedido e 2 min na
 * CDN: há uma imagem nova de 10 em 10 min.
 */
export async function GET() {
  await connection();
  return Response.json(await getRadar(), {
    headers: {
      "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300, stale-if-error=3600",
    },
  });
}
