import type { MetadataRoute } from "next";

import { site } from "@/lib/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      // Abriam o site todo num browser a sério, a toda a hora: 9 em cada 10 pedidos à
      // Vercel (dezembro de 2026). O Google, o Bing e as pré-visualizações do WhatsApp e
      // do Facebook (facebookexternalhit) são outros robots e continuam a entrar.
      { userAgent: ["ExaSearchBot", "meta-webindexer"], disallow: "/" },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
