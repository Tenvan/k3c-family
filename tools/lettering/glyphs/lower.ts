// Kleinbuchstaben: humanistische Buchschrift mit großer x-Höhe und offenen Formen. Stämme bei x = 0, Bögen nach rechts.

import { dot, footed, head, HEIGHT, oval, serif, shift, stem, type Drawing, type Kit } from '../kit';
import type { Stroke } from '../nib';

/** Abstand der Stämme in n, h, u (Mitte zu Mitte). */
const GAP = 258;
/** Halbe Breite runder Buchstaben. */
const RX = 178;

/** Bogen aus dem Stamm nach rechts oben, dann senkrecht hinunter, auf Wunsch mit Auslauf. */
function arch(k: Kit, x: number, gap: number, runOut: boolean): Stroke {
  const r = x + gap;
  const over = `M ${x} ${k.t - 118} C ${x + 30} ${k.t - 45} ${x + 88} ${k.to} ${x + 145} ${k.to}`
    + ` C ${r - 28} ${k.to} ${r} ${k.t - 62} ${r} ${k.t - 145}`;
  const out = ` L ${r} ${k.b + 62} C ${r} ${k.b + 18} ${r + 20} ${k.b - 3} ${r + 46} ${k.b - 3} Q ${r + 62} ${k.b - 3} ${r + 78} ${k.b + 16}`;
  return { d: over + (runOut ? out : ` L ${r} ${k.b}`) };
}

const foot = (k: Kit, x: number): Stroke => serif(k, x - 34, x + 52, 0, 'unten');

/** Bauch rechts am Stamm (b, p). */
const bellyRight = (k: Kit): Stroke => ({
  d: `M 0 ${k.t - 122} C 30 ${k.t - 45} 84 ${k.to} 146 ${k.to} C 240 ${k.to} 286 ${k.t - 92} 286 ${(k.t + k.b) / 2 + 6}`
    + ` C 286 ${k.b + 82} 232 ${k.bo} 138 ${k.bo} C 86 ${k.bo} 36 ${k.b + 6} 0 ${k.b + 40}`,
});

/** Bauch links am Stamm (d, q, g). */
const bellyLeft = (k: Kit): Stroke => ({
  d: `M 282 ${k.t - 26} C 246 ${k.t} 204 ${k.to} 164 ${k.to} C 52 ${k.to} 0 ${k.t - 98} 0 ${(k.t + k.b) / 2 - 8}`
    + ` C 0 ${k.b + 74} 46 ${k.bo} 118 ${k.bo} C 186 ${k.bo} 250 ${k.b + 48} 282 ${k.b + 122}`,
});

const jot = (k: Kit, x: number): Stroke => dot(k, x, HEIGHT.x + 146);

