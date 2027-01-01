// König von Britannien: goldblondes Haar und kurzer Bart, Lilienkrone, Kettenhemd unter dem Waffenrock des Spielers, goldener Drache auf dem Umhang.
import { hex, mix, mix3, type Gl, type Pt } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL, TUCH } from '../king/measures';
import type { Haltung } from '../king/pose';
import { schulterAbb } from '../king/rider';
import type { Figurenblatt } from '../king/sheet';
import { drache, drachenschild, kette, lichtschwert, STAHL, STAHL_DUNKEL } from './britain';
import { antlitz, flaeche, haarpracht, scheitelhaar, strahlen, wolkig, zug } from './parts';

const HAAR = hex('#f0c25c'), DUNKEL = hex('#8d5a1e'), HAUT = hex('#f7c9a2'), ROCK = { f: TUCH, stoff: 'rock' } as const, RUBIN = hex('#c0202e');

function kopf(b: Figurenblatt, h: Haltung, r: () => number): void {
  const { TK } = h;
  haarpracht(b, h, r, { form: [[546, 60], [592, 46], [606, 96], [606, 150], [612, 196, 1], [584, 214], [552, 212], [522, 206, 1], [520, 150], [528, 96]], hell: HAAR, dunkel: DUNKEL, zahl: 24, ende: [190, 216], locke: 6 });
  antlitz(b, h, { haut: HAUT, schatten: hex('#bd8058'), lippe: hex('#a8503e'), auge: hex('#1f3f66'), braue: hex('#96642a') }, true);
  // Kurzer, dichter Vollbart
  b.flaeche([[604, 118], [622, 128], [642, 138], [656, 124], [674, 126], [674, 134], [664, 140], [674, 148], [676, 168], [662, 186], [634, 184], [608, 162]], TK, { f: mix3(DUNKEL, HAAR, 0.35), rund: 14, ao: 0.3, aoR: 6, win: 1.4 });
  strahlen(b, TK, r, 30, (t) => [[mix(608, 672, t), mix(130, 150, t) + r() * 14, 3.4], [mix(606, 674, t) + 4, mix(164, 186, Math.sin(t * 2.6)) + r() * 8, 0.8]], HAAR, DUNKEL);
  b.zug([[676, 126, 3], [660, 128, 4.4], [640, 140, 1.6]], TK, HAAR);
  scheitelhaar(b, h, r, HAAR, DUNKEL);
}

/** Vier Lilien auf breitem Reif, darunter rotes Futter. */
function krone(b: Figurenblatt, h: Haltung): void {
  const { TK } = h, gold = wolkig(GOLD_HELL, GOLD, 20, 5);
  b.teil('krone').zug([[544, 84, 3], [602, 92, 3.5], [662, 77, 3]], TK, hex('#1a0f0c'), { a: 0.4 });
  b.flaeche([[552, 60], [562, 30], [600, 18], [640, 26], [656, 54], [604, 66]], TK, { f: RUBIN, rund: 18, ao: 0, win: 1.5 });
  for (const [x, neig] of [[556, -4], [588, -1], [622, 2], [652, 5]] as const) {
    b.flaeche([[x - 7, 62, 1], [x - 5, 40], [x - 17 + neig, 28], [x - 16 + neig, 14, 1], [x - 6 + neig, 22], [x + neig, -8, 1], [x + 6 + neig, 22], [x + 16 + neig, 14, 1], [x + 17 + neig, 28], [x + 5, 40], [x + 7, 62, 1]], TK, { f: gold, rund: 6, ao: 0.4, aoR: 5, glanz: 1, win: 1.5 }, 5);
    b.knopf(x + neig * 0.6, 30, 4, TK, RUBIN);
  }
  b.flaeche([[544, 82], [602, 91], [662, 75], [662, 52], [602, 67], [544, 58]], TK, { f: gold, rund: 10, ao: 0.3, aoR: 4, glanz: 1, win: 0 }, 5);
  for (const [x, y, f] of [[562, 73, hex('#3f7fe0')], [594, 78, RUBIN], [626, 75, hex('#3f7fe0')], [650, 67, RUBIN]] as const) b.knopf(x, y, 5.4, TK, f);
}

