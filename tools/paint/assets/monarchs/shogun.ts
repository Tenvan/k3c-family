// Shogun: Kabuto mit goldener Mondsichel, geschnürte Rüstung in der Farbe des Spielers, weite Hakama, Katana und das Wappen groß auf dem Umhang.
import { hex, mix3, type Pt, type RGB } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL, TUCH } from '../king/measures';
import { haarAbb, type Haltung } from '../king/pose';
import { buegel, schulterAbb } from '../king/rider';
import type { Figurenblatt } from '../king/sheet';
import { antlitz, flaeche, scheitelhaar, strahlen, wolkig, zug } from './parts';
import { ELFENBEIN, katana, LACK, mon, monSchild, schuppen } from './sengoku';

const HAUT = hex('#eebd90'), HAAR = hex('#15131a'), GRAU = hex('#4d4a58'), SCHNUR = { f: TUCH, stoff: 'rock' } as const, ROT = hex('#a3242c');

function kopf(b: Figurenblatt, h: Haltung, r: () => number): void {
  const { TK } = h, m = haarAbb(h);
  antlitz(b, h, { haut: HAUT, schatten: hex('#a56c48'), lippe: hex('#96483c'), auge: HAAR, braue: HAAR, lid: HAAR }, true);
  // Straff nach hinten gebunden, der Zopf liegt auf dem Scheitel
  scheitelhaar(b, h, r, GRAU, HAAR, [[540, 120], [536, 76], [552, 50], [584, 38], [620, 38], [644, 52], [632, 66], [612, 80], [604, 110], [588, 146], [560, 150]]);
  b.zug([[552, 52, 8], [560, 28, 8], [586, 18, 7.5], [612, 24, 5]], m, HAAR).zug([[551, 44, 5], [562, 40, 5]], m, ROT);
  // Schnurrbart nach unten, spitzer Kinnbart
  b.zug([[676, 126, 3], [656, 131, 3.4], [644, 148, 1.2]], TK, HAAR);
  strahlen(b, TK, r, 9, (t) => [[640 + t * 30, 160 + t * 4, 3.6], [660 + t * 14, 192 + (1 - t) * 10, 0.8]], GRAU, HAAR);
}

const LACKGLANZ = wolkig(hex('#34303f'), hex('#0f0d14'), 26, 3);
/** Helm: Nackenschirm in Reihen, Glocke mit Rippen, Schirm, davor die Mondsichel. */
function krone(b: Figurenblatt, h: Haltung): void {
  const { TK } = h, nacken: [Pt, Pt][] = [[[534, 72], [592, 82]], [[524, 96], [590, 104]], [[512, 122], [588, 128]], [[498, 148], [586, 150]]];
  b.teil('krone').flaeche([[536, 60], [600, 70], [600, 108], [592, 154, 1], [540, 158], [492, 152, 1], [512, 112]], TK, { f: LACK, rund: 18, ao: 0, win: 0.1 });
  for (const [[x0, y0], [x1, y1]] of nacken) b.zug([[x0, y0 + 6, 5], [(x0 + x1) / 2, y0 + 10, 5], [x1, y1, 5]], TK, ROT).zug([[x0 - 2, y0 + 14, 2.4], [(x0 + x1) / 2, y0 + 18, 2.4], [x1, y1 + 8, 2.4]], TK, GOLD, { glanz: 1 });
  b.flaeche([[532, 74], [536, 40], [560, 12], [598, 2], [636, 14], [658, 42], [664, 70], [604, 82]], TK, { f: LACKGLANZ, rund: 26, ao: 0.3, aoR: 6, glanz: 1, win: 1.5 });
  for (const [x, y] of [[552, 28], [576, 14], [622, 14], [644, 30]]) b.zug([[598, 4, 1.6], [x, y, 2.4], [x + (x - 598) * 0.34, 74, 2.4]], TK, GOLD, { glanz: 1 });
  b.knopf(598, 2, 6.5, TK, GOLD_HELL);
  b.flaeche([[604, 74], [664, 62], [694, 78, 1], [664, 84], [606, 90]], TK, { f: LACKGLANZ, rund: 8, ao: 0.4, aoR: 5, glanz: 1, win: 0 }).zug([[606, 88, 2.8], [664, 84, 2.8], [692, 79, 2.4]], TK, GOLD_HELL, { glanz: 1 });
  // Mondsichel
  b.flaeche([[656, 66], [634, 44], [616, 2], [612, -54, 1], [632, -8], [652, 22], [668, 26], [682, 8], [694, -46, 1], [702, 8], [690, 46], [672, 66]], TK, { f: wolkig(hex('#ffe7a0'), GOLD, 24, 2), rund: 9, ao: 0.4, aoR: 6, glanz: 1, win: 1.5 }, 6);
  b.knopf(666, 52, 7.5, TK, ROT);
}