export const LOWER: Record<string, Drawing> = {
  a: (k) => [
    { d: `M 26 ${k.t - 48} C 62 ${k.t - 8} 100 ${k.to} 142 ${k.to} C 214 ${k.to} 250 ${k.t - 46} 250 ${k.t - 132}` },
    footed(k, 250, k.t - 130, 70),
    {
      d: `M 250 ${k.b + 254} C 150 ${k.b + 254} 0 ${k.b + 232} 0 ${k.b + 104} C 0 ${k.b + 34} 42 ${k.bo} 96 ${k.bo}`
        + ` C 158 ${k.bo} 214 ${k.b + 36} 250 ${k.b + 98}`,
      w: [0.86, 1, 1],
    },
  ],
  b: (k) => [head(0, k.a), stem(0, k.a, k.b + 34), bellyRight(k)],
  c: (k) => [{
    d: `M 300 ${k.t - 50} C 268 ${k.t - 10} 226 ${k.to} 180 ${k.to} C 62 ${k.to} 0 ${k.t - 98} 0 ${(k.t + k.b) / 2 - 4}`
      + ` C 0 ${k.b + 82} 62 ${k.bo} 172 ${k.bo} C 226 ${k.bo} 272 ${k.b + 14} 306 ${k.b + 54}`,
  }],
  d: (k) => [bellyLeft(k), head(282, k.a), footed(k, 282, k.a)],
  e: (k) => [
    { d: `M 8 ${k.b + 202} L 306 ${k.b + 202}`, w: 0.82 },
    {
      d: `M 306 ${k.b + 206} C 306 ${k.t - 74} 262 ${k.to} 172 ${k.to} C 60 ${k.to} 0 ${k.t - 98} 0 ${(k.t + k.b) / 2 - 4}`
        + ` C 0 ${k.b + 82} 64 ${k.bo} 176 ${k.bo} C 230 ${k.bo} 278 ${k.b + 14} 312 ${k.b + 52}`,
    },
  ],
  f: (k) => [
    { d: `M 0 ${k.b} L 0 ${k.a - 160} C 0 ${k.a - 50} 44 ${k.a + 6} 118 ${k.a + 6}`
      + ` C 146 ${k.a + 6} 166 ${k.a - 4} 184 ${k.a - 24}`, w: [1, 0.94, 1] },
    { d: `M -68 ${k.t} L 124 ${k.t}`, w: 0.9 },
    foot(k, 0),
  ],
  g: (k) => [
    bellyLeft(k),
    { d: `M 282 ${k.t - 2} L 282 -48 C 282 ${k.d + 40} 226 ${k.d} 134 ${k.d} C 84 ${k.d} 42 ${k.d + 10} 8 ${k.d + 38}`, w: [1, 1, 0.95] },
  ],
  h: (k) => [head(0, k.a), stem(0, k.a, k.b), foot(k, 0), arch(k, 0, GAP, true)],
  i: (k) => [head(0, k.t), footed(k, 0, k.t), jot(k, 4)],
  j: (k) => [
    head(0, k.t),
    { d: `M 0 ${k.t} L 0 -44 C 0 ${k.d + 38} -34 ${k.d} -96 ${k.d} C -122 ${k.d} -142 ${k.d + 6} -160 ${k.d + 18}` },
    jot(k, 4),
  ],
  k: (k) => [
    head(0, k.a), stem(0, k.a, k.b), foot(k, 0),
    { d: `M 250 ${k.t} L 12 ${k.b + 192}` },
    { d: `M 88 ${k.b + 250} C 146 ${k.b + 170} 196 ${k.b + 60} 236 ${k.b + 14} Q 256 ${k.b - 8} 300 ${k.b + 14}` },
  ],
  l: (k) => [head(0, k.a), footed(k, 0, k.a, 92)],
  m: (k) => [head(0, k.t), stem(0, k.t, k.b), foot(k, 0), arch(k, 0, 238, false), foot(k, 238), arch(k, 238, 238, true)],
  n: (k) => [head(0, k.t), stem(0, k.t, k.b), foot(k, 0), arch(k, 0, GAP, true)],
  o: (k) => [oval(RX, (k.t + k.b) / 2, RX, (k.to - k.bo) / 2)],
  p: (k) => [head(0, k.t), stem(0, k.t, k.d), serif(k, -46, 58, HEIGHT.desc, 'unten'), bellyRight(k)],
  q: (k) => [bellyLeft(k), stem(282, k.t - 2, k.d), serif(k, 230, 340, HEIGHT.desc, 'unten')],
  r: (k) => [
    head(0, k.t), stem(0, k.t, k.b), foot(k, 0),
    { d: `M 0 ${k.t - 128} C 28 ${k.t - 44} 76 ${k.to} 128 ${k.to} C 152 ${k.to} 170 ${k.t} 186 ${k.t - 20}` },
  ],
  s: (k) => [{
    d: `M 246 ${k.t - 44} C 216 ${k.t - 8} 178 ${k.to} 136 ${k.to} C 62 ${k.to} 14 ${k.t - 38} 14 ${k.t - 106}`
      + ` C 14 ${k.t - 210} 252 ${k.b + 208} 252 ${k.b + 104} C 252 ${k.b + 34} 198 ${k.bo} 122 ${k.bo} C 70 ${k.bo} 30 ${k.b + 12} 0 ${k.b + 46}`,
  }],
  t: (k) => [
    { d: `M 0 ${k.t + 104} L 0 ${k.b + 92} C 0 ${k.b + 28} 36 ${k.bo} 92 ${k.bo} C 122 ${k.bo} 146 ${k.b + 6} 168 ${k.b + 28}` },
    { d: `M -66 ${k.t} L 130 ${k.t}`, w: 0.9 },
  ],
  u: (k) => [
    head(0, k.t),
    { d: `M 0 ${k.t} L 0 ${k.b + 138} C 0 ${k.b + 38} 40 ${k.bo} 106 ${k.bo} C 170 ${k.bo} 226 ${k.b + 44} ${GAP} ${k.b + 118}` },
    head(GAP, k.t), footed(k, GAP, k.t),
  ],
  v: (k) => [head(0, k.t), { d: `M 0 ${k.t} L 138 ${k.b}`, w: 0.96 }, { d: `M 138 ${k.b} L 268 ${k.t}`, w: 0.92 }],
  w: (k) => [
    head(0, k.t), { d: `M 0 ${k.t} L 118 ${k.b} L 234 ${k.t - 10}`, w: 0.9 },
    { d: `M 228 ${k.t} L 346 ${k.b} L 462 ${k.t}`, w: 0.9 },
  ],
  x: (k) => [
    head(4, k.t), { d: `M 4 ${k.t} L 252 ${k.b + 6} Q 264 ${k.b - 6} 296 ${k.b + 12}` }, { d: `M 262 ${k.t} L 0 ${k.b}` },
  ],
  y: (k) => [
    head(0, k.t), { d: `M 0 ${k.t} L 142 ${k.b + 16}` },
    { d: `M 276 ${k.t} L 128 ${k.b - 66} C 96 ${k.d + 44} 62 ${k.d} 6 ${k.d} Q -20 ${k.d} -42 ${k.d + 12}`, w: 0.96 },
  ],
  z: (k) => [
    { d: `M 8 ${k.t} L 246 ${k.t}` }, { d: `M 246 ${k.t} L 0 ${k.b}`, a: [24, 6, 24] }, { d: `M 0 ${k.b} L 262 ${k.b}` },
  ],
  ß: (k) => [
    {
      d: `M 0 ${k.b} L 0 ${k.a - 178} C 0 ${k.a - 56} 54 ${k.a + 6} 144 ${k.a + 6} C 222 ${k.a + 6} 262 ${k.a - 46} 262 ${k.a - 114}`
        + ` C 262 ${k.a - 196} 164 ${k.a - 214} 164 ${k.a - 284} C 164 ${k.a - 370} 318 ${k.b + 268} 318 ${k.b + 134}`
        + ` C 318 ${k.b + 44} 266 ${k.bo} 206 ${k.bo} C 182 ${k.bo} 164 ${k.b + 2} 148 ${k.b + 14}`,
    },
    serif(k, -40, 24, 0, 'unten'),
  ],
  ı: (k) => [head(0, k.t), footed(k, 0, k.t)],
  æ: (k) => [...LOWER.a(k).slice(0, 1), ...LOWER.a(k).slice(2), ...LOWER.e(k).map((s) => shift(s, 250, 0))],
  ø: (k) => [...LOWER.o(k), { d: `M 24 -14 L 332 ${HEIGHT.x + 14}`, w: 0.5 }],
};
