// Rahmen ganz vorn (Art „vorn“, dunkel und leicht unscharf) und der schwebende Lichtstaub.
import { Bild, hash2, klemme, mix3, ringfbm, strich, weich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { BREITE, familie, Grund, HALB, ruhend } from './common';
import { LICHT, schein } from './glow';
import { p, prismen, type Malweise, type Prisma } from './prism';

/** Maße im halben Maßstab; der Fuß liegt unter dem Bildrand. */
const M: Malweise = { l: 20, br: 2.6, saum: 0.9, hell: 0.95, dritte: 0, durch: 0 };
const unten: Prisma[][] = [
  [p(-60, 26, 225, 50, 0.2, 501), p(-6, 26, 150, 36, 0.42, 502), p(-96, 26, 120, 30, -0.06, 503), p(44, 26, 84, 22, 0.62, 504), p(-130, 26, 66, 18, -0.34, 505)],
  [p(56, 26, 240, 52, -0.24, 506), p(6, 26, 160, 36, -0.46, 507), p(96, 26, 118, 28, 0.04, 508), p(-40, 26, 80, 21, -0.66, 509), p(126, 26, 60, 17, 0.3, 510)],
  [p(-20, 26, 120, 32, -0.34, 521), p(18, 26, 160, 38, 0.18, 522), p(60, 26, 84, 22, 0.5, 523), p(-60, 26, 58, 17, -0.6, 524)],
  [p(0, 26, 190, 46, 0.12, 525), p(-48, 26, 130, 32, -0.3, 526), p(46, 26, 104, 27, 0.44, 527), p(-88, 26, 62, 18, -0.56, 528)],
].map((l) => l.map((q) => ({ ...q, zu: 0.62 })));
const oben: Prisma[][] = [
  [p(20, -25, 165, 48, 0.16, 511), p(-28, -25, 110, 35, -0.1, 512), p(-66, -25, 65, 24, -0.3, 513), p(58, -25, 210, 55, -0.06, 514)],
  [p(-30, -25, 170, 48, -0.14, 531), p(16, -25, 120, 36, 0.12, 532), p(52, -25, 70, 23, 0.32, 533), p(-74, -25, 230, 55, 0.05, 534)],
  [p(0, -25, 100, 38, 0.12, 535), p(-40, -25, 60, 23, -0.2, 536), p(40, -25, 74, 26, 0.3, 537)],
].map((l) => l.map((q) => ({ ...q, hang: true, zu: 0.7 })));

/** Dunkle Kristalle: Der Ton bleibt tief, nur Kanten schimmern. */
function rahmen(liste: readonly Prisma[]): Ebenen {
  const weit = (q: Prisma) => q.h * Math.abs(Math.sin(q.n)) + q.b * 0.6 + 8, x0 = Math.floor(Math.min(...liste.map((q) => q.x - weit(q)))), x1 = Math.ceil(Math.max(...liste.map((q) => q.x + weit(q)))), haengt = liste[0].hang, h = Math.max(...liste.map((q) => q.h));
  const z = new Grund(x1 - x0, Math.ceil(h + 24), x0, haengt ? -16 : Math.floor(18 - h - 22));
  prismen(z, liste, M);
  for (let i = 0; i < z.ton.d.length; i += 4) {
    const a = z.ton.d[i + 3], t = a > 0 ? z.ton.d[i] / a : 0;
    [z.ton.d[i], z.ton.d[i + 1], z.ton.d[i + 2]] = [klemme(t * 1.1 - 0.06) * a, 0, 0];
  }
  return { farbe: weich(z.ton, 1), fx: -x0, fy: -z.oy };
}

/** Lichtstaub über die ganze Halle: Nester kleiner Punkte, wenige große mit Hof. Halber Maßstab, volle Farbe, wird addiert. */
const STAUBHOCH = 580;
function staub(zahl: number, gross: number, seed: number): Ebenen {
  const w = BREITE / 2, h = STAUBHOCH / 2, b = new Bild(w, h), r = zufall(seed), licht = new Bild(w, h);
  for (let i = 0; i < zahl; i++) {
    const x = 8 + r() * (w - 16), y = 8 + r() * (h - 16), nah = r(), u = r(), a = r(), k = 0.2 + 0.5 * r() ** 1.5;
    if (ringfbm(x * 2, y * 2, BREITE, 170, 130, 3, seed + 3) < 0.44 + a * 0.14) continue;
    const f: RGB = u < 0.1 ? LICHT.gruen : u < 0.18 ? mix3(LICHT.rosa, LICHT.staub, 0.3) : LICHT.staub, s = 0.42 + nah ** 5 * gross;
    strich(licht, x, y, hash2(i, 1) * 3, s, s * 0.9, f, k, i, { form: 2, var: 0 });
    if (nah > 0.93) schein(licht, x, y, 3 + (nah - 0.93) * 60, f, 0.4);
  }
  for (let i = 0; i < b.d.length; i += 4) {
    for (let c = 0; c < 3; c++) b.d[i + c] = klemme(licht.d[i + c]);
    b.d[i + 3] = Math.max(b.d[i], b.d[i + 1], b.d[i + 2]);
  }
  return { farbe: b, fx: 0, fy: h };
}

const halb = { masstab: HALB };
export const vorn: Stueck[] = [...familie('vorn-unten', unten, rahmen, halb), ...familie('vorn-oben', oben, rahmen, halb), ruhend('staub', () => staub(900, 1.2, 15), { ...halb, ring: true })];
