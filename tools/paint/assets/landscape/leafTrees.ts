// Freistehende Laubbäume für Lichtungen, Art „laub“: dunkler Stamm mit Ästen, darüber Laubwolken mit Lücken für den Himmel.
// Form entsteht auf drei Ebenen: Blatt im Ballen, Ballen in der Wolke, Wolke in der Krone; jede neigt die Normalen ein Stück.
// Dazu je Baum ein zweites Bild `…-stamm` (Art „stamm“, gleicher Fußpunkt): nur das sichtbare Holz, darüber gezeichnet wird es braun.
import { klemme, rausch, zufall, type Ebenen, type Stueck } from '../../core';
import { holz, rohr, type Knoten, type Rindenwert } from './bark';
import { ruhend } from './common';
import { ballen, lichtpunkte, zweig } from './foliage';
import { pm, Tonbild } from './toneImage';

/** Laubwolke als Anteil der Baumhöhe: Lage neben dem Stamm, Höhe über dem Boden, Halbmesser. */
type Wolke = [number, number, number];
/** Höhe, Stammbreite, Versatz der Spitze, Höhe der Gabel (Anteil), Blattgröße. */
export interface Baum { h: number; stamm: number; neigung: number; gabel: number; blatt: number; seed: number; wolken: Wolke[] }

/** Dunkles Holz in der Farbreihe des Laubs. */
const holzlaub: Rindenwert = (ton, nx, hoch) => [klemme(ton * 0.6), pm(nx * 0.5), pm(-hoch * 0.3)];

/** Stamm mit leichtem Schwung, unten in Wurzeln auslaufend. */
function stammzug(b: Tonbild, q: Baum, fx: number, fy: number, f: Rindenwert): Knoten[] {
  const p: Knoten[] = [], r = zufall(q.seed + 3), n = 14, hoch = q.h * (q.gabel + 0.16), schwung = (r() - 0.5) * q.stamm * 1.1;
  for (let i = 0; i <= n; i++) {
    const t = i / n, unten = Math.exp((-t * hoch) / (q.stamm * 0.42));
    p.push([fx + q.neigung * t * t + Math.sin(t * 3.6) * schwung, fy + 3 - hoch * t, (q.stamm / 2) * (1 - 0.42 * t) + q.stamm * 0.34 * unten]);
  }
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, l = q.stamm * (0.5 + r() * 0.8), w: Knoten[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      w.push([fx + s * (q.stamm * 0.36 + l * t), fy + 3 - q.stamm * 0.24 * (1 - t) ** 2 + Math.sin(t * 5 + i) * 1.6 + t * 4 * r(), q.stamm * 0.12 * (1 - t) ** 0.7 + 0.6]);
    }
    rohr(b, w, 0.18, q.seed + i, f);
  }
  rohr(b, p, 0.22, q.seed, f);
  boden(b, fy, q.seed);
  return p;
}

/** Ast von der Gabel in eine Laubwolke, erst steil, dann ausladend. */
function geaest(b: Tonbild, von: Knoten, nach: [number, number], dick: number, seed: number, f: Rindenwert): void {
  const p: Knoten[] = [], r = zufall(seed), n = 10;
  for (let i = 0; i <= n; i++) {
    const t = i / n, quer = t ** 1.35, hoch = t ** 0.8;
    p.push([von[0] + (nach[0] - von[0]) * quer + (r() - 0.5) * dick * 0.8, von[1] + (nach[1] - von[1]) * hoch, dick * (1 - 0.72 * t) + 0.7]);
  }
  rohr(b, p, 0.2, seed, f);
  for (let k = 0; k < 2; k++) {
    const i = 5 + Math.floor(r() * 4), [ax, ay, aw] = p[i], w = Math.atan2(ay - p[i - 1][1], ax - p[i - 1][0]) + (nach[0] > von[0] ? -1 : 1) * (0.3 + r() * 0.5), l = dick * (4 + r() * 4);
    rohr(b, [[ax, ay, aw * 0.55], [ax + Math.cos(w) * l * 0.5, ay + Math.sin(w) * l * 0.5, aw * 0.4], [ax + Math.cos(w) * l * 0.95, ay + Math.sin(w) * l * 1.1, 0.4]], 0.18, seed + k + 1, f);
  }
}

