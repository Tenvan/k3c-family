// Königin von Britannien: feuerrote Lockenmähne, Goldreif mit Smaragd und Schwanenschwingen, Torques, Karotuch mit Fibel, blaue Kriegsbemalung und Knotenband am Umhang.
import { hex, type Pt, type RGB } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL, TUCH } from '../king/measures';
import type { Haltung } from '../king/pose';
import { buegel, schulterAbb } from '../king/rider';
import type { Figurenblatt } from '../king/sheet';
import { drachenschild, karo, knotenband, lichtschwert, SMARAGD } from './britain';
import { antlitz, flaeche, haarpracht, kleid, mieder, scheitelhaar, wolkig, zug } from './parts';

const HAAR = hex('#f0662a'), DUNKEL = hex('#8e2410'), HAUT = hex('#ffd6b8'), WAID = hex('#2f6fd0'), LEDER = hex('#6e4226');
const KLEID = { f: TUCH, stoff: 'rock' } as const, KARO = karo(hex('#2f6b45'), hex('#123a2c'), hex('#e8c65a')), FEDER: RGB = [0.98, 0.96, 0.92];

function kopf(b: Figurenblatt, h: Haltung, r: () => number): void {
  const { TK } = h;
  haarpracht(b, h, r, {
    form: [[544, 56], [592, 42], [610, 96], [602, 150], [612, 210], [596, 262], [604, 310, 1], [566, 330], [536, 372, 1], [518, 330], [480, 334, 1], [484, 270], [470, 226, 1], [496, 180], [504, 120], [520, 82]],
    hell: HAAR, dunkel: DUNKEL, zahl: 44, ende: [290, 366], locke: 17, dick: 5,
  });
  antlitz(b, h, { haut: HAUT, schatten: hex('#cf8f6c'), wange: hex('#f09070'), lippe: hex('#b03c34'), auge: hex('#1f5a44'), braue: hex('#9a3a18') });
  // Waid: drei Striche auf der Wange
  b.zug([[624, 108, 3], [652, 112, 3.2]], TK, WAID).zug([[622, 119, 3], [648, 123, 3.2]], TK, WAID).zug([[622, 130, 2.6], [642, 134, 2.8]], TK, WAID);
  scheitelhaar(b, h, r, HAAR, DUNKEL);
  for (let i = 0; i < 7; i++) b.zug([[612 - i * 5, 86 + i * 11, 5.5], [602 - i * 5, 92 + i * 11, 5]], TK, i % 2 ? HAAR : hex('#c4481c'));
}

function krone(b: Figurenblatt, h: Haltung): void {
  const { TK } = h, gold = wolkig(GOLD_HELL, GOLD, 18, 6);
  // Schwinge: Federn vom Reif nach hinten oben
  b.teil('krone');
  for (const [dx, dy, x, y] of [[-64, -12, 562, 66], [-72, -44, 568, 60], [-56, -78, 576, 56], [-26, -100, 586, 54]] as const) {
    b.flaeche([[x + 8, y + 6, 1], [x + dx * 0.6 + dy * 0.16, y + dy * 0.6 - dx * 0.16], [x + dx, y + dy, 1], [x + dx * 0.6 - dy * 0.16, y + dy * 0.6 + dx * 0.16], [x + 14, y + 12, 1]], TK, { f: FEDER, rund: 8, ao: 0.45, aoR: 6, win: 1.8 }, 5);
    b.zug([[x + 6, y + 6, 1.4], [x + dx * 0.85, y + dy * 0.85, 0.8]], TK, hex('#8f8a84'));
  }
  b.zug([[548, 82, 7], [604, 88, 7.5], [663, 72, 7]], TK, hex('#1a0f0c'), { a: 0.35 }).zug([[548, 77, 7], [604, 83, 7.5], [663, 67, 7]], TK, GOLD_HELL, { glanz: 1 });
  knotenband(b, TK, [[612, 81], [652, 71]], 3, hex('#9a6a1c'), 8);
  b.flaeche([[634, 70, 1], [640, 46], [652, 26, 1], [662, 44], [668, 66, 1]], TK, { f: gold, rund: 8, ao: 0.3, aoR: 4, glanz: 1, win: 1.5 }, 5).knopf(652, 54, 7, TK, SMARAGD);
  b.knopf(582, 72, 12, TK, GOLD_HELL).knopf(582, 72, 6, TK, SMARAGD);
}

