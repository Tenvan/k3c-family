// Zeichen des Auftrags: brennende Laterne am Mast mit Wimpel, Kreidekreuz auf dem Fels und Absperrseil mit Fähnchen.
// Es liegt als `idle+markiert` über dem Abbauort: Unmarkiert steht der Ort still da, markiert brennt dort Licht.
import { fbm, glied, hash2, hex, klemme, kurve, mix3, zufall, type Ebenen, type Gl, type RGB } from '../../core';
import { laterne } from '../mine/lantern';
import { balken, bund, seil } from '../mine/timber';
import { Bau } from '../shared/build/sheet';
import { Glut } from '../things/glow';
import type { Ort } from './kit';

/** Wohin die Zeichen kommen: Fuß und Höhe des Masts, Mitte und Größe des Kreuzes, Seil von … bis. `nach` = Seite des Laternenarms. */
export interface Zeichen { mast: Ort; hoch: number; nach: 1 | -1; kreuz: Ort; gross: number; seil: readonly [Ort, Ort] }

const KREIDE = hex('#f4efe2'), FELSTON = hex('#8f8b84'), TUCH = hex('#e9dcc0'), ROT = hex('#b3392c'), LICHT: RGB = [1, 0.66, 0.28];

/** Kreuz aus zwei satten Kreidestrichen, die auf rauem Fels ausfransen und aufreißen. */
function kreuz(b: Bau, [x, y]: Ort, s: number): void {
  for (const [d, seed] of [[1, 3], [-1, 8]]) {
    const r = zufall(seed), p: Gl[] = Array.from({ length: 9 }, (_v, i) => { const t = i / 4 - 1; return [x + t * s * 0.5 * d + (r() - 0.5) * 2.4, y + t * s * 0.56 + (r() - 0.5) * 2.4, s * (0.1 + 0.04 * r()) * (1 - 0.35 * Math.abs(t) ** 3)]; });
    const rau = (X: number, Y: number) => klemme((fbm(X / 2.6 + seed, Y / 1.7, 3, seed) - 0.33) * 5);
    for (let k = -1; k <= 1; k++) b.form(glied(p.map(([u, v, w]): Gl => [u + k * w * 0.62 + (r() - 0.5), v + (r() - 0.5) * 3, w * 0.55]), 4), { f: (X, Y) => mix3(FELSTON, KREIDE, 0.35 + 0.65 * rau(X, Y)), a: k ? 0.7 : 0.92, ao: 0, rund: 0 }).leuchte((X, Y) => KREIDE.map((c) => c * 0.42 * rau(X, Y)) as RGB);
  }
}

/** Wimpel am Mast: zwei Bahnen, die im Zug der Höhle leicht wehen. */
function wimpel(b: Bau, x: number, y: number, l: number, h: number, nach: number): void {
  const P = (u: number, v: number): [number, number] => [x + u * l * nach, y + v * h + Math.sin(u * 5.2) * h * 0.13], farbe = (X: number, Y: number): RGB => {
    const u = ((X - x) * nach) / l, falte = 0.78 + 0.34 * Math.sin(u * 9 + 0.6) + 0.14 * (fbm(X / 4, Y / 2, 2, 5) - 0.5);
    return mix3(TUCH, ROT, klemme((Math.abs((Y - y - Math.sin(u * 5.2) * h * 0.13) / h) - 0.24) * 9)).map((c) => c * falte) as RGB;
  };
  b.form(kurve([[...P(0, -0.5), 1], P(0.35, -0.47), P(0.7, -0.42), [...P(1, -0.44), 1], [...P(0.8, 0), 1], [...P(1, 0.42), 1], P(0.7, 0.42), P(0.35, 0.47), [...P(0, 0.5), 1]]), { f: farbe, rund: 2, ao: 0.4, aoR: 3 });
}

/** Seil mit kleinen Fähnchen, abwechselnd rot und hell. */
function absperrung(b: Bau, [von, nach]: readonly [Ort, Ort]): void {
  const n = Math.max(3, Math.round(Math.abs(nach[0] - von[0]) / 26)), t = 15;
  for (const [x, y] of [von, nach]) balken(b, [x, 8], [x + (hash2(x, 1) - 0.5) * 4, y - 5], 2.6, { seed: Math.round(x), rund: 0.8 });
  seil(b, von, nach, t, 1.1);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = von[0] + (nach[0] - von[0]) * u, y = von[1] + (nach[1] - von[1]) * u + t * (1 - (2 * u - 1) ** 2), s = (hash2(i, 4) - 0.5) * 3, f = i % 2 ? TUCH : ROT;
    b.form([[x - 8, y - 0.4], [x + 8, y - 0.4], [x + s, y + 18]], { f: (X, Y) => f.map((c) => c * (0.72 + 0.5 * fbm(X / 3, Y / 5, 2, i))) as RGB, rund: 1.2, ao: 0.4, aoR: 2 });
  }
}

/** Das Zeichen als eigenes Bild samt Merkpunkt `laterne`. */
export function markierung(z: Zeichen, breit: number, hoch: number): { e: Ebenen; punkte: Record<string, [number, number]> } {
  const b = new Bau(breit, hoch, 14, 3), [x, y] = z.mast, oben = y - z.hoch, lx = x + 25 * z.nach, ly = oben + 48;
  kreuz(b, z.kreuz, z.gross);
  balken(b, [x, y], [x + 1.5 * z.nach, oben], 4.4, { seed: 91, rund: 0.7 });
  wimpel(b, x - 2 * z.nach, oben + 11, 52, 21, -z.nach);
  balken(b, [x - 7 * z.nach, oben + 24], [x + 33 * z.nach, oben + 21], 3, { seed: 92, rund: 0.7 });
  bund(b, [x + 1, oben + 24], 5, 2, 93);
  b.strich([[lx, oben + 22, 1], [lx, ly - 24, 1]], [0.2, 0.17, 0.14]);
  laterne(b, lx, ly, 1.25);
  b.merke('laterne', lx, ly);
  absperrung(b, z.seil);
  const e = b.fertig(), g = new Glut(e);
  g.schein(lx, ly, 74, LICHT, 0.34, 2).schein(lx, ly, 26, [1, 0.82, 0.5], 0.4, 1.8);
  e.glut = g.bild;
  return { e, punkte: b.punkte };
}

