// Großbuchstaben nach dem freigegebenen Hauptmenü (Stilprobe S3): Breitfeder-Versalien mit kurzen Serifen, Unzial-Anklang
// in A, M, U und W. Stämme bei x = 0.

import { HEIGHT, oval, serif, stem, type Drawing, type Kit } from '../kit';
import type { Stroke } from '../nib';

export const CAP = HEIGHT.cap;
/** Lage der Querstriche. */
export const MID = 356;

export const low = (k: Kit, x: number, l = 62, r = 66): Stroke => serif(k, x - l, x + r, 0, 'unten');
export const high = (k: Kit, x: number, l = 66, r = 60): Stroke => serif(k, x - l, x + r, CAP, 'oben');
export const bar = (from: number, to: number, y: number, w = 0.8): Stroke => ({ d: `M ${from} ${y} L ${to} ${y}`, w });
/** Querstrich, dessen Tinte genau an der Versalhöhe oder auf der Grundlinie endet. */
export const topBar = (k: Kit, from: number, to: number, w = 0.88): Stroke => bar(from, to, CAP - k.half(w), w);
export const lowBar = (k: Kit, from: number, to: number, w = 0.88): Stroke => bar(from, to, k.half(w), w);
/** Kurzer Abstrich am Ende eines Querstrichs: `len` nach unten ab der Versalhöhe (oder ab `y`), nach oben ab der Grundlinie. */
const TICK = { w: 0.42, a: 14 } as const;
export const tickDown = (k: Kit, x: number, len: number, y: number = CAP, lean = 0): Stroke => {
  const h = k.half(TICK.w, TICK.a);
  return { d: `M ${x} ${y - h} L ${x + lean} ${y - len + h}`, ...TICK };
};
export const tickUp = (k: Kit, x: number, len: number, lean = 0): Stroke => {
  const h = k.half(TICK.w, TICK.a);
  return { d: `M ${x} ${h} L ${x + lean} ${len - h}`, ...TICK };
};
/** Verlauf für Bögen, deren Anfang hinter einem Abstrich verschwindet. */
const THIN_START = [0.5, 1, 1, 1, 1, 1];
/** Stamm mit leichter Taille; die schrägen Enden liegen in den Serifen. */
export const post = (k: Kit, x: number): Stroke => ({ d: `M ${x} ${k.c - 10} L ${x} ${k.b + 10}`, w: [1, 0.94, 1] });

