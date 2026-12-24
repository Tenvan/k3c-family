// Flüssiges Eisen als Schleife: Fall über eine Kante, Aufprall, Glutspiegel in der Rinne. Alles Fließende wandert je Umlauf um eine ganze
// Musterlänge oder blendet unterwegs ein und aus, darum hat die Folge keinen Sprung.
import { Bild, fbm, glatt, klemme, mix, rausch, strich, zufall, zug, type RGB } from '../../core';
import { glut } from './common';

/** (x, y) = Kante; dir = Laufrichtung (0 = senkrecht); b = halbe Breite an der Kante; yb = Aufprall. */
export interface Guss { x: number; y: number; yb: number; dir: number; b: number; seed: number }
interface Faden { s: number; sw: number; ph: number; bis: number; riss: number }

/** Lage, Breite und Muster eines Falls. */
function lauf(g: Guss) {
  const h = g.yb - g.y, wurf = g.b * 1.5;
  return {
    h,
    mitte: (t: number) => g.x + g.dir * wurf * Math.sqrt(t) * (1.15 - 0.15 * t) + (fbm(t * 3, g.seed, 2, g.seed) - 0.5) * g.b * 0.9 * t,
    halb: (t: number) => g.b * (1 - 0.42 * glatt(0, 0.22, t) + 0.5 * glatt(0.35, 1, t)),
  };
}

/** Ein Faden vom Rinnenende über die Kante bis hinab; das Muster darauf fließt mit `phase`. */
function faden(z: Bild, g: Guss, q: Faden, phase: number, f: (t: number, n: number) => RGB): void {
  const { h, mitte, halb } = lauf(g), p: [number, number, number][] = [], n = 34, an = 0.35 + fbm(q.ph * 3, q.s * 4, 2, 9) * 1.1;
  const muster = (t: number) => rausch(t * 7 - phase * 3 + 21, q.ph * 13, g.seed + 3, 3);
  for (let i = 0; g.dir && i < 4; i++) p.push([g.x - g.dir * (4 - i) * g.b * an * 0.6, g.y + (q.s - 0.2) * 1.6 + (3 - i) * 0.35, 0.2 + Math.min(q.sw, 2.2) * (i / 3)]);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) ** 1.35 * q.bis, dick = q.sw * (1 - 0.62 * t) * (1 - q.riss * glatt(0.35, 0.95, t) * glatt(0.42, 0.6, muster(t))) * (t > q.bis - 0.08 ? 0.5 : 1);
    p.push([mitte(t) + q.s * halb(t) * (g.dir ? 0.35 + 0.65 * glatt(0, 0.12, t) : 1) + (fbm(t * 6 + q.ph * 5, q.ph * 3, 2, 7) - 0.5) * g.b * (0.3 + 1.1 * t), g.y + t * h + (g.dir ? q.s * g.dir * -2 : 0), Math.max(0.12, dick)]);
  }
  const vor = g.dir ? 4 : 0;
  zug(z, p, (u) => {
    const t = klemme((u * (p.length - 1) - vor) / n);
    return f(t, muster(t) - 0.5);
  }, 0.82);
}

/** Lagen vom kühlen Rand bis zum weißen Kern: Streuung, Breite, Länge, Ton oben und Abfall. */
const LAGEN = [
  { zahl: 1, weit: 1.02, sw: [0.16, 0.2], bis: [0.72, 0.3], ton: 0.3, fall: -0.02, riss: 1 }, { zahl: 1, weit: 0.8, sw: [0.14, 0.16], bis: [0.7, 0.3], ton: 0.6, fall: 0.1, riss: 0.9 },
  { zahl: 0.8, weit: 0.55, sw: [0.07, 0.11], bis: [0.5, 0.5], ton: 0.84, fall: 0.14, riss: 0.8 }, { zahl: 0.45, weit: 0.32, sw: [0.05, 0.08], bis: [0.34, 0.4], ton: 1, fall: 0.2, riss: 0.6 },
];

