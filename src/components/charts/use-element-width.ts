"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

/**
 * Largura para impressão (A4 retrato: 186 mm úteis ≈ 703 px, menos o recuo do cartão).
 * Na impressão o gráfico é REDESENHADO nessa largura, em vez de encolher o desenho da tela
 * (o que deixaria o texto ilegível).
 */
export const PRINT_WIDTH = 660;

/**
 * Largura do elemento em pixels (ResizeObserver). Os gráficos desenham em pixels reais
 * — texto sempre no tamanho certo, em qualquer largura — em vez de escalar um viewBox.
 */
export function useElementWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  const [printing, setPrinting] = useState(false);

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

  useEffect(() => {
    // flushSync: o navegador monta a página impressa logo após o "beforeprint"; o redesenho precisa estar pronto.
    const start = () => flushSync(() => setPrinting(true));
    const end = () => setPrinting(false);
    const media = typeof window.matchMedia === "function" ? window.matchMedia("print") : null;
    const onMedia = (event: MediaQueryListEvent) => (event.matches ? start() : end());
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", end);
    media?.addEventListener?.("change", onMedia);
    return () => {
      window.removeEventListener("beforeprint", start);
      window.removeEventListener("afterprint", end);
      media?.removeEventListener?.("change", onMedia);
    };
  }, []);

  return { ref, width: printing && width > 0 ? PRINT_WIDTH : width };
}
