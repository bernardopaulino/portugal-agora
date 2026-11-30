"use client";

import { useEffect, useState } from "react";

import type { LayerId } from "@/lib/map/layers";
import type { MapCollection } from "@/lib/map/features";

/**
 * Limites dos distritos (sempre) e dos concelhos: na camada do risco e nas
 * páginas de distrito (contornos por dentro). null enquanto não chegam.
 */
export function useBoundaries(layer: LayerId, focus?: string) {
  const [districtGeo, setDistrictGeo] = useState<MapCollection | null>(null);
  const [concelhoGeo, setConcelhoGeo] = useState<MapCollection | null>(null);

  useEffect(() => {
    fetch("/geo/distritos.json")
      .then((r) => r.json())
      .then(setDistrictGeo)
      .catch(() => {});
  }, []);
  useEffect(() => {
    if ((layer === "risk" || focus) && !concelhoGeo) {
      fetch("/geo/concelhos.json")
        .then((r) => r.json())
        .then(setConcelhoGeo)
        .catch(() => {});
    }
  }, [layer, concelhoGeo, focus]);

  return { districtGeo, concelhoGeo };
}