/** Kettenkragen mit Goldkante und Fibel; hebt sich mit der Schulter. */
function kragen(b: Figurenblatt, m: Abb, a: number): void {
  const form: Pt[] = [[520, 184], [556, 160], [604, 156], [640, 172], [662, 202], [650, 236], [618, 254], [572, 260], [524, 248], [500, 222]];
  flaeche(b.teil('brust'), form, m, { f: kette, rund: 26, ao: 0.5 * a, a, win: 1.2, glanz: 0.5 });
  zug(b, [[502, 226, 5], [526, 250, 5.5], [572, 262, 5.5], [618, 256, 5.5], [650, 237, 5]], m, GOLD, { a, glanz: 0.9 });
}

export const artus: Tracht = {
  kopf, krone, klinge: lichtschwert(RUBIN), wappen: drachenschild, hand: hex('#6b4a30'),
  kragen: (b, h) => {
    kragen(b, h.T, 1);
    b.knopf(646, 214, 10, h.T, GOLD_HELL).knopf(646, 214, 5.5, h.T, RUBIN);
  },
  schulter: (b, h, a, heb) => kragen(b, schulterAbb(h, heb), a),
  beinkleid: { hose: hex('#767e8c'), schaft: STAHL, schuh: STAHL_DUNKEL, stulpe: GOLD },
  aermel: { dick: 0.98, oben: { f: kette }, unten: { f: kette }, stulpe: STAHL, glanz: 0.9, zier: (b, m, a) => [676, 712].forEach((x) => zug(b, [[...m(x, 314, 1), 3], [...m(x, 354, 1), 3]], (u, v) => [u, v], GOLD, { a, glanz: 1 })) },
  rock: (b, h) => {
    const { Q, T } = h, saum: Gl[] = [[500, 474, 5], [566, 524, 5.5], [628, 546, 5.5], [690, 548, 5.5], [724, 520, 5]];
    // Kettensaum schaut unter dem Waffenrock hervor
    b.teil('rock').flaeche([[502, 380], [650, 330], [700, 420], [742, 500], [732, 556], [690, 578], [626, 576], [560, 552], [494, 500]], Q, { f: kette, rund: 24, ao: 0.4, glanz: 0.4 });
    b.flaeche([[522, 336], [650, 330], [684, 400], [724, 456], [728, 520], [690, 550], [628, 548], [564, 526], [500, 474], [500, 390]], Q, { ...ROCK, rund: 30, ao: 0.45, win: 1.2 });
    b.falte([[570, 360, 5], [566, 440, 10], [580, 520, 10]], Q, 0.8, 12, 0.08).falte([[620, 356, 5], [650, 450, 11], [664, 540, 10]], Q, 0.8, 12, 0.06).falte([[600, 356, 5], [616, 450, 9], [622, 540, 9]], Q, -0.8, 10, -0.16);
    b.zug(saum, Q, GOLD, { glanz: 0.7 });
    b.teil('brust').flaeche([[530, 186], [600, 174], [650, 192], [674, 240], [666, 300], [652, 350], [590, 362], [526, 352], [512, 288], [514, 222]], T, { ...ROCK, rund: 38, ao: 0.4, win: 1.3 });
    b.falte([[620, 270, 9], [634, 340, 10]], T, 0.7, 12, 0.06).falte([[596, 280, 8], [600, 350, 9]], T, -0.7, 10, -0.14);
    b.zug([[516, 342, 9], [590, 356, 9], [656, 340, 9]], T, hex('#5a3420')).zug([[626, 351, 9.5], [642, 346, 9.5]], T, GOLD_HELL, { glanz: 1 }).knopf(634, 349, 5, T, RUBIN);
  },
  umhang: { muster: (b, { U }) => drache(b, (x, y) => U(318 + x * 0.86 + y * 0.1, 508 + y * 0.86 - x * 0.16), GOLD_HELL) },
};
