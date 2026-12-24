// Zierformen der Titelschrift: Versalien mit geschwungenen Anstrichen, wehenden Balken und längeren Ausläufen, dazu ein y mit
// weitem Schweif. Alles Übrige kommt unverändert aus upper.ts und lower.ts, nur mit kräftigerer Feder.

import { head, oval, serif, stem, type Drawing, type Kit } from '../kit';
import type { Stroke } from '../nib';
import { bar, CAP, high, low, MID, post, tickDown, tickUp, topBar, UPPER } from './upper';

/** Geschwungener Anstrich links oben an einem Stamm, statt einer Serife. */
const entry = (k: Kit, x: number, reach = 118): Stroke => ({
  d: `M ${x - reach} ${k.c - 66} C ${x - reach + 6} ${k.c - 16} ${x - reach + 44} ${k.c + 8} ${x - 34} ${k.c + 2} L ${x + 4} ${k.c - 6}`,
  w: [0.5, 0.74, 0.9],
});

/** Ausschwung rechts oben an einem schrägen Arm. */
const wave = (k: Kit, x: number, reach = 96): Stroke => ({
  d: `M ${x - 6} ${k.c - 8} C ${x + 14} ${k.c + 14} ${x + 44} ${k.c + 14} ${x + reach} ${k.c - 22}`, w: [0.9, 0.7, 0.45],
});

/** Wehender Balken an der Versalhöhe: links hängend, rechts steigend. */
const banner = (k: Kit, from: number, to: number): Stroke => {
  const len = to - from;
  return {
    d: `M ${from} ${k.c - 92} C ${from + 4} ${k.c - 18} ${from + 40} ${k.c + 6} ${from + 104} ${k.c + 2}`
      + ` C ${from + len * 0.5} ${k.c - 6} ${from + len * 0.62} ${k.c - 14} ${to - 86} ${k.c - 6} Q ${to - 30} ${k.c + 4} ${to} ${k.c + 44}`,
    w: [0.42, 0.94, 0.94, 0.94, 0.5],
  };
};

/** Fußbalken, der rechts nach oben ausschwingt. */
const keel = (k: Kit, from: number, to: number): Stroke => ({
  d: `M ${from} ${k.half(0.88)} L ${to - 110} ${k.half(0.88)} C ${to - 56} ${k.half(0.88)} ${to - 14} ${k.b + 26} ${to + 6} ${k.b + 104}`,
  w: [0.88, 0.88, 0.9, 0.4],
});

/** Bein von R und K mit langem Auslauf knapp unter der Grundlinie. */
const leg = (k: Kit, x: number, y: number): Stroke => ({
  d: `M ${x} ${y} C ${x + 70} ${y - 86} ${x + 118} ${k.b + 72} ${x + 190} ${k.b + 6}`
    + ` C ${x + 236} ${k.b - 36} ${x + 292} ${k.b - 34} ${x + 336} ${k.b + 14}`,
  w: [1, 1, 1, 0.55],
});

