// Satzzeichen, Rechenzeichen, Pfeile und Formen. Jedes Zeichen nennt seinen Rand links und rechts selbst (`side`) oder eine
// feste Breite (`advance`, das Zeichen steht dann mittig).

import { dot, HEIGHT, shift, type Kit } from '../kit';
import type { Ink, Point, Stroke } from '../nib';

export interface Sign {
  ink: (k: Kit) => Ink[];
  side?: readonly [number, number];
  advance?: number;
}

/** Breite der Ziffern; Rechenzeichen und Formen stehen im selben Schritt. */
export const FIGURE = 500;
/** Mitte der Ziffern und Versalien in der Höhe. */
const AXIS = 326;

/** Strich mit fast gleich starker Feder (Pfeile, Rechenzeichen, Klammern). */
const even = (k: Kit, d: string, size = 0.62): Stroke => ({ d, w: size, t: (k.nib.width * size * 0.8) / k.nib.thick, a: 38 });
const spot = (k: Kit, x: number, y: number): Stroke => dot(k, x, y, 1.12);
/** Untere Lage eines Punkts auf der Grundlinie. */
const SPOT = 66;

const comma = (k: Kit, x: number, y: number): Ink[] => [
  dot(k, x, y, 1.02), { d: `M ${x + 6} ${y + 2} C ${x + 40} ${y - 44} ${x + 10} ${y - 104} ${x - 44} ${y - 134}`, w: [0.98, 0.7, 0.3], a: [40, 34, 28] },
];
/** Anführung in 6er-Form (dicker Punkt unten, Strich nach rechts oben). */
const six = (k: Kit, x: number, y: number): Ink[] => [
  dot(k, x, y, 1.02), { d: `M ${x - 6} ${y - 2} C ${x - 40} ${y + 44} ${x - 10} ${y + 104} ${x + 44} ${y + 134}`, w: [0.98, 0.7, 0.3], a: [40, 34, 28] },
];
const tickMark = (k: Kit, x: number): Ink[] => [{ d: `M ${x} ${k.c} L ${x - 6} ${k.c - 150}`, w: [0.95, 0.4] }];
const dash = (len: number, y = 240): Ink[] => [{ d: `M 0 ${y} L ${len} ${y}`, w: 0.92 }];

const poly = (...p: Point[]): Ink => ({ fill: p });
const ARROW_LEN = 460;
/** Pfeil nach rechts; die anderen Richtungen entstehen durch Tausch der Achsen. */
const arrow = (k: Kit, map: (x: number, y: number) => Point): Ink[] => {
  const p = (x: number, y: number): string => map(x, y).join(' ');
  return [
    even(k, `M ${p(-ARROW_LEN / 2, 0)} L ${p(ARROW_LEN / 2 - 20, 0)}`, 0.68),
    even(k, `M ${p(ARROW_LEN / 2 - 164, 156)} L ${p(ARROW_LEN / 2, 0)} L ${p(ARROW_LEN / 2 - 164, -156)}`, 0.68),
  ];
};
const bracket = (k: Kit, dir: 1 | -1): Ink[] => [
  even(k, `M ${dir * 100} ${k.a} L 0 ${k.a} L 0 -90 L ${dir * 100} -90`, 0.6),
];

const QUERY: readonly ((k: Kit) => Ink)[] = [
  (k) => ({
    d: `M 0 ${k.c - 62} C 32 ${k.c - 14} 78 ${k.co} 134 ${k.co} C 218 ${k.co} 268 ${k.c - 48} 268 ${k.c - 130}`
      + ` C 268 ${k.c - 250} 126 ${k.c - 256} 126 ${k.c - 396} L 126 ${k.c - 420}`,
    w: [1, 1, 1, 0.9],
  }),
  (k) => spot(k, 126, SPOT),
];

