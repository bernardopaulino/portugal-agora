import { concelhoForDico } from "@/data/concelhos";
import { riverSites, type RiverSite } from "@/data/rivers";

/** Os locais cujo troço de rio passa por um concelho. */
export const riversOfConcelho = (dico: string): RiverSite[] =>
  riverSites.filter((site) => site.concelhos.includes(dico));

/** Os locais cujo troço de rio passa por algum concelho de um distrito. */
export const riversOfDistrict = (slug: string): RiverSite[] =>
  riverSites.filter((site) =>
    site.concelhos.some((dico) => concelhoForDico(dico)?.district === slug),
  );
