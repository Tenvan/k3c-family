// Pharao: gestreiftes Nemes-Tuch und Doppelkrone mit Kobra, Zeremonialbart, breiter Halskragen, weißer Schurz mit Schärpe und Umhang in der Farbe des Spielers.
import { glatt, hex, mix3, type Pt, type RGB } from '../../core';
import type { Tracht } from '../king/attire';
import { zwischen, type Abb } from '../king/chain';
import { SAUM } from '../king/cloak';
import { GOLD, GOLD_HELL, TUCH } from '../king/measures';
import { beinAbb, type Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { anch, chepesch, KARNEOL, kragen, LAPIS, LEINEN, LEINEN_DUNKEL, reifen, TUERKIS, uraeus } from './nile';
import { antlitz, wolkig } from './parts';

const HAUT = hex('#c98350'), HAUT_DUNKEL = hex('#7c4526');

/** Nemes: hinten geflügelt bis auf die Schultern, vorn ein Tuchende vor der Brust. */
const TUCHFORM: Pt[] = [[534, 98], [536, 64], [556, 44], [590, 34], [630, 36], [660, 52], [664, 66], [630, 68], [606, 80], [600, 112], [606, 150], [622, 186], [636, 236, 1], [606, 246, 1], [586, 214], [552, 214], [512, 208, 1], [500, 176], [516, 132]];
function kopf(b: Figurenblatt, h: Haltung): void {
  const { TK, rTK, T } = h, m: Abb = (x, y) => zwischen(TK(x, y), T(x, y), glatt(140, 220, y));
  antlitz(b, h, { haut: HAUT, schatten: HAUT_DUNKEL, lippe: hex('#8c4030'), auge: hex('#120c0c'), braue: hex('#1c1210'), lid: hex('#120c0c') }, true);
  b.flaeche(TUCHFORM, m, {
    f: (X, Y): RGB => {
      const [x, y] = rTK(X, Y), s = Math.sin((y < 96 ? Math.hypot(x - 664, (y - 70) * 1.2) : y + (x - 560) * 0.12) / 4.4);
      return mix3(LAPIS, GOLD_HELL, glatt(-0.15, 0.35, s));
    }, rund: 20, ao: 0.5, aoR: 9, win: 0.15, glanz: 0.3,
  });
  b.falte([[596, 90, 8], [594, 150, 10], [614, 220, 8]], m, 0.7, 12, 0.08);
  b.zug([[604, 82, 6], [634, 71, 6], [664, 68, 5]], TK, GOLD_HELL, { glanz: 1 });
  // Geflochtener Bart am Kinnband
  b.zug([[606, 124, 1.6], [632, 160, 1.8], [656, 168, 2]], TK, LAPIS).zug([[659, 164, 8], [664, 190, 8.5], [674, 214, 7], [682, 220, 4]], TK, hex('#20264a'));
  for (let i = 0; i < 4; i++) b.zug([[654 + i * 3, 176 + i * 11, 2], [672 + i * 3, 173 + i * 11, 2]], TK, GOLD);
}

function krone(b: Figurenblatt, h: Haltung): void {
  const { TK } = h, rot = wolkig(hex('#d23a2c'), hex('#7e1a18'), 30, 4), weiss = wolkig([1, 0.98, 0.93], hex('#b7ab98'), 34, 6);
  b.teil('krone').flaeche([[552, 60], [558, 10], [562, -28], [574, -54], [584, -62], [580, -76], [594, -84], [608, -76], [604, -62], [618, -44], [634, -6], [646, 50], [604, 62]], TK, { f: weiss, rund: 20, ao: 0, win: 1.5 });
  b.flaeche([[541, 80, 1], [536, 30], [526, -24], [518, -66, 1], [546, -62, 1], [556, -14], [574, 12], [612, 22], [656, 22, 1], [664, 68, 1], [604, 84]], TK, { f: rot, rund: 15, ao: 0.4, aoR: 9, win: 1.45, glanz: 0.35 });
  b.zug([[542, 78, 5], [602, 82, 5.5], [664, 66, 5]], TK, GOLD_HELL, { glanz: 1 });
  uraeus(b, TK, 658, 58);
}

/** Kurz unter dem Rand des Tragsitzes. */
const SITZEND: Pt[] = [[520, 332], [650, 328], [676, 392], [712, 446], [690, 490], [622, 498], [548, 480], [502, 430]];
const SCHURZ: Pt[] = [[520, 332], [650, 328], [678, 392], [724, 446], [742, 496], [728, 540], [688, 556], [630, 552], [566, 530], [510, 470], [502, 390]];
export const pharao: Tracht = {
  kopf, krone, ...kragen, klinge: chepesch, wappen: anch,
  hand: HAUT, beinkleid: { hose: HAUT, schaft: HAUT, schuh: hex('#a8743a'), stulpe: GOLD },
  tuch: { f: (x, y) => mix3(LEINEN, LEINEN_DUNKEL, 0.35 + 0.35 * Math.sin(x / 5 + y / 40)) },
  aermel: { dick: 0.86, oben: { f: HAUT }, unten: { f: mix3(HAUT, HAUT_DUNKEL, 0.12) }, stulpe: GOLD_HELL, glanz: 1, zier: (b, m, a) => reifen(b, m, a, 0.8) },
  rock: (b, h) => {
    const { T, Q } = h, knie = beinAbb(h);
    if (!b.thront) b.teil('bein').zug([[668, 498, 6], [708, 508, 7], [746, 496, 6]], knie, GOLD, { glanz: 0.8 });
    // Plissierter Schurz bis zum Knie, darüber die Schärpe des Spielers
    b.teil('rock').flaeche(b.thront ? SITZEND : SCHURZ, Q, { f: LEINEN, rund: 26, ao: 0.45, win: 1.2 });
    if (!b.thront) for (let i = 0; i < 9; i++) b.falte([[536 + i * 13, 350, 3], [530 + i * 21, 440, 5], [536 + i * 24, 530, 6]], Q, i % 2 ? -0.7 : 0.6, 6, i % 2 ? -0.16 : 0.04);
    if (!b.thront) b.zug([[512, 474, 4], [566, 530, 4.5], [630, 552, 4.5], [688, 556, 4.5], [730, 538, 4]], Q, GOLD, { glanz: 0.7 });
    if (!b.thront) b.flaeche([[618, 348], [650, 346], [676, 400], [704, 470], [716, 560, 1], [676, 580, 1], [656, 500], [636, 420]], Q, { stoff: 'rock', f: TUCH, rund: 14, ao: 0.4, aoR: 8, win: 1.2 });
    if (!b.thront) b.zug([[676, 578, 5], [716, 560, 5]], Q, GOLD_HELL, { glanz: 1 }).zug([[650, 440, 3.4], [690, 430, 3.4]], Q, TUERKIS).zug([[662, 480, 3.4], [704, 470, 3.4]], Q, KARNEOL);
    b.teil('brust').flaeche([[540, 184], [600, 174], [648, 194], [668, 240], [660, 300], [650, 352], [590, 362], [530, 354], [518, 290], [520, 222]], T, { f: mix3(HAUT, HAUT_DUNKEL, 0.1), rund: 38, ao: 0.4, win: 1.3 });
    b.falte([[636, 236, 18], [652, 262, 16]], T, 0.8, 14, 0.06).falte([[630, 290, 7], [634, 330, 7]], T, -0.6, 8, -0.15);
    b.zug([[522, 344, 11], [590, 357, 11], [654, 344, 11]], T, GOLD, { glanz: 0.9 }).zug([[526, 345, 3], [590, 358, 3], [650, 345, 3]], T, LAPIS).knopf(640, 350, 9, T, KARNEOL);
  },
  umhang: {
    // Goldstreifen laufen mit dem Saum, darunter Türkis
    muster: (b, { U }) => {
      const oben = (k: number, w: number) => SAUM.map(([x, y]): [number, number, number] => [x + (575 - x) * k, y + (200 - y) * k, w]);
      b.zug(oben(0.09, 5.5), U, GOLD, { glanz: 0.5 }).zug(oben(0.15, 3), U, TUERKIS).zug(oben(0.2, 3.4), U, GOLD, { glanz: 0.5 });
    },
  },
};