const PUNCTUATION: Record<string, Sign> = {
  '.': { ink: (k) => [spot(k, 0, SPOT)], side: [52, 52] },
  ',': { ink: (k) => comma(k, 0, SPOT - 4), side: [46, 56] },
  ':': { ink: (k) => [spot(k, 0, SPOT), spot(k, 0, 384)], side: [62, 60] },
  ';': { ink: (k) => [...comma(k, 0, SPOT - 4), spot(k, 0, 384)], side: [54, 60] },
  '…': { ink: (k) => [0, 1, 2].map((i) => spot(k, i * 212, SPOT)), side: [52, 52] },
  '·': { ink: (k) => [dot(k, 0, 296, 1.28)], side: [62, 62] },
  '•': { ink: (k) => [dot(k, 0, 310, 1.7)], side: [62, 62] },
  '!': { ink: (k) => [{ d: `M 0 ${k.c} L -4 ${k.b + 200}`, w: [1.16, 0.7] }, spot(k, 0, SPOT)], side: [78, 72] },
  '?': { ink: (k) => QUERY.map((f) => f(k)), side: [44, 48] },
  '¡': { ink: (k) => [{ d: `M 4 ${k.d + 60} L 0 ${k.b + 288}`, w: [1.16, 0.7] }, spot(k, 0, 446)], side: [78, 72] },
  '¿': { ink: (k) => [{ d: `M 270 ${k.d + 62} C 240 ${k.d + 14} 190 ${k.d} 136 ${k.d} C 50 ${k.d} 0 ${k.d + 50} 0 ${k.d + 132}`
    + ` C 0 ${k.d + 250} 142 ${k.d + 250} 142 ${k.d + 400}` }, spot(k, 142, 446)], side: [48, 44] },
  "'": { ink: (k) => tickMark(k, 0), side: [52, 52] },
  '"': { ink: (k) => [...tickMark(k, 0), ...tickMark(k, 150)], side: [52, 52] },
  '‚': { ink: (k) => comma(k, 0, SPOT - 4), side: [46, 56] },
  '„': { ink: (k) => [...comma(k, 0, SPOT - 4), ...comma(k, 170, SPOT - 4)], side: [46, 50] },
  '‘': { ink: (k) => six(k, 0, HEIGHT.cap - 146), side: [50, 40] },
  '“': { ink: (k) => [...six(k, 0, HEIGHT.cap - 146), ...six(k, 170, HEIGHT.cap - 146)], side: [50, 40] },
  '’': { ink: (k) => comma(k, 0, HEIGHT.cap - 48), side: [40, 48] },
  '”': { ink: (k) => [...comma(k, 0, HEIGHT.cap - 48), ...comma(k, 170, HEIGHT.cap - 48)], side: [40, 48] },
  '-': { ink: () => dash(150), side: [48, 48] },
  '–': { ink: () => dash(320), side: [52, 52] },
  '—': { ink: () => dash(640), side: [52, 52] },
  '_': { ink: () => dash(400, -90), side: [6, 6] },
  '/': { ink: (k) => [even(k, `M 0 -70 L 268 ${k.a + 10}`, 0.66)], side: [26, 26] },
  '\\': { ink: (k) => [even(k, `M 0 ${k.a + 10} L 268 -70`, 0.66)], side: [26, 26] },
  '|': { ink: (k) => [even(k, `M 0 -140 L 0 ${k.a + 20}`, 0.6)], side: [84, 84] },
  '¦': { ink: (k) => [even(k, `M 0 -140 L 0 220`, 0.6), even(k, `M 0 370 L 0 ${k.a + 20}`, 0.6)], side: [84, 84] },
  '(': { ink: (k) => [{ d: `M 142 ${k.a + 22} C 40 ${k.a - 90} 0 440 0 300 C 0 160 40 10 142 -112`, w: [0.55, 0.95, 0.55], a: 16 }], side: [50, 18] },
  ')': { ink: (k) => [{ d: `M 0 ${k.a + 22} C 102 ${k.a - 90} 142 440 142 300`
    + ` C 142 160 102 10 0 -112`, w: [0.55, 0.95, 0.55], a: 16 }], side: [18, 50] },
  '[': { ink: (k) => bracket(k, 1), side: [66, 20] },
  ']': { ink: (k) => bracket(k, -1), side: [20, 66] },
  '{': { ink: (k) => [even(k, `M 146 ${k.a} C 60 ${k.a} 70 ${k.a - 90} 70 520 C 70 400 60 330 0 316 C 60 300 70 220 70 110`
    + ` C 70 -30 60 -100 146 -100`, 0.56)], side: [36, 20] },
  '}': { ink: (k) => [even(k, `M 0 ${k.a} C 86 ${k.a} 76 ${k.a - 90} 76 520 C 76 400 86 330 146 316 C 86 300 76 220 76 110`
    + ` C 76 -30 86 -100 0 -100`, 0.56)], side: [20, 36] },
  '«': { ink: (k) => [0, 176].map((x) => even(k, `M ${x + 130} 420 L ${x} 262 L ${x + 130} 104`, 0.62)), side: [44, 48] },
  '»': { ink: (k) => [0, 176].map((x) => even(k, `M ${x} 420 L ${x + 130} 262 L ${x} 104`, 0.62)), side: [48, 44] },
  '‹': { ink: (k) => [even(k, 'M 130 420 L 0 262 L 130 104', 0.62)], side: [44, 48] },
  '›': { ink: (k) => [even(k, 'M 0 420 L 130 262 L 0 104', 0.62)], side: [48, 44] },
};

