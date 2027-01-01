// Königin des Königswalds: kastanienbraunes Haar bis zum Gürtel, schlanke Zackenkrone mit Perlen, Hermelin, langes Kleid mit weiten Ärmeln in der Farbe des Spielers.
import { fbm, hex, klemme, mix, mix3, type Pt } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL, PELZ, STIEFEL, TUCH } from '../king/measures';
import type { Haltung } from '../king/pose';
import { buegel, schulterAbb } from '../king/rider';
import type { Figurenblatt } from '../king/sheet';
import { antlitz, flaeche, haarpracht, kleid, mieder, perlen, scheitelhaar, wolkig, zug } from './parts';

const HAAR = hex('#9a5a30'), DUNKEL = hex('#42200f'), HAUT = hex('#ffdcc0'), STOFF = { f: TUCH, stoff: 'rock' } as const;
const SAPHIR = hex('#3f7fe0');

function kopf(b: Figurenblatt, h: Haltung, r: () => number): void {
  haarpracht(b, h, r, {
    form: [[548, 60], [592, 46], [606, 96], [598, 150], [600, 210], [592, 270], [572, 322], [548, 352, 1], [532, 320], [508, 338, 1], [502, 280], [506, 210], [518, 150], [528, 96]],
    hell: HAAR, dunkel: DUNKEL, zahl: 34, ende: [300, 356], locke: 9,
  });
  antlitz(b, h, { haut: HAUT, schatten: hex('#d99a7c'), wange: hex('#f08a78'), lippe: hex('#b8323c'), auge: hex('#23404a'), braue: hex('#7a3a1c') });
  scheitelhaar(b, h, r, HAAR, DUNKEL);
  // Zopf vom Ohr nach hinten, Perle am Ohr
  for (let i = 0; i < 6; i++) b.zug([[604 - i * 12, 98 + i * 7, 5.5], [596 - i * 12, 106 + i * 7, 4.5]], h.TK, i % 2 ? HAAR : hex('#7a4222'));
  b.knopf(601, 134, 4.5, h.TK, [1, 0.96, 0.9]);
}

const REIF: Pt[] = [[546, 78], [600, 86], [660, 70], [660, 54], [600, 66], [546, 60]];
/** Fünf schmale Zacken: x am Reif, Höhe der Spitze. */
const ZACKEN: [number, number, number][] = [[552, 30, -5], [576, 8, -3], [606, -14, 0], [634, 4, 3], [656, 24, 6]];
function krone(b: Figurenblatt, h: Haltung): void {
  const { TK } = h, gold = wolkig(GOLD_HELL, GOLD, 20, 3);
  b.teil('krone').zug([[546, 82, 3], [602, 89, 3.5], [660, 74, 3]], TK, hex('#1a0f0c'), { a: 0.4 });
  for (const [x, y, neig] of ZACKEN) b.flaeche([[x - 11, 66, 1], [x - 4 + neig * 0.4, 40], [x + neig, y, 1], [x + 4 + neig * 0.4, 40], [x + 11, 64, 1]], TK, { f: gold, rund: 7, ao: 0, glanz: 1, win: 1.5 }, 5);
  b.flaeche(REIF, TK, { f: gold, rund: 9, ao: 0.2, aoR: 4, glanz: 1, win: 0 }, 5);
  for (const [x, y, neig] of ZACKEN) b.knopf(x + neig, y - 2, 4.8, TK, [1, 0.97, 0.92]);
  b.knopf(622, 73, 7, TK, SAPHIR).knopf(576, 72, 4.5, TK, hex('#b0202c'));
}

/** Hermelin als schmaler Schulterkragen; `form` und Haare tragen alle Lagen, `a` blendet ein. */
function pelz(b: Figurenblatt, m: Abb, r: () => number, a: number): void {
  const form: Pt[] = [[528, 186], [560, 168], [606, 168], [640, 180], [660, 206], [640, 228], [604, 234], [572, 246], [532, 244], [506, 226]];
  flaeche(b.teil('brust'), form, m, { f: (x, y) => mix3(PELZ, hex('#a08f7c'), klemme(fbm(x / 13, y / 13, 3, 2) * 1.4 - 0.4)), rund: 22, ao: 0.5 * a, a, win: 1.4 });
  for (let i = 0; i < 28; i++) {
    const t = r(), x = mix(510, 652, t), y = 206 + r() * 22;
    zug(b, [[x, y, 4], [x - 3 + r() * 6, y + 12 + r() * 8, 0.8]], m, mix3(PELZ, hex('#8a7a68'), r() * 0.7), { a });
  }
  for (const [x, y] of [[536, 204], [572, 214], [606, 200]]) zug(b, [[x, y, 3.6], [x + 1, y + 12, 1]], m, hex('#2a2020'), { a });
}

export const waldkoenigin: Tracht = {
  kopf, krone,
  kragen: (b, h, r) => {
    pelz(b, h.T, r, 1);
    b.zug([[640, 210, 8], [645, 213, 8]], h.T, GOLD, { glanz: 1 }).knopf(643, 211, 4.6, h.T, SAPHIR);
  },
  schulter: (b, h, a, heb) => {
    let n = 7;
    pelz(b, schulterAbb(h, heb), () => (n = (n * 16807) % 2147483647) / 2147483647, a);
  },
  hand: HAUT,
  aermel: {
    dick: 0.72, stulpe: GOLD, glanz: 0.8, unten: { f: [1, 0.96, 0.88] },
    // Weiter Ärmel: fällt vom Ellbogen herab, innen hell gefüttert
    vorArm: (b, m, a) => {
      const form: Pt[] = [[592, 318], [640, 322], [688, 330], [690, 372], [676, 430], [648, 470, 1], [622, 420], [596, 364]];
      b.flaeche(form.map(([x, y, e]): Pt => [x + 5, y + 5, e]), m, { f: PELZ, rund: 10, ao: 0.4 * a, a, win: 1.4 }).flaeche(form, m, { ...STOFF, rund: 18, ao: 0.2, a, win: 1.35 });
      b.falte([[620, 330, 5], [640, 440, 8]], m, 0.8 * a, 9, 0.12).falte([[650, 332, 5], [660, 430, 8]], m, -0.8 * a, 8, -0.15);
      b.zug([[690, 336, 4], [690, 374, 4.5], [675, 430, 4.5], [648, 468, 4]], m, GOLD, { a, glanz: 0.6 });
    },
  },
  rock: (b, h) => {
    if (!b.thront) b.teil('bein').flaeche([[690, 672], [722, 664], [762, 690], [790, 708], [786, 724], [706, 726]], h.R, { f: STIEFEL, rund: 12, ao: 0.2, win: 0.3 });
    if (!b.thront) buegel(b, h);
    kleid(b, h, { tuch: STOFF, saum: GOLD });
    mieder(b, h, STOFF);
    // Tiefer Gürtel aus Goldgliedern, das Ende hängt herab
    perlen(b, h.T, [536, 350], [650, 348], 11, 5.6, GOLD_HELL, 10);
    b.zug([[628, 362, 4.5], [650, 420, 4], [664, 476, 4]], h.Q, GOLD, { glanz: 0.9 }).knopf(666, 484, 7, h.Q, GOLD_HELL);
  },
  bein: () => {},
};
