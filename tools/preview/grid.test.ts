// Zahlenraster der Seite: „S1, Feld 45“ muss immer dieselbe Stelle meinen (B-1331/AC-04).

import { describe, expect, it } from 'vitest';

interface Grid {
  gridSize: (ratio: number) => { columns: number; rows: number };
  fieldAt: (x: number, y: number, ratio: number) => number;
}
const { gridSize, fieldAt } = (await import(new URL('./page/grid.js', import.meta.url).href)) as Grid;

describe('Zahlenraster', () => {
  it('16:9 hat 13 × 7 Felder, höchstens 99 bei jedem Seitenverhältnis', () => {
    expect(gridSize(16 / 9)).toEqual({ columns: 13, rows: 7 });
    for (const ratio of [0.02, 0.5, 1, 1.78, 6, 80]) {
      const { columns, rows } = gridSize(ratio);
      expect(columns * rows, String(ratio)).toBeLessThanOrEqual(99);
      expect(Math.min(columns, rows), String(ratio)).toBeGreaterThanOrEqual(1);
    }
  });

  it('zählt zeilenweise ab 1, Ränder gehören zum letzten Feld', () => {
    expect(fieldAt(0, 0, 16 / 9)).toBe(1);
    expect(fieldAt(0.999, 0, 16 / 9)).toBe(13);
    expect(fieldAt(0, 0.2, 16 / 9)).toBe(14);
    expect(fieldAt(1, 1, 16 / 9)).toBe(91);
  });
});