const plus = (k: Kit, y = AXIS): Ink[] => [even(k, `M -170 ${y} L 170 ${y}`), even(k, `M 0 ${y - 170} L 0 ${y + 170}`)];
const line = (k: Kit, y: number, half = 170): Ink => even(k, `M ${-half} ${y} L ${half} ${y}`);
const ring = (x: number, y: number, r: number): string =>
  `M ${x - r} ${y} C ${x - r} ${y - r * 0.56} ${x - r * 0.56} ${y - r} ${x} ${y - r}`
    + ` C ${x + r * 0.56} ${y - r} ${x + r} ${y - r * 0.56} ${x + r} ${y}`
  + ` C ${x + r} ${y + r * 0.56} ${x + r * 0.56} ${y + r} ${x} ${y + r} C ${x - r * 0.56} ${y + r} ${x - r} ${y + r * 0.56} ${x - r} ${y}`;

const MATH: Record<string, Sign> = {
  '+': { ink: (k) => plus(k), advance: FIGURE },
  '−': { ink: (k) => [line(k, AXIS)], advance: FIGURE },
  '±': { ink: (k) => [...plus(k, AXIS + 50), line(k, 38)], advance: FIGURE },
  '×': { ink: (k) => [even(k, `M -140 ${AXIS + 140} L 140 ${AXIS - 140}`), even(k, `M 140 ${AXIS + 140} L -140 ${AXIS - 140}`)], advance: FIGURE },
  '÷': { ink: (k) => [line(k, AXIS), dot(k, 0, AXIS + 152, 0.95), dot(k, 0, AXIS - 152, 0.95)], advance: FIGURE },
  '=': { ink: (k) => [line(k, AXIS + 80), line(k, AXIS - 80)], advance: FIGURE },
  '≠': { ink: (k) => [line(k, AXIS + 80), line(k, AXIS - 80), even(k, `M -90 ${AXIS - 210} L 90 ${AXIS + 210}`, 0.5)], advance: FIGURE },
  '<': { ink: (k) => [even(k, `M 150 ${AXIS + 176} L -150 ${AXIS} L 150 ${AXIS - 176}`)], advance: FIGURE },
  '>': { ink: (k) => [even(k, `M -150 ${AXIS + 176} L 150 ${AXIS} L -150 ${AXIS - 176}`)], advance: FIGURE },
  '≤': { ink: (k) => [even(k, `M 150 ${AXIS + 216} L -150 ${AXIS + 60} L 150 ${AXIS - 96}`), line(k, 60, 150)], advance: FIGURE },
  '≥': { ink: (k) => [even(k, `M -150 ${AXIS + 216} L 150 ${AXIS + 60} L -150 ${AXIS - 96}`), line(k, 60, 150)], advance: FIGURE },
  '~': { ink: () => [{ d: `M -176 ${AXIS - 40} C -110 ${AXIS + 90} -40 ${AXIS + 40} 0 ${AXIS}`
    + ` C 50 ${AXIS - 50} 120 ${AXIS - 80} 176 ${AXIS + 44}`, w: 0.8 }], advance: FIGURE },
  '^': { ink: (k) => [even(k, `M -140 ${k.c - 190} L 0 ${k.c} L 140 ${k.c - 190}`)], advance: FIGURE },
  '%': {
    ink: (k) => [
      { d: ring(-222, k.z - 116, 106), w: 0.72 }, { d: ring(222, k.b + 116, 106), w: 0.72 }, even(k, `M -170 ${k.b - 6} L 170 ${k.z + 6}`, 0.56),
    ],
    side: [40, 40],
  },
  '°': { ink: (k) => [{ d: ring(0, k.c - 84, 88), w: 0.66 }], side: [40, 40] },
  '#': {
    ink: (k) => [
      even(k, `M -60 ${k.b} L -10 ${k.z}`, 0.56), even(k, `M 90 ${k.b} L 140 ${k.z}`, 0.56),
      even(k, `M -150 ${AXIS + 92} L 220 ${AXIS + 92}`, 0.56), even(k, `M -176 ${AXIS - 92} L 194 ${AXIS - 92}`, 0.56),
    ],
    side: [40, 40],
  },
  '*': {
    ink: (k) => [[0, 128], [111, 64], [111, -64]].map(([x, y]) => even(k, `M ${-x} ${k.c - 104 - y} L ${x} ${k.c - 104 + y}`, 0.5)),
    side: [44, 44],
  },
  '←': { ink: (k) => arrow(k, (x, y) => [-x, AXIS + y]), side: [60, 60] },
  '→': { ink: (k) => arrow(k, (x, y) => [x, AXIS + y]), side: [60, 60] },
  '↑': { ink: (k) => arrow(k, (x, y) => [y, AXIS + x]), side: [60, 60] },
  '↓': { ink: (k) => arrow(k, (x, y) => [y, AXIS - x]), side: [60, 60] },
};

