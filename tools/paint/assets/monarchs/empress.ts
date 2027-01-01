// Fürstin von Sengoku: hüftlanges schwarzes Haar mit weißem Band, goldene Phönixkrone, Kimono mit Schleppärmeln in der Farbe des Spielers, roter Hakama und Kirschblüten.
import { hex, mix3, type Gl, type Pt } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { GOLD, GOLD_HELL, TUCH } from '../king/measures';
import type { Haltung } from '../king/pose';
import { buegel, schulterAbb } from '../king/rider';
import type { Figurenblatt } from '../king/sheet';
import { antlitz, flaeche, haarpracht, kleid, langhaar, mieder, scheitelhaar, WEISS, wolkig, zug } from './parts';
import { bluete, ELFENBEIN, katana, monSchild } from './sengoku';

const HAUT = hex('#fbdcc4'), HAAR = hex('#121018'), GLANZ = hex('#46466a'), ROT = hex('#b3202c'), KIMONO = { f: TUCH, stoff: 'rock' } as const;

function kopf(b: Figurenblatt, h: Haltung, r: () => number): void {
  const { TK } = h, m = langhaar(h);
  haarpracht(b, h, r, {
    form: [[546, 58], [592, 46], [606, 96], [594, 160], [588, 230], [580, 300], [566, 380], [540, 416, 1], [512, 398, 1], [512, 320], [508, 230], [516, 150], [528, 92]],
    hell: GLANZ, dunkel: HAAR, zahl: 34, ende: [380, 416], locke: 1.5,
  });
  // Weißes Band im Nacken, Enden flattern
  b.zug([[508, 252, 6.5], [548, 262, 7], [590, 250, 6]], m, WEISS).zug([[512, 256, 4.5], [490, 290, 4], [496, 328, 2.5]], m, WEISS).zug([[516, 258, 4.5], [504, 300, 4], [518, 340, 2.5]], m, WEISS);
  antlitz(b, h, { haut: HAUT, schatten: hex('#d8a690'), wange: hex('#f2a09a'), lippe: hex('#c01c2c'), auge: HAAR, braue: HAAR, lid: HAAR });
  scheitelhaar(b, h, r, GLANZ, HAAR);
  // Gerade geschnittene Strähne vor dem Ohr
  b.zug([[616, 70, 9], [608, 110, 9], [606, 158, 8.5]], TK, HAAR).zug([[620, 74, 2], [612, 116, 2.4], [610, 156, 2]], TK, GLANZ);
  bluete(b, TK, 570, 92, 17);
  bluete(b, TK, 590, 116, 12);
}

/** Sonnenscheibe zwischen Phönixschwingen, seitlich klimpern Perlschnüre. */
function krone(b: Figurenblatt, h: Haltung): void {
  const { TK } = h, gold = wolkig(GOLD_HELL, GOLD, 18, 4);
  b.teil('krone').zug([[546, 78, 3], [604, 86, 3.4], [662, 70, 3]], TK, HAAR, { a: 0.4 });
  const feder = (x: number, y: number, dx: number, dy: number) => b.flaeche([[x - 7, y, 1], [x + dx * 0.45 - 9, y + dy * 0.55], [x + dx, y + dy, 1], [x + dx * 0.55 + 8, y + dy * 0.45], [x + 8, y, 1]], TK, { f: gold, rund: 6, ao: 0.3, aoR: 4, glanz: 1, win: 1.5 }, 5);
  for (const [x, dx, dy] of [[560, -44, -44], [572, -34, -66], [586, -18, -78], [650, 30, -40], [642, 22, -60], [630, 10, -72]]) feder(x, 64, dx, dy);
  b.zug([[546, 72, 6.5], [604, 79, 7], [662, 63, 6.5]], TK, GOLD_HELL, { glanz: 1 });
  b.zug(Array.from({ length: 13 }, (_v, i): Gl => [612 + Math.cos(i * 0.5236) * 19, 18 + Math.sin(i * 0.5236) * 19, 5]), TK, GOLD_HELL, { glanz: 1 }).knopf(612, 18, 15, TK, ROT);
  for (const [x, y] of [[552, 84], [562, 88], [650, 76]]) for (let i = 0; i < 4; i++) b.knopf(x - i * 0.6, y + i * 9, 3.2, TK, i % 2 ? ROT : GOLD_HELL);
}

