import { connection } from "next/server";

import { getRivers } from "@/lib/sources/registry";

/**
 * Caudal medido nos rios (SNIRH), a média do último dia com medições. Só o
 * pedem as páginas dos avisos e as dos distritos e concelhos com um destes
 * rios. A pedido e 15 min na CDN: há medições novas uma vez por dia.
 */
export async function GET() {
  await connection();
  return Response.json(await getRivers(), {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600, stale-if-error=86400",
    },
  });
}