/** Karotuch über der Schulter, davor der offene Halsreif. */
function schultertuch(b: Figurenblatt, m: Abb, a: number): void {
  const form: Pt[] = [[522, 184], [558, 166], [606, 166], [640, 182], [660, 214], [640, 246], [600, 266], [554, 268], [510, 248], [500, 214]];
  flaeche(b.teil('brust'), form, m, { f: KARO, rund: 24, ao: 0.5 * a, a, win: 1.3 });
  for (let i = 0; i < 9; i++) zug(b, [[514 + i * 16, 250 + 16 * Math.sin((i / 8) * 3.14), 3], [512 + i * 16, 262 + 16 * Math.sin((i / 8) * 3.14), 1]], m, i % 2 ? GOLD : hex('#2f6b45'), { a });
}

export const boudica: Tracht = {
  kopf, krone, klinge: lichtschwert(SMARAGD), wappen: drachenschild, hand: HAUT, tuch: KLEID,
  kragen: (b, h) => {
    schultertuch(b, h.T, 1);
    b.zug([[582, 172, 6], [606, 190, 7], [632, 188, 7], [644, 176, 6]], h.T, GOLD_HELL, { glanz: 1 }).knopf(646, 174, 7.5, h.T, GOLD_HELL).knopf(638, 224, 12, h.T, GOLD_HELL).knopf(638, 224, 6, h.T, SMARAGD);
  },
  schulter: (b, h, a, heb) => schultertuch(b, schulterAbb(h, heb), a),
  beinkleid: { hose: LEDER, schaft: LEDER, schuh: LEDER, stulpe: GOLD },
  bein: () => {},
  aermel: {
    dick: 0.74, unten: { f: HAUT }, stulpe: GOLD_HELL, glanz: 1,
    // Goldspirale und Waid am Unterarm
    zier: (b, m, a) => {
      for (const [x, f] of [[626, WAID], [642, WAID], [664, GOLD], [674, GOLD_HELL]] as const) zug(b, [[...m(x - 3, 318, 1), 2.8], [...m(x + 3, 350, 1), 2.8]], (u, v) => [u, v], f, { a, glanz: f === WAID ? 0 : 1 });
    },
  },
  rock: (b, h) => {
    const { Q, R, T } = h;
    if (!b.thront) {
      b.teil('bein').flaeche([[684, 664], [722, 656], [760, 690], [788, 708], [784, 724], [700, 726]], R, { f: LEDER, rund: 12, ao: 0.2, win: 0.3 });
      buegel(b, h);
    }
    kleid(b, h, { tuch: KLEID, saum: GOLD, muster: () => knotenband(b, Q, [[560, 640], [604, 668], [656, 660], [700, 674], [738, 660]], 9, GOLD_HELL, 30) });
    mieder(b, h, KLEID);
    // Geschnürtes Ledermieder über dem Kleid
    b.teil('brust').flaeche([[532, 276], [590, 286], [664, 274], [648, 352], [590, 366], [536, 356]], T, { f: wolkig(hex('#8a5532'), hex('#4a2a18'), 20, 4), rund: 22, ao: 0.4, win: 1.4, glanz: 0.3 });
    for (let i = 0; i < 4; i++) b.zug([[624, 290 + i * 17, 2.4], [644, 300 + i * 17, 2.4]], T, GOLD_HELL).zug([[644, 288 + i * 17, 2.4], [624, 302 + i * 17, 2.4]], T, GOLD_HELL);
    b.zug([[534, 346, 7], [590, 358, 7.5], [648, 344, 7]], T, GOLD, { glanz: 0.9 });
    // Plaid fällt hinten von der Schulter über die Hüfte
    b.flaeche([[520, 240], [552, 256], [556, 340], [548, 420, 1], [500, 430, 1], [506, 330]], Q, { f: KARO, rund: 18, ao: 0.4, win: 1.3 });
  },
  umhang: {
    muster: (b, { U }) => knotenband(b, U, [[150, 556], [200, 576], [250, 600], [300, 606], [350, 622], [400, 606], [440, 590]], 12, GOLD_HELL, 40),
  },
};
