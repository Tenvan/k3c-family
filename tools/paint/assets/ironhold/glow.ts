// Licht, das addiert wird: Scheine, Lichtbahnen aus dem Ofen, Funken, Dampf und Rauch.
import { Bild, fbm, glatt, klemme, mix3, strich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { bewegt, GL, glut, HALB, ruhend } from './common';

/** Weicher Lichthof, wird auf Schwarz addiert; (rx, ry) = Halbmesser. */
export function schein(z: Bild, x: number, y: number, [rx, ry]: readonly [number, number], f: RGB, k: number): void {
  for (let j = Math.max(0, Math.floor(y - ry)); j < Math.min(z.h, y + ry); j++) for (let i = Math.max(0, Math.floor(x - rx)); i < Math.min(z.w, x + rx); i++) {
    const d = Math.hypot((i + 0.5 - x) / rx, (j + 0.5 - y) / ry);
    if (d >= 1) continue;
    const q = (j * z.w + i) * 4, a = (1 - d) ** 2.4 * k;
    for (let c = 0; c < 3; c++) z.d[q + c] = Math.min(1, z.d[q + c] + f[c] * a);
    z.d[q + 3] = Math.min(1, z.d[q + 3] + a);
  }
}

/** Eine Lichtbahn: Richtung und halbe Breite in Grad (0 = rechts, -90 = oben), Stärke, Reichweite in Punkten. */
interface Bahn { w: number; b: number; k: number; r: number }
const BAHNEN: Bahn[] = [
  { w: -171, b: 3.4, k: 0.8, r: 1150 }, { w: -160, b: 6.5, k: 1, r: 980 }, { w: -146, b: 2.6, k: 0.75, r: 760 }, { w: -127, b: 8, k: 0.6, r: 520 },
  { w: -66, b: 4.5, k: 0.6, r: 430 }, { w: -38, b: 6, k: 0.8, r: 640 }, { w: -21, b: 4.4, k: 0.9, r: 900 }, { w: -9, b: 2.6, k: 0.7, r: 1080 },
];

/** Stärke der Bahnen an einer Stelle: Richtung in Grad, Abstand. */
function bahnlicht(w: number, d: number): number {
  let s = 0;
  for (const q of BAHNEN) {
    const u = (w - q.w + (fbm(d / 260, q.w, 2, 33) - 0.5) * q.b * 0.35) / q.b;
    if (u <= -1 || u >= 1) continue;
    const weit = q.r * (0.78 + 0.44 * fbm(u * 2.2 + q.w, 3, 2, 35));
    s += q.k * (1 - u * u) ** 1.3 * (0.62 + 0.6 * fbm(u * 3.1 + q.w * 3, d / 900, 2, 37)) * glatt(60, 240, d) * glatt(weit, weit * 0.3, d);
  }
  return s;
}

/** Wenige, verschieden breite Bahnen aus dem Ofenmaul, Art „farbe“ in Weiß; die Tafel gibt die Farbe. Halber Maßstab. */
function bahnen(): Ebenen {
  const w = 1100, h = 330, fx = 570, fy = 285;
  const farbe = new Bild(w, h).fuelle((i, j) => {
    const x = (i - fx) * 2, y = (j - fy) * 2, a = klemme(bahnlicht((Math.atan2(y, x) * 180) / Math.PI, Math.hypot(x, y)) * (0.55 + 0.8 * fbm(x / 80 + 30, y / 60 + 30, 3, 77)) * glatt(fy * 2 + 0, fy * 2 - 90, -y) * glatt(80, 30, y));
    return a > 0.003 ? [1, 1, 1, a] : null;
  });
  return { farbe, fx, fy };
}

/** Aufsteigende Funken: Jeder steigt je Umlauf ein Stück und blendet dabei ein und aus, darum läuft die Folge ohne Sprung um. */
const funken = (breit: number, hoch: number, zahl: number, seed: number) => (bild: number, bilder: number): Ebenen => {
  const b = new Bild(breit / 2, hoch / 2 + 8), r = zufall(seed), weg = hoch * 0.22;
  for (let i = 0; i < zahl; i++) {
    const [r1, r2, r3, r4, r5] = [r(), r(), r(), r(), r()], phase = (r5 + bild / bilder) % 1, h = r1 ** 1.3 * hoch * 0.8 + phase * weg, t = klemme(h / hoch);
    const x = breit / 2 + (r2 - 0.5) * breit * (0.34 + 0.5 * t) + Math.sin(h / 38 + r3 * 9) * (4 + 12 * t), s = 0.4 + r4 ** 3 * 0.8, k = (1 - t * 0.7) * Math.sin(Math.PI * phase) ** 0.7;
    if (r4 > 0.8) schein(b, x / 2, hoch / 2 - h / 2, [5, 5], GL, 0.3 * k);
    strich(b, x / 2, hoch / 2 - h / 2, -1.57 + Math.cos(h / 38 + r3 * 9) * 0.6, s * 2, s, glut(0.95 - 0.35 * t), k, i, { form: 2, var: 0 });
  }
  return { farbe: b, fx: b.w / 2, fy: hoch / 2 };
};

/** Fahne aus Dampf oder Rauch: gefaltetes Rauschen, unten vom Feuer gefärbt, oben kühl; steigt im Umlauf um eine Falte. */
export interface Fahne { h: number; b: number; wind: number; seed: number; deck: number; warm: RGB; kuehl: RGB; licht: RGB }
export function fahne(q: Fahne, phase: number): Ebenen {
  const rand = q.b * 2.4, w = Math.ceil(rand * 2 + Math.abs(q.wind) * q.h), fx = rand + Math.max(0, -q.wind) * q.h, hh = Math.ceil(q.h * 1.06);
  // Zwei Lagen, um eine halbe Periode versetzt und gegenläufig geblendet, damit das Steigen keinen Anfang hat
  const lage = (x: number, y: number, p: number): RGB | null => {
    const u = x - fx + (fbm(x / 34, y / 30 + p * 2, 3, q.seed) - 0.5) * (10 + 60 * klemme(y / q.h)), t = klemme(y / q.h), mi = q.wind * q.h * t ** 1.5 + Math.sin(t * 7 + q.seed) * q.b * 0.42 * t, s = 1 - Math.abs(u - mi) / (q.b * (0.34 + 1.5 * t ** 0.8));
    if (s <= 0) return null;
    const U = (u - mi) / (12 + 16 * t) + 9, V = Math.sqrt(t) * 7.5 - p * 2.6, f = fbm(U, V + 40, 4, q.seed + 5), a = glatt(0, 0.55, s) * glatt(0.3 + 0.08 * t, 0.56 + 0.06 * t, f + 0.1 * (1 - t)) * (1 - t) ** 0.6 * glatt(-0.02, 0.06, t);
    return [klemme(a * q.deck * 1.5, 0, 0.85), klemme(0.5 + (f - fbm(U + 0.3, V + 39.65, 4, q.seed + 5)) * 3.2), t];
  };
  const farbe = new Bild(w, hh).fuelle((x, j) => {
    const y = hh - j, A = lage(x, y, phase), B = lage(x, y, (phase + 0.5) % 1), ga = 1 - Math.abs(2 * phase - 1), a = (A?.[0] ?? 0) * ga + (B?.[0] ?? 0) * (1 - ga);
    if (a < 0.004) return null;
    const li = ((A?.[0] ?? 0) * ga * (A?.[1] ?? 0) + (B?.[0] ?? 0) * (1 - ga) * (B?.[1] ?? 0)) / a, t = klemme(y / q.h), c = mix3(mix3(q.warm, q.kuehl, glatt(0.04, 0.62, t)), q.licht, li * 0.55 * (1 - 0.5 * t));
    return [...mix3(c, [0.1, 0.13, 0.18], (1 - li) * 0.3), a];
  });
  return { farbe, fx, fy: hh };
}

const halb = { masstab: HALB };
export const luft: Stueck[] = [
  ruhend('lichtbahnen', bahnen, halb),
  bewegt('funken-1', 8, 8, funken(420, 480, 130, 15), halb), bewegt('funken-2', 8, 7, funken(240, 380, 50, 16), halb),
];
