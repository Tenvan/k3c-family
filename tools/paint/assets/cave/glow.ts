// Leuchtpilze: volle Farbe (Art „farbe“), denn sie leuchten selbst; der Lichthof liegt auf dem Glutblatt und wird addiert.
import { Bild, hex, klemme, mix3, rausch, strich, zufall, zug, type Ebenen, type RGB } from '../../core';
import { familie } from './common';

const TON = hex('#4fe3d2'), DUNKEL: RGB = [TON[0] * 0.16, TON[1] * 0.34, TON[2] * 0.4], HELL = mix3(TON, [0.92, 1, 0.95], 0.62);

/** Weicher Schein um eine Stelle. */
function schein(g: Bild, x: number, y: number, r: number, k: number): void {
  for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(g.h, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(g.w, x + r); i++) {
    const a = k * (1 - klemme(Math.hypot(i + 0.5 - x, (j + 0.5 - y) * 1.15) / r)) ** 2.3, n = (j * g.w + i) * 4;
    for (let c = 0; c < 3; c++) g.d[n + c] = Math.min(1, g.d[n + c] + TON[c] * a);
    g.d[n + 3] = Math.min(1, g.d[n + 3] + a);
  }
}

/** Ein Pilz: heller Stiel, gewölbter Hut mit leuchtendem Saum. */
function pilz(b: Bild, g: Bild, x: number, y: number, h: number, neig: number, seed: number): void {
  const X = x + neig, Y = y - h, breit = h * (0.42 + 0.16 * zufall(seed)());
  schein(g, X, Y + breit * 0.4, h * 2 + 14, 0.34);
  schein(g, X, Y + breit * 0.4, h * 0.8 + 4, 0.3);
  zug(b, [[x, y + 1, h * 0.085 + 0.5], [x + neig * 0.35, y - h * 0.5, h * 0.06 + 0.4], [X, Y + breit * 0.3, h * 0.075 + 0.4]], (t) => mix3(DUNKEL, HELL, 0.25 + 0.6 * t));
  strich(b, X, Y + breit * 0.34, 0, breit * 0.86, Math.max(0.7, breit * 0.2), HELL, 0.95, seed, { form: 1, var: 0.05 });
  for (let j = Math.floor(-breit * 0.85); j <= breit * 0.34; j++) for (let i = Math.floor(-breit - 1); i <= breit + 1; i++) {
    const v = (j - breit * 0.34) / (breit * 1.12), halb = breit * Math.sqrt(klemme(1 - v * v)) ** 0.8, a = klemme(halb - Math.abs(i) + 0.5);
    if (a <= 0) continue;
    const t = klemme(0.24 + 0.62 * klemme(1 + v) ** 1.7 + (0.12 * i) / (halb + 0.5) + (rausch(i / 1.6 + seed, j / 1.6, 3) - 0.5) * 0.2);
    b.punkt(X + i, Y + j, t < 0.5 ? mix3(DUNKEL, TON, t * 2) : mix3(TON, HELL, (t - 0.5) * 1.6), a);
  }
}

/** Gruppe: höchster Pilz, Zahl, Zufall. */
type Gruppe = readonly [hoch: number, zahl: number, seed: number];

function gruppe([hoch, zahl, seed]: Gruppe): Ebenen {
  const r = zufall(seed), hof = Math.ceil(hoch * 2 + 16), breit = hoch * 1.05 * Math.max(1, zahl / 4), w = Math.ceil(breit * 2 + hoch * 1.2 + hof * 2), h = hoch + hof * 2, b = new Bild(w, Math.ceil(h)), g = new Bild(w, Math.ceil(h)), fy = hoch * 1.1 + hof;
  for (let i = 0; i < zahl; i++) {
    const s = zahl > 1 ? (i / (zahl - 1)) * 2 - 1 : 0, l = hoch * (0.42 + 0.66 * r()) * (1 - 0.35 * Math.abs(s));
    pilz(b, g, w / 2 + s * breit + (r() - 0.5) * 7, fy + r() * 4, l, s * l * 0.3, seed * 7 + i);
  }
  return { farbe: b, glut: g, fx: w / 2, fy };
}

const GRUPPEN: Gruppe[] = [[18, 4, 31], [12, 3, 42], [21, 5, 53], [9, 3, 64], [16, 6, 75]];
export const pilze = familie('leuchtpilz', GRUPPEN, gruppe);