/** Zäher Fall: im Bogen über die Kante, oben dick mit treibender Kruste, unten in Fäden und Tropfen zerfallend. */
export function guss(z: Bild, g: Guss, phase: number): void {
  const r = zufall(g.seed), { h, mitte, halb } = lauf(g), N = Math.round(9 + g.b * 0.7);
  for (const q of LAGEN) for (let i = 0; i < N * q.zahl; i++) {
    faden(z, g, { s: (r() * 2 - 1) * q.weit, sw: Math.min(4, g.b * (q.sw[0] + q.sw[1] * r())), ph: r() * 9, bis: q.bis[0] + r() * q.bis[1], riss: q.riss }, phase, (t, n) => glut(q.ton - q.fall * t + n * (q.riss === 1 ? 0.1 : 0.34)));
  }
  // Kruste treibt mit und reißt nach unten auf; jede Scholle blendet auf ihrem Stück ein und aus
  for (let i = 0; i < 16 + h / 5; i++) {
    const u = (r() + phase) % 1, t = klemme(r() ** 1.5 * 0.6 + u * 0.24), s = r() < 0.75 ? Math.sign(r() - 0.5) * (0.5 + 0.55 * r()) : r() * 1.2 - 0.6, [r1, r2, r3, r4] = [r(), r(), r(), r()];
    strich(z, mitte(t) + s * halb(t), g.y + t * h, 1.57 - g.dir * 0.5 * (1 - glatt(0, 0.2, t)) + (r1 - 0.5) * 0.2, (6 + 17 * r2) * (0.4 + g.b / 26), 0.5 + g.b * 0.05 * r3 * (1.4 - t), glut(0.07 + 0.24 * r4), 0.75 * Math.sin(Math.PI * u) ** 0.6, i, { form: 1, sperre: true });
  }
  for (let i = 0; i < 12 + g.b * 1.8; i++) {
    const u = (r() + phase) % 1, t = 0.36 + 0.5 * r() ** 0.7 + 0.16 * u, s = (r() * 2 - 1) * (0.9 + 0.9 * t), q = 0.7 + r() ** 2 * g.b * 0.12, l = 1.6 + r() * 2, c = 0.62 + 0.36 * r();
    if (t < 1) strich(z, mitte(t) + s * halb(t), g.y + t * h, 1.57, q * l, q, glut(c), 0.95 * Math.sin(Math.PI * u) ** 0.5, i, { form: 2, var: 0 });
  }
  aufprall(z, mitte(1), g.yb, g.b * 1.5, g.seed, phase);
}

/** Wo der Fall aufschlägt: helle Striche und Spritzer, die nach außen fliegen. */
function aufprall(z: Bild, x: number, y: number, b: number, seed: number, phase: number): void {
  const r = zufall(seed + 9);
  for (let i = 0; i < 26 + b * 2; i++) {
    const s = r() + r() - 1, d = Math.abs(s), u = (r() + phase) % 1;
    strich(z, x + s * b * (1.7 + 0.8 * u), y - 2 + r() * 7, 0, (3 + 9 * r()) * (0.5 + b / 26), 0.8 + r() * 1.2, glut(0.95 - 0.3 * d), 0.8 * (1 - d * 0.5) * Math.sin(Math.PI * u), i, { form: 1 });
  }
  for (let i = 0; i < 14 + b * 1.6; i++) {
    const w = -1.57 + (r() - 0.5) * 2.1, u = (r() + phase) % 1, d = (0.15 + u * (0.5 + r())) * b, l = 1.4 + r() * 2, br = 0.7 + r() * 0.8, c = 0.6 + 0.4 * r();
    strich(z, x + Math.cos(w) * d, y + Math.sin(w) * d + u * u * b * 0.3, w, l, br, glut(c), 0.9 * (1 - u) ** 0.6, i, { form: 2, var: 0 });
  }
}

/** Glutspiegel in der Rinne: wechselnd dick, mit Krustenschollen und Tropfen über den Rand. */
export function rinnenglut(z: Bild, x0: number, x1: number, y: number, seed: number): void {
  const a = Math.min(x0, x1), c = Math.max(x0, x1), r = zufall(seed);
  for (let i = 0; i < (c - a) * 0.9; i++) {
    const x = mix(a, c, r()), n = fbm(x / 19, seed, 3, 4), kruste = fbm(x / 11 + 40, seed, 2, 5) > 0.58;
    strich(z, x, y - 0.6 - r() * (1 + 3.4 * n), (r() - 0.5) * 0.1, 2.5 + r() * 7, 0.6 + r() * 1.1, glut(kruste ? 0.12 + r() * 0.2 : 0.55 + n * 0.55 + r() * 0.15), 0.8, i, { form: 1 });
  }
  for (let i = 0; i < (c - a) / 26; i++) {
    const x = mix(a, c, r()), l = 3 + r() ** 2 * 15;
    zug(z, [[x, y - 1, 1.5], [x + 0.5, y + l * 0.6, 0.7], [x, y + l, 1]], (t) => glut(0.75 - 0.35 * t), 0.9);
  }
}
