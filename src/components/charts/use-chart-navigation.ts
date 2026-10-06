"use client";

import { useCallback, useState, type KeyboardEvent, type PointerEvent } from "react";
import { nearestIndex } from "./scale";

/**
 * Interação comum aos gráficos: ponteiro (snap ao ponto mais próximo) e teclado
 * (o gráfico é UMA parada de Tab; ← → Home End movem o ponto ativo; Esc limpa).
 */
export function useChartNavigation(count: number, centers: readonly number[]) {
  const [active, setActive] = useState<number | null>(null);

  const onPointerMove = useCallback(
    (event: PointerEvent<SVGElement>) => {
      if (count === 0) return;
      const rect = event.currentTarget.getBoundingClientRect();
      setActive(nearestIndex(event.clientX - rect.left, centers));
    },
    [count, centers],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<SVGElement>) => {
      if (count === 0) return;
      const keys: Record<string, (i: number) => number> = {
        ArrowRight: (i) => Math.min(count - 1, i + 1),
        ArrowLeft: (i) => Math.max(0, i - 1),
        Home: () => 0,
        End: () => count - 1,
      };
      if (event.key === "Escape") return setActive(null);
      const move = keys[event.key];
      if (!move) return;
      event.preventDefault();
      setActive((current) => move(current ?? (event.key === "ArrowLeft" ? count : -1)));
    },
    [count],
  );

  return {
    active,
    setActive,
    handlers: {
      onPointerMove,
      onPointerLeave: () => setActive(null),
      onKeyDown,
      onFocus: () => setActive((a) => a ?? count - 1),
      onBlur: () => setActive(null),
    },
  };
}