const right = (r: number): Ink => poly([-r * 0.8, AXIS - r], [r * 0.9, AXIS], [-r * 0.8, AXIS + r]);
const left = (r: number): Ink => poly([r * 0.8, AXIS - r], [-r * 0.9, AXIS], [r * 0.8, AXIS + r]);
const box = (k: Kit, w: number, h: number): Ink =>
  even(k, `M ${-w} ${AXIS - h} L ${w} ${AXIS - h} L ${w} ${AXIS + h} L ${-w} ${AXIS + h} L ${-w} ${AXIS - h}`, 0.5);
const block = (w: number, h: number): Ink => poly([-w, AXIS - h], [w, AXIS - h], [w, AXIS + h], [-w, AXIS + h]);

const SHAPES: Record<string, Sign> = {
  '►': { ink: () => [right(230)], side: [56, 56] },
  '◄': { ink: () => [left(230)], side: [56, 56] },
  '▶': { ink: () => [right(230)], side: [56, 56] },
  '◀': { ink: () => [left(230)], side: [56, 56] },
  '▲': { ink: () => [poly([-230, AXIS - 184], [230, AXIS - 184], [0, AXIS + 207])], side: [56, 56] },
  '▼': { ink: () => [poly([-230, AXIS + 184], [230, AXIS + 184], [0, AXIS - 207])], side: [56, 56] },
  '■': { ink: () => [block(200, 200)], side: [60, 60] },
  '□': { ink: (k) => [box(k, 176, 176)], side: [60, 60] },
  '▮': { ink: () => [block(110, 270)], side: [50, 50] },
  '▯': { ink: (k) => [box(k, 86, 246)], side: [50, 50] },
};