/** Schneidet den Stamm an der Bodenlinie ab; leicht wellig, dort deckt ihn das Gras. */
function boden(b: Tonbild, fy: number, seed: number): void {
  for (let x = 0; x < b.w; x++) for (let y = Math.floor(fy + 1 + rausch(x / 7, 1, seed) * 5); y < b.h; y++) b.leere(x, y);
}

interface Ballenlage { x: number; y: number; s: number; licht: [number, number] }

/** Ballen einer Laubwolke; `k` = Lage der Wolke in der Krone (-1..1). */
function wolkenballen(x: number, y: number, s: number, k: [number, number], r: () => number): Ballenlage[] {
  const n = 8;
  return Array.from({ length: n }, (_v, i) => {
    const w = i * 2.4 + r() * 1.2, d = Math.sqrt(i / n) * 0.78, ux = Math.cos(w) * d, uy = Math.sin(w) * d * 0.72;
    return { x: x + ux * s * 1.12, y: y + uy * s * 1.12, s: s * (0.6 + r() * 0.18) * (1 - d * 0.2), licht: [k[0] * 0.4 + ux * 0.4, k[1] * 0.35 + uy * 0.4 - 0.06] };
  });
}

/** Bildgröße und Fußpunkt eines Baums. */
function rahmen(q: Baum): { w: number; h: number; fx: number; fy: number } {
  const weit = Math.ceil(Math.max(...q.wolken.map(([x, , s]) => Math.abs(x) + s * 1.5)) * q.h + 40), h = Math.ceil(q.h * 1.16) + 40;
  return { w: weit * 2, h, fx: weit, fy: h - 14 };
}

/** Stamm und Äste; `f` bestimmt die Kanalwerte des Holzes. */
function geruest(q: Baum, f: Rindenwert): Tonbild {
  const { w, h, fx, fy } = rahmen(q), b = new Tonbild(w, h), stamm = stammzug(b, q, fx, fy, f);
  q.wolken.forEach(([u, v, s], i) => geaest(b, stamm[9 + (i % 5)], [fx + u * q.h, fy - v * q.h + s * q.h * 0.3], q.stamm * (0.12 + s * 0.7), q.seed + i * 11, f));
  return b;
}

/** Laub ohne Holz auf den Malgrund `b`. */
function laubwerk(b: Tonbild, q: Baum): Tonbild {
  const { fx, fy } = rahmen(q), r = zufall(q.seed), mitte = q.wolken.reduce((s, w) => s + w[1], 0) / q.wolken.length, breit = Math.max(...q.wolken.map((w) => Math.abs(w[0])));
  const lagen = q.wolken.flatMap(([u, v, s], i) => {
    const x = fx + u * q.h, y = fy - v * q.h, k: [number, number] = [u / breit, (mitte - v) / 0.3];
    for (let z = 0; z < 3; z++) {
      const w = Math.atan2(k[1], k[0]) + (r() - 0.5) * 2.4;
      zweig(b, x + Math.cos(w) * s * q.h * 0.75, y + Math.sin(w) * s * q.h * 0.55, w, s * q.h * (0.35 + r() * 0.3), q.blatt * 1.1, q.seed + i * 7 + z);
    }
    return wolkenballen(x, y, s * q.h, k, r);
  });
  for (const k of lagen.sort((p, s) => s.y - p.y)) {
    ballen(b, [k.x, k.y, k.s * 1.3, k.s * 0.86], Math.round((k.s * k.s * 0.42) / (q.blatt / 5) ** 1.5), q.blatt, q.seed + Math.floor(k.x * 3 + k.y), { hell: 0.94 + 0.14 * r(), haengt: 0.45, licht: k.licht });
  }
  return b;
}

