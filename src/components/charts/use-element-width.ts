"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Largura do elemento em pixels (ResizeObserver). Os gráficos desenham em pixels reais
 * — texto sempre no tamanho certo, em qualquer largura — em vez de escalar um viewBox.
 */
export function useElementWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof ResizeObserver === "undefined") {
      setWidth(el.clientWidth || fallback);
      return;
    }
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry?.contentRect.width ?? fallback)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [fallback]);
  return { ref, width };
}
