// Gemeinsame Maße der Landschaft, Rechnen auf dem Ring und das ruhende Stück.
import { glatt, mix, ringfbm, type Ebenen, type Stueck } from '../../core';

/** Breite der Panoramen in Punkten; nach ihr wiederholt sich die Landschaft ohne Naht. */
export const BREITE = 3840;
/** Gehlinie im Bild 1920 × 1080, zugleich der Fußpunkt aller stehenden Stücke. */
export const GEH = 626;

/** Kürzester Weg von b nach a auf dem Ring. */
export const ringweg = (a: number, b: number, breite = BREITE) => ((((a - b) % breite) + breite * 1.5) % breite) - breite / 2;
/** Lage auf dem Ring als ganze Spalte. */
export const spalte = (x: number, breite = BREITE) => ((Math.floor(x) % breite) + breite) % breite;

/** Ein Stück, das aus einem einzigen ruhenden Bild besteht. */
export function ruhend(id: string, male: () => Ebenen, ring = false): Stueck {
  return { id: `landschaft/${id}`, ...(ring ? { ring } : {}), bewegungen: { ruhe: { frames: 1, fps: 1, male } } };
}

/** Höhenlinie ohne Naht durch Stützpunkte [x, y] (x aufsteigend, 0 bis BREITE), mit grobem und feinem Zittern `amp`. */
export function ringkamm(p: [number, number][], amp: number, seed: number): Float32Array {
  const linie = new Float32Array(BREITE), n = p.length;
  let k = 0;
  for (let x = 0; x < BREITE; x++) {
    while (k < n && p[k][0] <= x) k++;
    const [ax, ay] = p[(k + n - 1) % n], [bx, by] = p[k % n], von = k ? ax : ax - BREITE, bis = k < n ? bx : bx + BREITE;
    const t = (x - von) / (bis - von), grob = ringfbm(x, seed, BREITE, 70, 1, 3, seed) - 0.5, fein = ringfbm(x, seed, BREITE, 13, 1, 3, seed + 9) - 0.5;
    linie[x] = mix(ay, by, mix(t, glatt(0, 1, t), 0.35)) + grob * amp + fein * amp * 0.35;
  }
  return linie;
}

/** Mittelt eine Ringlinie zweimal über ± `r` Spalten: lange, ruhige Schwünge. */
export function sanft(linie: Float32Array, r: number): Float32Array {
  let a = linie;
  for (let lauf = 0; lauf < 2; lauf++) {
    const b = new Float32Array(BREITE);
    for (let x = 0; x < BREITE; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += a[spalte(x + i)];
      b[x] = s / (2 * r + 1);
    }
    a = b;
  }
  return a;
}