/** Ganzer Baum in der Farbreihe des Laubs. */
export function laubbaum(q: Baum): Ebenen {
  const b = laubwerk(geruest(q, holzlaub), q), { fx, fy } = rahmen(q);
  lichtpunkte(b, Math.round((b.w * b.h) / 220), q.blatt, q.seed + 5);
  return { farbe: b.ebene(), fx, fy };
}

/** Nur das Holz, das zwischen dem Laub zu sehen ist, in der Farbreihe der Rinde. */
export function baumholz(q: Baum): Ebenen {
  const { w, h, fx, fy } = rahmen(q), z = geruest(q, holz(0.35)).ebene(), laub = laubwerk(new Tonbild(w, h), q).ton.d;
  for (let i = 0; i < z.d.length; i++) z.d[i] *= 1 - laub[i - (i % 4) + 3];
  return { farbe: z, fx, fy };
}

const BAEUME: Baum[] = [
  // Runde Linde
  { h: 320, stamm: 24, neigung: 10, gabel: 0.3, blatt: 5, seed: 611, wolken: [[0.02, 0.87, 0.13], [-0.18, 0.77, 0.13], [0.21, 0.78, 0.12], [-0.31, 0.6, 0.11], [0.33, 0.61, 0.12], [-0.08, 0.64, 0.13], [0.13, 0.57, 0.12], [-0.21, 0.47, 0.08]] },
  // Alte Eiche, breit ausladend
  { h: 390, stamm: 42, neigung: -12, gabel: 0.22, blatt: 5.4, seed: 612, wolken: [[-0.06, 0.87, 0.12], [-0.26, 0.78, 0.13], [0.17, 0.81, 0.13], [-0.46, 0.62, 0.12], [0.4, 0.66, 0.13], [-0.2, 0.58, 0.11], [0.19, 0.56, 0.12], [0.56, 0.47, 0.085], [-0.58, 0.44, 0.075], [0.01, 0.69, 0.13]] },
  // Hohe Ulme
  { h: 480, stamm: 32, neigung: 14, gabel: 0.3, blatt: 5.4, seed: 613, wolken: [[0.03, 0.91, 0.1], [-0.11, 0.81, 0.11], [0.15, 0.8, 0.1], [-0.2, 0.67, 0.11], [0.22, 0.65, 0.11], [0.01, 0.7, 0.11], [-0.25, 0.5, 0.09], [0.22, 0.47, 0.09], [-0.02, 0.55, 0.11], [0.1, 0.38, 0.06]] },
  // Vom Wind gebeugt
  { h: 270, stamm: 20, neigung: 34, gabel: 0.28, blatt: 4.8, seed: 624, wolken: [[0.17, 0.88, 0.13], [-0.03, 0.79, 0.12], [0.36, 0.76, 0.13], [0.48, 0.58, 0.1], [-0.17, 0.62, 0.1], [0.16, 0.64, 0.14], [0.32, 0.5, 0.08]] },
];

/** Junge Bäume: dünner Stamm, wenige Wolken. */
const JUNG: Baum[] = [
  { h: 150, stamm: 7, neigung: 6, gabel: 0.3, blatt: 4.4, seed: 631, wolken: [[0.03, 0.88, 0.13], [-0.13, 0.75, 0.13], [0.17, 0.73, 0.12], [0.01, 0.62, 0.13], [-0.15, 0.54, 0.09]] },
  { h: 112, stamm: 5.5, neigung: -5, gabel: 0.28, blatt: 4.2, seed: 632, wolken: [[-0.02, 0.86, 0.14], [0.13, 0.7, 0.13], [-0.16, 0.66, 0.13], [0.03, 0.55, 0.12]] },
];

const reihe = (name: string, liste: Baum[]): Stueck[] =>
  liste.flatMap((q, i) => [ruhend(`${name}-${i + 1}`, () => laubbaum(q)), ruhend(`${name}-${i + 1}-stamm`, () => baumholz(q))]);

export const laubbaeume = [...reihe('laubbaum', BAEUME), ...reihe('jungbaum', JUNG)];