export const TITLE: Record<string, Drawing> = {
  A: (k) => [
    { d: `M 214 ${k.c + 6} L 430 ${k.b}` }, { d: `M 226 ${k.c - 20} L 0 ${k.b}` }, bar(84, 330, 206),
    { d: `M 66 ${k.c - 52} C 76 ${k.c + 4} 134 ${k.c + 28} 214 ${k.c + 6}`, w: [0.45, 0.8, 0.95] }, low(k, 0, 66, 62), low(k, 430, 66, 72),
  ],
  B: (k) => [entry(k, 0), ...UPPER.B(k)],
  D: (k) => [entry(k, 0), ...UPPER.D(k)],
  E: (k) => [post(k, 0), entry(k, 0), topBar(k, 0, 270), bar(0, 232, MID), keel(k, -66, 310), tickDown(k, 280, 134, CAP, 6)],
  F: (k) => [post(k, 0), banner(k, -140, 330), bar(0, 226, MID - 14), low(k, 0, 66, 88)],
  H: (k) => [post(k, 0), post(k, 396), entry(k, 0), bar(0, 396, MID), low(k, 0), low(k, 396), high(k, 396)],
  I: (k) => [post(k, 0), low(k, 0, 78, 82), entry(k, 0), serif(k, 0, 66, CAP, 'oben')],
  K: (k) => [
    post(k, 0), low(k, 0), entry(k, 0), { d: `M 330 ${k.c} L 14 ${MID - 48}`, w: 0.96 }, leg(k, 112, MID + 40), wave(k, 330, 80),
  ],
  L: (k) => [post(k, 0), entry(k, 0), serif(k, 0, 62, CAP, 'oben'), keel(k, -66, 312)],
  M: (k) => [
    ...UPPER.M(k).slice(0, 6), entry(k, 44, 124), serif(k, 472, 556, CAP, 'oben'),
  ],
  N: (k) => [
    { d: `M 0 ${k.c} L 0 ${k.b}`, w: 0.9 }, { d: `M 0 ${k.c} L 408 ${k.b - 4}` }, { d: `M 408 ${k.c - 6} L 408 ${k.b - 4}`, w: 0.9 },
    low(k, 0, 62, 62), entry(k, 0, 130), { d: `M 408 ${k.c - 6} C 418 ${k.c + 10} 452 ${k.c + 18} 506 ${k.c - 18}`, w: [0.9, 0.7, 0.45] },
  ],
  P: (k) => [entry(k, 0), ...UPPER.P(k)],
  Q: (k) => [
    oval(258, CAP / 2, 258, (k.co - k.bo) / 2),
    { d: `M 250 ${k.b + 90} C 330 ${k.b + 40} 410 -58 556 -84 C 610 -92 650 -76 684 -40`, w: [0.9, 1, 1, 0.5] },
  ],
  R: (k) => [entry(k, 0), ...UPPER.R(k).slice(0, 4), leg(k, 138, MID - 14)],
  S: (k) => [...UPPER.S(k).slice(0, 1), tickDown(k, 308, 164, CAP + 12, 7), tickUp(k, -12, 164, -7)],
  T: (k) => [post(k, 0), banner(k, -254, 262), low(k, 0, 78, 82)],
  U: (k) => [...UPPER.U(k).slice(0, 2), entry(k, 0), high(k, 380, 62, 54)],
  V: (k) => [{ d: `M 0 ${k.c} L 214 ${k.b}` }, { d: `M 408 ${k.c - 6} L 214 ${k.b}`, w: 0.92 }, entry(k, 0, 124), wave(k, 408)],
  W: (k) => [...UPPER.W(k).slice(0, 4), entry(k, 0, 124), high(k, 304, 62, 50), wave(k, 660)],
  X: (k) => [...UPPER.X(k).slice(0, 2), entry(k, 10, 116), wave(k, 372, 84), low(k, 0, 60, 58), low(k, 390, 60, 70)],
  Y: (k) => [
    { d: `M 0 ${k.c} L 192 ${MID - 28}` }, { d: `M 376 ${k.c - 6} L 192 ${MID - 28}`, w: 0.94 }, stem(192, MID - 28, k.b + 10),
    entry(k, 0, 124), wave(k, 376), low(k, 192, 78, 82),
  ],
  Z: (k) => [
    banner(k, -30, 392), { d: `M 330 ${k.c - 8} L 0 ${k.b}`, a: [24, 8, 24] }, keel(k, 0, 384),
  ],
  y: (k) => [
    head(0, k.t), { d: `M 0 ${k.t} L 142 ${k.b + 16}` },
    { d: `M 276 ${k.t} L 128 ${k.b - 66} C 92 ${k.d + 40} 44 ${k.d - 4} -34 ${k.d - 4}`
      + ` C -92 ${k.d - 4} -128 ${k.d + 22} -146 ${k.d + 62}`, w: [0.96, 0.96, 1, 0.5] },
  ],
};
