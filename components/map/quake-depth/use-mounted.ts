import { useEffect, useRef } from "react";

/** A vista ainda está montada? (Para respostas e eventos que chegam depois de sair.) */
export function useMounted() {
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}
