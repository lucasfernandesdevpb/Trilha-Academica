// @vitest-environment node
import { describe, expect, it } from "vitest";
import { bandCenters, labelStride, linearScale, nearestIndex, niceStep, niceTicks } from "@/components/charts/scale";

describe("escalas dos gráficos", () => {
  it("linearScale mapeia e inverte (eixo Y cresce para cima); domínio degenerado vai ao meio", () => {
    const y = linearScale([0, 10], [200, 0]);
    expect(y(0)).toBe(200);
    expect(y(10)).toBe(0);
    expect(y(2.5)).toBe(150);
    expect(linearScale([5, 5], [0, 100])(5)).toBe(50);
  });

  it("niceStep escolhe 1 / 2 / 2,5 / 5 × 10ⁿ", () => {
    expect(niceStep(10, 5)).toBe(2);
    expect(niceStep(10, 4)).toBe(2.5);
    expect(niceStep(7, 4)).toBe(2);
    expect(niceStep(37, 4)).toBe(10);
    expect(niceStep(0, 4)).toBe(1);
  });

  it("niceTicks cobre os dados e expande o domínio até as marcas", () => {
    expect(niceTicks(5, 9, 4)).toEqual({ ticks: [5, 6, 7, 8, 9], domain: [5, 9] });
    expect(niceTicks(0, 7, 4, true)).toEqual({ ticks: [0, 2, 4, 6, 8], domain: [0, 8] });
    // inteiros: nunca marca fracionária em contagens
    expect(niceTicks(0, 1, 4, true).ticks).toEqual([0, 1]);
    // invertido e degenerado
    expect(niceTicks(9, 5, 4).domain).toEqual([5, 9]);
    expect(niceTicks(3, 3, 4).ticks.length).toBeGreaterThanOrEqual(2);
    // sem erro de ponto flutuante
    expect(niceTicks(0, 1, 5).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });

  it("bandCenters, labelStride e nearestIndex", () => {
    expect(bandCenters(4, [0, 400])).toEqual({ centers: [50, 150, 250, 350], band: 100 });
    expect(bandCenters(0, [0, 400])).toEqual({ centers: [], band: 0 });
    expect(labelStride(10, 50, 46)).toBe(1);
    expect(labelStride(20, 20, 46)).toBe(3);
    expect(labelStride(5, 0, 46)).toBe(5);
    expect(nearestIndex(160, [50, 150, 250])).toBe(1);
    expect(nearestIndex(-10, [50, 150, 250])).toBe(0);
    expect(nearestIndex(999, [50, 150, 250])).toBe(2);
  });
});