/** Kragenlagen des Kimonos und die Schulternaht. */
function kragen(b: Figurenblatt, m: Abb, a: number): void {
  flaeche(b.teil('brust'), [[534, 186], [566, 168], [606, 166], [636, 180], [644, 206], [612, 226], [566, 228], [530, 216]], m, { ...KIMONO, rund: 22, ao: 0.4 * a, a, win: 0.3 });
  [ELFENBEIN, ROT, GOLD].forEach((f, i) => zug(b, [[592 - i * 7, 160 + i * 5, 5], [622 - i * 3, 182 + i * 5, 5.5], [650 - i * 4, 224 + i * 6, 5]], m, f, { a }));
}
const AERMEL: Pt[] = [[584, 312], [640, 320], [694, 326], [702, 400], [694, 498, 1], [648, 520], [606, 502, 1], [600, 410]];
const HAKAMA = { f: wolkig(hex('#c22a34'), hex('#6c0f1c'), 60, 9) };

export const fuerstin: Tracht = {
  kopf, krone, klinge: katana, wappen: monSchild, hand: HAUT, tuch: KIMONO,
  kragen: (b, h) => kragen(b, h.T, 1),
  schulter: (b, h, a, heb) => kragen(b, schulterAbb(h, heb), a),
  beinkleid: { hose: hex('#a8222e'), schaft: ELFENBEIN, schuh: ELFENBEIN, stulpe: ROT },
  bein: () => {},
  aermel: {
    dick: 0.72, stulpe: ELFENBEIN, unten: KIMONO,
    // Schleppärmel mit weißem und rotem Futter, unten Blüten
    vorArm: (b, m, a) => {
      const lage = (d: number) => AERMEL.map(([x, y, e]): Pt => [x + d, y + d * 0.8, e]);
      b.flaeche(lage(8), m, { f: ELFENBEIN, rund: 8, ao: 0.4 * a, a }).flaeche(lage(4), m, { f: ROT, rund: 8, ao: 0, a }).flaeche(AERMEL, m, { ...KIMONO, rund: 20, ao: 0.1, a, win: 1.5 });
      b.falte([[624, 330, 5], [630, 500, 9]], m, 0.7 * a, 10, 0.08).falte([[660, 332, 5], [668, 500, 8]], m, -0.7 * a, 9, -0.12);
      if (a > 0.5) [[630, 478, 15], [664, 450, 13], [676, 490, 11], [632, 430, 9]].forEach(([x, y, r]) => bluete(b, m, x, y, r));
    },
  },
  rock: (b, h) => {
    const { Q, R, T } = h;
    if (!b.thront) {
      b.teil('bein').flaeche([[684, 670], [722, 664], [758, 692], [786, 708], [784, 724], [700, 726]], R, { f: ELFENBEIN, rund: 12, ao: 0.2, win: 0.3 }).zug([[694, 725, 4], [784, 725, 4]], R, hex('#5a3a24'));
      buegel(b, h);
    }
    kleid(b, h, { tuch: HAKAMA, saum: mix3(ROT, HAAR, 0.4) });
    // Schoß des Kimonos über dem Hakama
    b.teil('rock').flaeche([[524, 338], [648, 334], [676, 392], [694, 452], [640, 480], [560, 470], [506, 430]], Q, { ...KIMONO, rund: 26, ao: 0.4, win: 1.1 }).zug([[508, 432, 4.5], [560, 471, 4.5], [640, 481, 4.5], [694, 453, 4.5]], Q, ELFENBEIN);
    bluete(b, Q, 566, 440, 14);
    bluete(b, Q, 640, 446, 12);
    mieder(b, h, KIMONO);
    // Breiter Obi mit Schleife im Rücken
    b.teil('brust').flaeche([[520, 296], [590, 306], [656, 294], [652, 356], [590, 370], [522, 358]], T, { f: wolkig(GOLD_HELL, hex('#b8792e'), 16, 5), rund: 18, ao: 0.4, win: 0.1, glanz: 0.5 });
    b.zug([[521, 328, 4.5], [590, 340, 5], [654, 326, 4.5]], T, ROT);
    b.flaeche([[528, 312], [488, 276], [462, 300], [474, 344], [526, 338]], T, { f: GOLD, rund: 14, ao: 0.4, win: 0.6, glanz: 0.5 }).flaeche([[526, 334], [488, 356], [476, 412, 1], [508, 402], [534, 350]], T, { f: GOLD, rund: 12, ao: 0.3, win: 1.4, glanz: 0.5 }).knopf(526, 330, 11, T, ROT);
  },
  umhang: {
    muster: (b, { U }) => {
      b.zug([[420, 420, 3], [340, 500, 5], [230, 560, 6], [150, 580, 4]], U, hex('#5a3a34')).zug([[330, 506, 3], [340, 570, 3.5], [320, 620, 2]], U, hex('#5a3a34'));
      const alle: [number, number, number][] = [[400, 446, 18], [346, 490, 21], [292, 520, 18], [240, 566, 22], [176, 566, 17], [340, 562, 19], [318, 614, 20], [396, 530, 15], [268, 612, 15], [420, 590, 13]];
      for (const [x, y, r] of alle) bluete(b, U, x, y, r);
    },
  },
};