/** Große Schulterplatte (Sode) über dem Oberarm; hebt sich mit dem Arm. */
function sode(b: Figurenblatt, m: Abb, a: number): void {
  b.teil('brust');
  flaeche(b, [[530, 178], [566, 162], [616, 162], [648, 180], [650, 200], [600, 206], [534, 204]], m, { f: LACK, rund: 14, ao: 0.4 * a, a, glanz: 0.6, win: 0.1 });
  schuppen(b, m, [[540, 186, 1], [622, 184, 1], [634, 288, 1], [548, 294, 1]], { oben: [[542, 188], [622, 186]], unten: [[550, 290], [632, 285]], n: 5 }, SCHNUR, a);
  zug(b, [[541, 188, 3], [549, 292, 3]], m, GOLD, { a, glanz: 0.8 });
  zug(b, [[622, 186, 3], [633, 286, 3]], m, GOLD, { a, glanz: 0.8 });
}

const HAKAMA: RGB = hex('#e6dcc6'), HAKAMA_DUNKEL = hex('#8d8272');
export const shogun: Tracht = {
  kopf, krone, klinge: katana, wappen: monSchild, hand: hex('#3a2c26'),
  kragen: (b, h) => {
    b.teil('brust').zug([[610, 168, 7], [630, 196, 7], [640, 220, 5]], h.T, ELFENBEIN).zug([[620, 164, 5], [642, 190, 6], [650, 214, 4]], h.T, ROT);
    sode(b, h.T, 1);
  },
  schulter: (b, h, a, heb) => sode(b, schulterAbb(h, heb * 1.5), a),
  beinkleid: { hose: HAKAMA, schaft: LACK, schuh: LACK, stulpe: GOLD },
  aermel: {
    dick: 0.9, oben: { f: mix3(HAKAMA, HAKAMA_DUNKEL, 0.3) }, unten: { f: LACK }, stulpe: LACK, glanz: 0.6,
    zier: (b, m, a) => [628, 648, 668].forEach((x) => zug(b, [[...m(x, 316, 1), 3], [...m(x + 2, 346, 1), 3]], (u, v) => [u, v], GOLD, { a, glanz: 1 })),
  },
  tuch: SCHNUR,
  bein: (b, h) => {
    const { R, Q } = h;
    // Beinschiene und Sandale, darüber die weite Hose, unter dem Knie gebunden
    b.teil('bein').glied([[708, 560, 28], [694, 630, 26], [686, 680, 24]], R, { f: LACK, rund: 18, ao: 0.35, win: 1.6, glanz: 0.6 }).zug([[700, 590, 3], [686, 676, 3]], R, GOLD, { glanz: 1 });
    b.flaeche([[660, 668], [706, 664], [752, 692], [784, 708], [782, 724], [700, 726], [656, 718]], R, { f: ELFENBEIN, rund: 12, ao: 0.2, win: 0.3 }).zug([[658, 723, 4], [782, 724, 4]], R, hex('#6b4a2c')).zug([[728, 682, 3.4], [742, 716, 3.4]], R, ROT);
    buegel(b, h);
    b.flaeche([[540, 400], [640, 390], [714, 440], [752, 500], [750, 556], [716, 588], [672, 580], [640, 548], [580, 520], [536, 470]], Q, { f: wolkig(HAKAMA, HAKAMA_DUNKEL, 60, 8), rund: 34, ao: 0.45, win: 1.1 });
    b.falte([[650, 410, 6], [712, 480, 10], [724, 570, 8]], Q, 0.8, 11, 0.06).falte([[630, 420, 5], [680, 490, 8], [694, 576, 6]], Q, -0.8, 9, -0.16).falte([[600, 430, 5], [640, 490, 8], [664, 566, 6]], Q, 0.7, 9, 0.04);
  },
  rock: (b, h) => {
    const { Q, T } = h, bund = { ...SCHNUR };
    // Schurzplatten (Kusazuri) in zwei Lagen, dann der Brustpanzer
    schuppen(b.teil('rock'), Q, [[508, 340, 1], [584, 344, 1], [588, 474, 1], [500, 456, 1]], { oben: [[508, 344], [584, 348]], unten: [[502, 452], [586, 470]], n: 5 }, bund);
    schuppen(b, Q, [[590, 344, 1], [652, 338, 1], [706, 442, 1], [622, 482, 1]], { oben: [[592, 348], [652, 342]], unten: [[624, 476], [702, 440]], n: 5 }, bund);
    schuppen(b.teil('brust'), T, [[536, 184], [600, 176], [646, 192], [670, 240], [664, 300], [652, 350], [590, 362], [526, 352], [516, 280], [520, 222]], { oben: [[522, 226], [668, 224]], unten: [[528, 340], [654, 338]], n: 4 }, bund);
    b.zug([[520, 346, 10], [590, 359, 10], [656, 344, 10]], T, ELFENBEIN).zug([[628, 350, 7], [646, 372, 5], [650, 396, 3]], T, ELFENBEIN);
    b.zug([[592, 366, 6], [530, 352, 6], [456, 318, 6]], T, LACK, { glanz: 0.8 }).zug([[596, 368, 7], [600, 370, 7]], T, GOLD, { glanz: 1 });
  },
  umhang: { muster: (b, { U }) => mon(b, U, [318, 520], 62, ELFENBEIN, 7) },
};
