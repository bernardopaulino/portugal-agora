import { useEffect, useState } from "react";

import type { ConcelhoCollection, DistrictCollection } from "@/lib/map/quake-depth-scene";

import { useMounted } from "./use-mounted";

/**
 * Os contornos dos distritos e, numa página de distrito, também os dos
 * concelhos (linhas finas por dentro do contorno). Pedem-se uma vez; sem
 * eles, a cena desenha-se na mesma.
 */
export function useOutlines(focus: string | undefined) {
  const mounted = useMounted();
  const [districts, setDistricts] = useState<DistrictCollection | null>(null);
  const [concelhos, setConcelhos] = useState<ConcelhoCollection | null>(null);

  useEffect(() => {
    fetch("/geo/distritos.json")
      .then((r) => r.json())
      .then((g: DistrictCollection) => mounted.current && setDistricts(g))
      .catch(() => {});
  }, [mounted]);
  useEffect(() => {
    if (!focus || concelhos) return;
    fetch("/geo/concelhos.json")
      .then((r) => r.json())
      .then((g: ConcelhoCollection) => mounted.current && setConcelhos(g))
      .catch(() => {});
  }, [focus, concelhos, mounted]);

  return { districts, concelhos };
}
