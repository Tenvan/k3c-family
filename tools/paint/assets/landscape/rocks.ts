// Felsen auf der Wiese, Art „ufer“ (Blau = 1, Stein): ein Brocken aus ebenen Bruchflächen, oben hell, an den Kanten ein Lichtgrat, unten im Gras dunkel.
import { fbm, glatt, klemme, rausch, zufall, type Ebenen, type Stueck } from '../../core';
import { ruhend } from './common';
import { Tonbild } from './toneImage';

/** Breite, Höhe und Zahl der Bruchflächen. */
interface Fels { b: number; h: number; flaechen: number; seed: number }
/** Ebene des Brockens: Normale (x rechts, y unten, z zum Betrachter) und Abstand von der Mitte. */
type Flaeche = [number, number, number, number];

/** Bruchflächen, gleichmäßig über die sichtbare Halbkugel gestreut. */
function flaechen(q: Fels): Flaeche[] {
  const r = zufall(q.seed);
  return Array.from({ length: q.flaechen }, (_v, i) => {
    const neig = Math.acos(1 - ((i + 0.5) / q.flaechen) * 0.98), w = i * 2.4 + (r() - 0.5) * 1.1;
    return [Math.cos(w) * Math.sin(neig), Math.sin(w) * Math.sin(neig), Math.cos(neig), 0.86 + r() * 0.16];
  });
}

/** Vorderste Fläche am Punkt (u, v): Tiefe, Fläche und Abstand zur nächsten Kante. */
function treffer(alle: Flaeche[], u: number, v: number): { z: number; f: Flaeche; zweite: Flaeche; kante: number } {
  let z = 1e9, z2 = 1e9, f = alle[0], zweite = alle[0];
  for (const q of alle) {
    const t = (q[3] - q[0] * u - q[1] * v) / Math.max(0.05, q[2]);
    if (t < z) [z2, zweite, z, f] = [z, f, t, q];
    else if (t < z2) [z2, zweite] = [t, q];
  }
  return { z, f, zweite, kante: z2 - z };
}

function fels(q: Fels): Ebenen {
  const w = q.b + 30, h = q.h + 34, b = new Tonbild(w, h, false, true), alle = flaechen(q), fx = w / 2, fy = h - 14, richtung = new Float32Array(w * h);
  b.fuelle((x, y) => {
    const rauh = (n: number) => (fbm(x / 24, y / 20, 2, q.seed + n) - 0.5) * 0.2 + (fbm(x / 7, y / 7, 2, q.seed + n + 3) - 0.5) * 0.08;
    const u = (x + 0.5 - fx) / (q.b / 2) + rauh(1), v = (y + 0.5 - fy + q.h * 0.4) / (q.h * 0.6) + rauh(2), { z, f, zweite, kante } = treffer(alle, u, v);
    if (z <= 0 || y > fy + 1 + rausch(x / 6, 2, q.seed) * 5) return null;
    richtung[y * w + x] = Math.atan2(f[1], f[0]) + 1.2;
    const auf = -f[1], heller = klemme((zweite[1] - f[1]) * 1.6), grat = glatt(0.09, 0.01, kante) * heller, riss = glatt(0.07, 0, kante) * klemme((f[1] - zweite[1]) * 1.6);
    const korn = (fbm(x / 5, y / 3.6, 3, 4) - 0.5) * 0.2 + (fbm(x / 22, y / 15, 2, 9) - 0.5) * 0.14, unten = 1 - 0.4 * glatt(fy - q.h * 0.3, fy + 2, y);
    const spalt = glatt(0.035, 0, Math.abs(fbm(x / 26, y / 34, 3, q.seed + 20) - 0.5)) * 0.1;
    const ton = 0.15 + klemme(auf, -0.3) * 0.15 + f[0] * 0.03 + korn + grat * 0.1 - riss * 0.07 - spalt, licht = 0.14 + klemme(auf, -0.2) * 0.4 + korn * 0.6 + grat * 0.2 - riss * 0.08 - spalt;
    return [klemme(ton * unten, 0.02), klemme(licht * unten, 0.01), 1, klemme(z * q.h * 0.25)];
  });
  b.uebermale({ abstand: 3.6, l: 6, b: 1.8, winkel: (x, y) => richtung[Math.floor(y) * w + Math.floor(x)], dreh: 0.7, seed: q.seed, deck: 0.5, ton: 0.2, var: 0.24, sperre: true });
  return { farbe: b.ebene(), fx, fy };
}

const FELSEN: Fels[] = [{ b: 64, h: 42, flaechen: 15, seed: 703 }, { b: 136, h: 92, flaechen: 22, seed: 709 }];

export const felsen: Stueck[] = FELSEN.map((q, i) => ruhend(`fels-${i + 1}`, () => fels(q)));