export const UPPER: Record<string, Drawing> = {
  A: (k) => [
    { d: `M 214 ${k.c + 6} L 430 ${k.b}` }, { d: `M 226 ${k.c - 20} L 0 ${k.b}` }, bar(96, 330, 210),
    { d: `M 150 ${k.c - 16} Q 184 ${k.c + 8} 214 ${k.c + 6}`, w: 0.8 }, low(k, 0, 58, 62), low(k, 430, 66, 66),
  ],
  B: (k) => [
    post(k, 0), topBar(k, -62, 120), lowBar(k, -62, 120),
    {
      d: `M 110 ${k.c} C 232 ${k.c} 268 ${k.c - 64} 268 ${k.c - 138} C 268 ${MID + 62} 216 ${MID + 12} 110 ${MID + 12} L 0 ${MID + 12}`,
      w: [1, 1, 0.9],
    },
    { d: `M 110 ${MID + 12} C 250 ${MID + 12} 312 ${MID - 62} 312 ${k.b + 156} C 312 ${k.b + 52} 246 ${k.b} 110 ${k.b}` },
  ],
  C: (k) => [
    {
      d: `M 436 ${k.c - 74} C 400 ${k.c - 18} 344 ${k.co} 276 ${k.co} C 104 ${k.co} 0 ${k.c - 122} 0 ${CAP / 2 - 6}`
        + ` C 0 ${k.b + 120} 100 ${k.bo} 268 ${k.bo} C 344 ${k.bo} 404 ${k.b + 24} 446 ${k.b + 84}`,
      w: THIN_START,
    },
    tickDown(k, 446, 150, CAP + 6, 6),
  ],
  D: (k) => [
    post(k, 0), topBar(k, -62, 130), lowBar(k, -62, 130),
    { d: `M 120 ${k.c} C 336 ${k.c} 452 ${k.c - 118} 452 ${CAP / 2} C 452 ${k.b + 118} 330 ${k.b} 116 ${k.b}` },
  ],
  E: (k) => [
    post(k, 0), topBar(k, -62, 262), bar(0, 226, MID), lowBar(k, -62, 270),
    tickDown(k, 272, 116, CAP, 5), tickUp(k, 294, 118, 6),
  ],
  F: (k) => [
    post(k, 0), topBar(k, -62, 258), bar(0, 220, MID - 14), low(k, 0, 62, 80),
    tickDown(k, 268, 122, CAP, 6),
  ],
  G: (k) => [
    {
      d: `M 432 ${k.c - 74} C 396 ${k.c - 18} 342 ${k.co} 274 ${k.co} C 104 ${k.co} 0 ${k.c - 122} 0 ${CAP / 2 - 6}`
        + ` C 0 ${k.b + 120} 96 ${k.bo} 260 ${k.bo} C 338 ${k.bo} 396 ${k.b + 18} 440 ${k.b + 54}`,
      w: THIN_START,
    },
    tickDown(k, 442, 150, CAP + 6, 6), { d: `M 440 ${MID - 48} L 440 ${k.b + 44}` }, serif(k, 356, 506, MID + 10, 'oben'),
  ],
  H: (k) => [post(k, 0), post(k, 396), bar(0, 396, MID), low(k, 0), high(k, 0), low(k, 396), high(k, 396)],
  I: (k) => [post(k, 0), low(k, 0, 74, 78), high(k, 0, 78, 74)],
  J: (k) => [
    { d: `M 0 ${k.c} L 0 ${k.b + 128} C 0 ${k.b + 34} -46 ${k.bo} -118 ${k.bo} Q -160 ${k.bo} -190 ${k.b + 28}` }, high(k, 0, 86, 62),
  ],
  K: (k) => [
    post(k, 0), low(k, 0), high(k, 0), { d: `M 336 ${k.c} L 14 ${MID - 48}`, w: 0.96 },
    { d: `M 112 ${MID + 40} C 200 ${MID - 80} 262 ${k.b + 78} 322 ${k.b + 22} Q 356 ${k.b - 10} 412 ${k.b + 10}` }, high(k, 336, 56, 56),
  ],
  L: (k) => [post(k, 0), high(k, 0), lowBar(k, -62, 266), tickUp(k, 290, 130, 6)],
  M: (k) => [
    { d: `M 44 ${k.c} L 0 ${k.b}`, w: 0.9 }, { d: `M 44 ${k.c} L 262 ${k.b + 30}` }, { d: `M 488 ${k.c} L 262 ${k.b + 30}`, w: 0.96 },
    { d: `M 488 ${k.c} L 536 ${k.b}` }, low(k, 0, 60, 62), low(k, 536, 62, 64), serif(k, -26, 60, CAP, 'oben'), serif(k, 472, 552, CAP, 'oben'),
  ],
  N: (k) => [
    { d: `M 0 ${k.c} L 0 ${k.b}`, w: 0.9 }, { d: `M 0 ${k.c} L 408 ${k.b - 4}` }, { d: `M 408 ${k.c} L 408 ${k.b - 4}`, w: 0.9 },
    low(k, 0, 60, 62), high(k, 408, 62, 62), serif(k, -72, 20, CAP, 'oben'),
  ],
  O: (k) => [oval(258, CAP / 2, 258, (k.co - k.bo) / 2)],
  P: (k) => [
    post(k, 0), topBar(k, -62, 126), low(k, 0, 62, 78),
    {
      d: `M 114 ${k.c} C 244 ${k.c} 306 ${k.c - 70} 306 ${k.c - 168} C 306 ${k.c - 276} 236 ${MID - 34} 120 ${MID - 34} L 0 ${MID - 34}`,
      w: [1, 1, 0.9],
    },
  ],
  Q: (k) => [
    oval(258, CAP / 2, 258, (k.co - k.bo) / 2), { d: `M 262 ${k.b + 86} C 336 ${k.b + 40} 400 -50 520 -76 Q 552 -80 584 -58` },
  ],
  R: (k) => [
    post(k, 0), topBar(k, -62, 126), low(k, 0),
    {
      d: `M 114 ${k.c} C 236 ${k.c} 292 ${k.c - 62} 292 ${k.c - 148} C 292 ${MID + 38} 226 ${MID - 8} 112 ${MID - 8} L 0 ${MID - 8}`,
      w: [1, 1, 0.9],
    },
    { d: `M 138 ${MID - 14} C 208 ${MID - 92} 258 ${k.b + 72} 322 ${k.b + 18} Q 356 ${k.b - 10} 412 ${k.b + 12}` },
  ],
  S: (k) => [
    {
      d: `M 296 ${k.c - 66} C 262 ${k.c - 16} 216 ${k.co} 160 ${k.co} C 72 ${k.co} 14 ${k.c - 52} 14 ${k.c - 140}`
        + ` C 14 ${k.c - 290} 312 ${k.b + 296} 312 ${k.b + 152} C 312 ${k.b + 54} 244 ${k.bo} 148 ${k.bo} C 82 ${k.bo} 32 ${k.b + 20} 0 ${k.b + 72}`,
      w: [0.5, 1, 1, 1, 0.5],
    },
    tickDown(k, 306, 144, CAP + 6, 5), tickUp(k, -10, 146, -4),
  ],
  T: (k) => [post(k, 0), topBar(k, -206, 210), low(k, 0, 74, 78), tickDown(k, -214, 96, CAP - 30, -8), tickDown(k, 214, 122, CAP, 8)],
  U: (k) => [
    { d: `M 0 ${k.c} L 0 ${k.b + 206} C 0 ${k.b + 66} 66 ${k.bo} 180 ${k.bo} C 282 ${k.bo} 350 ${k.b + 58} 380 ${k.b + 150}` },
    { d: `M 380 ${k.c} L 380 ${k.b + 62} C 380 ${k.b + 18} 400 ${k.b - 3} 426 ${k.b - 3} Q 442 ${k.b - 3} 462 ${k.b + 16}` },
    high(k, 0), high(k, 380, 62, 50),
  ],
  V: (k) => [{ d: `M 0 ${k.c} L 214 ${k.b}` }, { d: `M 412 ${k.c} L 214 ${k.b}`, w: 0.92 }, high(k, 0, 62, 62), high(k, 412, 56, 54)],
  W: (k) => [
    { d: `M 0 ${k.c} L 178 ${k.b}` }, { d: `M 336 ${k.c - 6} L 178 ${k.b}`, w: 0.9 }, { d: `M 304 ${k.c} L 484 ${k.b}` },
    { d: `M 660 ${k.c} L 484 ${k.b}`, w: 0.9 }, high(k, 0, 62, 60), high(k, 304, 62, 50), high(k, 660, 54, 52),
  ],
  X: (k) => [
    { d: `M 10 ${k.c} L 390 ${k.b}` }, { d: `M 372 ${k.c} L 0 ${k.b}`, w: 0.94 },
    high(k, 10, 56, 60), high(k, 372, 54, 54), low(k, 0, 56, 58), low(k, 390, 60, 60),
  ],
  Y: (k) => [
    { d: `M 0 ${k.c} L 192 ${MID - 28}` }, { d: `M 380 ${k.c} L 192 ${MID - 28}`, w: 0.94 }, stem(192, MID - 28, k.b),
    high(k, 0, 62, 60), high(k, 380, 54, 52), low(k, 192, 74, 78),
  ],
  Z: (k) => [
    topBar(k, 14, 340), { d: `M 344 ${k.c} L 0 ${k.b}`, a: [24, 8, 24] }, lowBar(k, 0, 338), tickDown(k, 8, 94, CAP - 30, -6), tickUp(k, 362, 124, 6),
  ],
  Æ: (k) => [
    { d: `M 300 ${k.c} L 0 ${k.b}` }, post(k, 330), topBar(k, 260, 590), bar(330, 540, MID), bar(120, 330, 210), lowBar(k, 268, 590),
    tickDown(k, 594, 116, CAP, 5), tickUp(k, 614, 118, 6), low(k, 0, 58, 62),
  ],
  Ø: (k) => [...UPPER.O(k), { d: `M 60 -20 L 456 ${CAP + 20}`, w: 0.5 }],
};