const LETTERLIKE: Record<string, Sign> = {
  '&': {
    ink: (k) => [{
      d: `M 470 ${k.b + 26} C 330 ${k.b + 110} 90 ${k.c - 260} 90 ${k.c - 120} C 90 ${k.c - 40} 140 ${k.co} 206 ${k.co}`
        + ` C 270 ${k.co} 310 ${k.c - 44} 310 ${k.c - 106}`
        + ` C 310 ${k.c - 240} 0 ${k.b + 330} 0 ${k.b + 150} C 0 ${k.b + 54} 70 ${k.bo} 166 ${k.bo} C 300 ${k.bo} 400 ${k.b + 110} 440 ${k.b + 290}`,
    }],
    side: [48, 40],
  },
  '@': {
    ink: () => [
      { d: ring(260, 260, 116), w: 0.72 }, { d: `M 390 392 L 376 190 C 372 130 420 110 470 140 C 540 180 570 250 570 330`
        + ` C 570 500 450 610 290 610 C 110 610 0 480 0 290 C 0 90 120 -40 310 -40 C 400 -40 460 -20 510 14`, w: 0.7 },
    ],
    side: [48, 48],
  },
  '§': {
    ink: (k) => [
      { d: `M 236 ${k.a - 40} C 206 ${k.a - 6} 170 ${k.a + 8} 130 ${k.a + 8} C 66 ${k.a + 8} 26 ${k.a - 30} 26 ${k.a - 84}`
        + ` C 26 ${k.a - 200} 262 ${k.a - 230} 262 ${k.a - 368} C 262 ${k.a - 420} 226 ${k.a - 460} 170 ${k.a - 476}`, w: 0.84 },
      { d: `M 12 ${k.d + 118} C 42 ${k.d + 82} 80 ${k.d + 68} 122 ${k.d + 68} C 186 ${k.d + 68} 226 ${k.d + 106} 226 ${k.d + 160}`
        + ` C 226 ${k.d + 276} -10 ${k.d + 306} -10 ${k.d + 444} C -10 ${k.d + 496} 26 ${k.d + 536} 82 ${k.d + 552}`, w: 0.84 },
    ],
    side: [44, 44],
  },
  '€': {
    ink: (k) => [
      { d: `M 372 ${k.z - 62} C 340 ${k.z - 14} 294 ${k.zo} 244 ${k.zo} C 120 ${k.zo} 56 ${k.z - 120} 56 ${HEIGHT.digit / 2}`
        + ` C 56 ${k.b + 118} 118 ${k.bo} 240 ${k.bo} C 296 ${k.bo} 344 ${k.b + 18} 378 ${k.b + 62}` },
      { d: `M -40 ${AXIS + 62} L 300 ${AXIS + 62}`, w: 0.6 }, { d: `M -40 ${AXIS - 56} L 280 ${AXIS - 56}`, w: 0.6 },
    ],
    side: [24, 30],
  },
  $: {
    ink: (k) => [
      {
        d: `M 266 ${k.z - 62} C 234 ${k.z - 16} 196 ${k.zo} 146 ${k.zo} C 66 ${k.zo} 14 ${k.z - 52} 14 ${k.z - 134}`
          + ` C 14 ${k.z - 280} 282 ${k.b + 286} 282 ${k.b + 146} C 282 ${k.b + 52} 222 ${k.bo} 136 ${k.bo}`
            + ` C 76 ${k.bo} 30 ${k.b + 20} 0 ${k.b + 68}`,
      },
      even(k, `M 148 -86 L 148 ${k.z + 122}`, 0.46),
    ],
    side: [50, 50],
  },
  '£': {
    ink: (k) => [
      { d: `M 316 ${k.z - 70} C 290 ${k.z - 16} 250 ${k.zo} 204 ${k.zo} C 122 ${k.zo} 84 ${k.z - 70} 84 ${k.z - 180}`
        + ` C 84 ${k.b + 210} 110 ${k.b + 100} 0 ${k.b}` },
      { d: `M 0 ${k.b} L 320 ${k.b}` }, { d: `M 0 ${AXIS + 10} L 240 ${AXIS + 10}`, w: 0.8 },
    ],
    side: [36, 36],
  },
  '©': {
    ink: () => [{ d: ring(300, HEIGHT.cap / 2, 308), w: 0.5 }, { d: `M 400 430 C 380 470 344 488 306 488 C 224 488 176 430 176 346`
      + ` C 176 260 226 204 308 204 C 346 204 380 222 402 262`, w: 0.7 }],
    side: [44, 44],
  },
  '`': { ink: (k) => [{ d: `M 0 ${k.c} L 110 ${k.c - 120}`, w: [1, 0.5] }], side: [80, 80] },
};

export const SIGNS: Record<string, Sign> = { ...PUNCTUATION, ...MATH, ...SHAPES, ...LETTERLIKE };

/** Ersatzzeichen: ein leerer Rahmen mit Punkt, damit fehlende Zeichen auffallen. */
export const MISSING: Sign = {
  ink: (k) => [
    even(k, `M 0 0 L 340 0 L 340 ${HEIGHT.cap - 30} L 0 ${HEIGHT.cap - 30} L 0 0`, 0.5), ...QUERY.map((f) => shiftInk(f(k))),
  ],
  side: [70, 70],
};

function shiftInk(i: Ink): Ink {
  return 'fill' in i ? i : { ...shift(i, 44, 0), w: 0.7 };
}
