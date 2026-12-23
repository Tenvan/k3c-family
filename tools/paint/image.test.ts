// Kastenlauf der Weichzeichner: laufende Summe gegen eine schlichte Referenz, an beiden Rändern.
import { describe, expect, it } from 'vitest';
import { kasten } from './core/image';
import { zufall } from './core/noise';

/** Jeder Punkt für sich summiert. */
function schlicht(werte: number[], r: number, rand: 'halt' | 'leer'): number[] {
  const n = werte.length, lies = (i: number) => (i >= 0 && i < n ? werte[i] : rand === 'leer' ? 0 : werte[i < 0 ? 0 : n - 1]);
  return werte.map((_v, i) => {
    let s = 0;
    for (let j = i - r; j <= i + r; j++) s += lies(j);
    return s / (2 * r + 1);
  });
}

describe.each(['halt', 'leer'] as const)('kasten mit Rand %s', (rand) => {
  // Radius kleiner, gleich und größer als die Zeile: dann greifen beide Ränder zugleich
  it.each([[1, 9], [3, 9], [9, 9], [14, 9], [2, 1]])('Radius %i über %i Punkte', (r, n) => {
    const zufallszahl = zufall(n * 31 + r), schritt = 3, start = 2;
    const von = Float32Array.from({ length: start + n * schritt + 2 }, zufallszahl), nach = new Float32Array(von.length).fill(-1);
    kasten(von, nach, r, [n, schritt], start, rand);
    const soll = schlicht(Array.from({ length: n }, (_v, i) => von[start + i * schritt]), r, rand);
    soll.forEach((v, i) => expect(nach[start + i * schritt]).toBeCloseTo(v, 5));
    // Werte zwischen den Punkten der Zeile bleiben unberührt
    expect(nach.filter((v) => v !== -1)).toHaveLength(n);
  });
});
