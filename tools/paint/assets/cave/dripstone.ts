// Tropfsteine: Säulen aus vielen Pfeifen, hängende Zapfen entlang einer Decke, stehende auf einem Boden.
import { fbm, glatt, hash2, klemme, mix, zufall } from '../../core';
import type { Relief } from './relief';

export interface Saeule {
  /** halbe Breite, Bildzeile von Ansatz und Fuß. */
  b: number; oben: number; unten: number; seed: number;
  /** schmalste Stelle, Verdickung an Kopf und Fuß als Anteile der Breite, Neigung in Punkten, Zahl der Pfeifen. */
  taille?: number; kopf?: number; fuss?: number; neig?: number; zahl?: number; z?: number; sink?: number;
}

/** Bündel aus durchgehenden, hängenden und stehenden Pfeifen um die Mitte `x`. */
export function saeule(R: Relief, x: number, o: Saeule): void {
  const { b, seed } = o, r = zufall(seed), n = o.zahl ?? Math.round(5 + b / 13), taille = o.taille ?? 0.62, fuss = o.fuss ?? 0.75, kopf = o.kopf ?? 0.7, L = o.unten - o.oben;
  for (let i = 0; i < n; i++) {
    const u = i ? (((i + r() * 0.7) / n) * 2 - 1) * 0.72 : 0, dick = b * (i ? (0.2 + 0.3 * r()) * (1 - 0.3 * Math.abs(u)) : 0.6), art = i ? r() : 0, s = seed * 7 + i * 13, X = x + u * b, voll = 1 + 0.4 * r();
    const z = (o.z ?? 0) + b * 0.45 * (1 - u * u) - (i ? 0 : b * 0.12), haut = { rillen: 0.3 + 0.55 * hash2(s, 1), stufen: 0.7 + 1.3 * hash2(s, 2), seed: s }, oben = X + (o.neig ?? 0) + u * b * 0.4;
    if (art < 0.5) {
      const breit = (t: number) => dick * (taille + (1 - taille) * Math.abs(2 * t - 0.92) ** 1.7 + kopf * Math.exp((-t * L) / (b * 0.9)) + fuss * Math.exp((-(1 - t) * L) / (b * 0.42)));
      R.zapfen({ ...haut, x0: oben, y0: o.oben, x1: X + u * b * 0.3, y1: o.unten, z, k: 7, sink: o.sink, r: breit });
    } else if (art < 0.78) {
      const l = L * (0.2 + 0.55 * r());
      R.zapfen({ ...haut, x0: oben, y0: o.oben, x1: X + u * b * 0.1, y1: o.oben + l, z: z + b * 0.16, k: 5, sink: o.sink, r: (t) => dick * voll * ((1 - t) ** 0.62 * 0.95 + kopf * 0.6 * Math.exp((-t * l) / (b * 0.8))) + 1 });
    } else {
      const l = L * (0.14 + 0.4 * r());
      R.zapfen({ ...haut, x0: X + u * b * 0.5, y0: o.unten, x1: X + u * b * 0.2, y1: o.unten - l, z: z + b * 0.2, k: 5, r: (t) => dick * voll * (Math.sqrt(klemme(1 - t)) * 0.95 + fuss * 0.7 * Math.exp((-t * l) / (b * 0.35))) + 0.8 });
    }
  }
}

/** Höchste Stelle der Kante im Umkreis `r`: Dort setzt ein Zapfen an, damit sein Ansatz nie frei in der Luft steht. */
function oberste(kante: Float32Array, x: number, r: number): number {
  let y = 1e6;
  for (let i = Math.floor(x - r); i <= x + r; i++) y = Math.min(y, kante[klemme(i, 0, kante.length - 1)]);
  return y;
}

/** Hängende Tropfsteine an der Unterkante `kante` (je Spalte), in Gruppen; `frei` hält Strecken leer. */
export function haenger(R: Relief, kante: Float32Array, n: number, lang: number, seed: number, o: { frei?: (x: number) => boolean; z?: number } = {}): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * R.w, gruppe = fbm(x / 85, seed, 3, seed), [r1, r2, r3, r4, r5] = [r(), r(), r(), r(), r()];
    if (gruppe < 0.38 + r1 * 0.12 || o.frei?.(x)) continue;
    const l = lang * (0.12 + 0.95 * r2 ** 2.4) * (0.5 + 1.5 * glatt(0.42, 0.7, gruppe)), dick = Math.max(1.6, l * (0.075 + 0.07 * r3) + 1.2), y0 = oberste(kante, x, dick * 1.5) - dick * 1.2 - 4;
    R.zapfen({ x0: x, y0, x1: x + (r4 - 0.5) * 5, y1: Math.max(y0 + dick * 2, kante[Math.floor(x)] + l), seed: seed * 3 + i, z: (o.z ?? 6) + r5 * 10, k: 5, krumm: 0.4, stufen: 0.7, r: (t) => dick * ((1 - t) ** 0.85 + 0.9 * Math.exp((-t * (l + 8)) / (dick * 1.3))) + 0.7 });
  }
}

/** Ein stehender Tropfstein mit breitem Fuß. */
export function steher(R: Relief, x: number, y: number, l: number, dick: number, seed: number, z = 6): void {
  R.zapfen({ x0: x, y0: y, x1: x + (hash2(seed, 3) - 0.5) * l * 0.12, y1: y - l, seed, z, k: 4, krumm: 0.4, r: (t) => dick * (Math.sqrt(klemme(1 - t)) * 0.62 + 0.38 * (1 - t) + 0.7 * Math.exp((-t * l) / (dick * 1.1))) + 0.5 });
}

/** Stehende Tropfsteine auf einer Bodenkante, in Gruppen, hinten zuerst. */
export function stehreihe(R: Relief, kante: Float32Array, n: number, hoch: number, seed: number): void {
  const r = zufall(seed), alle: [x: number, nah: number, l: number, dick: number][] = [];
  for (let i = 0; i < n; i++) {
    const x = r() * R.w, nah = r(), l = hoch * (0.18 + 0.9 * r() ** 1.9) * (0.35 + 1.1 * glatt(0.36, 0.66, fbm(x / 60, seed, 3, seed))), dick = l * mix(0.13, 0.23, r()) + 1.4;
    if (l >= 5) alle.push([x, nah, l, dick]);
  }
  alle.sort((a, b) => a[1] - b[1]).forEach(([x, nah, l, dick], i) => steher(R, x, kante[Math.floor(x)] + 6 + nah * 22, l, dick, seed * 5 + i, 6 + nah * 26));
}
