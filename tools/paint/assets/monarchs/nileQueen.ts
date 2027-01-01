// Königin vom Nil: glatte schwarze Perücke mit Goldperlen, hohe blaue Krone der Nofretete, weißes Faltenkleid und ein Umhang mit den Federn der Isis.
import { glatt, hex, mix, mix3, type Pt, type RGB } from '../../core';
import type { Tracht } from '../king/attire';
import { zwischen, type Abb } from '../king/chain';
import { GOLD, GOLD_HELL, TUCH } from '../king/measures';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { anch, chepesch, KARNEOL, kragen, LAPIS, LEINEN, LEINEN_DUNKEL, reifen, TUERKIS, uraeus } from './nile';
import { antlitz, kleid, mieder, perlen, wolkig } from './parts';

const HAUT = hex('#d79a68'), HAUT_DUNKEL = hex('#8d5532'), SCHWARZ = hex('#17131c'), SCHIMMER = hex('#4a4a6c');
const LEINWAND = { f: (x: number, y: number): RGB => mix3(LEINEN, LEINEN_DUNKEL, 0.22 + 0.22 * Math.sin(x / 4.6 + y / 60)) };

const PERUECKE: Pt[] = [[528, 100], [534, 62], [556, 42], [596, 32], [638, 40], [662, 60], [661, 80, 1], [632, 82], [612, 92], [610, 140], [618, 206, 1], [588, 222], [552, 224], [512, 214, 1], [512, 156]];
function kopf(b: Figurenblatt, h: Haltung, r: () => number): void {
  const { TK, T } = h, m: Abb = (x, y) => zwischen(TK(x, y), T(x, y), glatt(130, 220, y) * 0.8);
  antlitz(b, h, { haut: HAUT, schatten: HAUT_DUNKEL, wange: hex('#d9785a'), lippe: hex('#a82c30'), auge: hex('#0c0a10'), braue: SCHWARZ, lid: hex('#0c0a10') });
  b.zug([[640, 88, 1.6], [656, 88, 1.8]], TK, TUERKIS);
  b.flaeche(PERUECKE, m, { f: mix3(SCHWARZ, SCHIMMER, 0.2), rund: 22, ao: 0.5, aoR: 9, win: 1.55, glanz: 0.5 });
  for (let i = 0; i < 30; i++) {
    const t = (i + r()) / 30, x = mix(520, 606, t), oben = mix(100, 58, t);
    b.zug([[x + 6, oben, 2.6], [x + 1, 140, 3], [mix(514, 616, t), 206 + 8 * Math.sin(t * 3.1), 2]], m, mix3(SCHWARZ, SCHIMMER, r() * r()));
  }
  // Pony und Goldperlen an den Spitzen
  for (let i = 0; i < 8; i++) b.zug([[614 + i * 6, 46 + i, 3], [617 + i * 6, 78 + i * 0.4, 2.4]], TK, mix3(SCHWARZ, SCHIMMER, r() * 0.6));
  perlen(b, m, [516, 210], [616, 204], 10, 4.4, GOLD_HELL, 14);
  b.knopf(612, 136, 5.5, TK, GOLD_HELL);
}

function krone(b: Figurenblatt, h: Haltung): void {
  const { TK } = h;
  b.teil('krone').flaeche([[540, 84], [524, 44], [498, 2], [474, -30, 1], [540, -56], [612, -60, 1], [636, -14], [656, 30], [666, 68, 1], [606, 82]], TK, { f: wolkig(hex('#2f5fc4'), hex('#142a6e'), 34, 7), rund: 24, ao: 0, win: 1.5, glanz: 0.5 });
  b.zug([[476, -31, 5], [540, -56, 5], [612, -60, 5]], TK, GOLD_HELL, { glanz: 1 });
  // Band um die Mitte: Gold, Karneol und Türkis im Wechsel
  b.zug([[508, 20, 8], [580, 4, 8.5], [644, 2, 8]], TK, GOLD, { glanz: 0.9 });
  for (let i = 0; i < 7; i++) b.zug([[514 + i * 20, 18 - i * 2.8, 4.4], [522 + i * 20, 16 - i * 2.6, 4.4]], TK, i % 2 ? TUERKIS : KARNEOL, { glanz: 0.8 });
  b.zug([[540, 82, 5], [606, 80, 6], [667, 66, 5]], TK, GOLD_HELL, { glanz: 1 });
  uraeus(b, TK, 664, 44);
}

/** Schwungfedern der Isis: Kiele aus Gold, zum Saum hin türkis und rot gefüllt. */
function federn(b: Figurenblatt, { U }: Haltung): void {
  const n = 9, spitze = (t: number): [number, number] => [mix(150, 442, t), mix(586, 606, t) + 34 * Math.sin(t * Math.PI)];
  for (let i = 0; i < n; i++) {
    const [x, y] = spitze((i + 0.5) / n), an = (k: number, w: number): [number, number, number] => [x + (570 - x) * k, y + (205 - y) * k, w];
    b.zug([an(0.5, 2.5), an(0.28, 10), an(0.08, 13), an(0.03, 6)], U, GOLD, { glanz: 0.5 });
    b.zug([an(0.46, 1), an(0.28, 6.5), an(0.1, 9), an(0.06, 3)], U, i % 3 === 1 ? KARNEOL : TUERKIS).zug([an(0.24, 3), an(0.12, 5.5)], U, LAPIS);
  }
}

export const nilkoenigin: Tracht = {
  kopf, krone, ...kragen, klinge: chepesch, wappen: anch, hand: HAUT, tuch: LEINWAND,
  beinkleid: { hose: LEINEN, schaft: HAUT, schuh: hex('#b88a44'), stulpe: GOLD },
  aermel: { dick: 0.66, oben: { f: HAUT }, unten: { f: mix3(HAUT, HAUT_DUNKEL, 0.12) }, stulpe: GOLD_HELL, glanz: 1, zier: (b, m, a) => reifen(b, m, a, 0.62) },
  bein: () => {},
  rock: (b, h) => {
    const { Q, R, T } = h;
    if (!b.thront) b.teil('bein').flaeche([[684, 676], [720, 670], [760, 694], [786, 710], [782, 724], [700, 726]], R, { f: HAUT, rund: 10, ao: 0.2, win: 0.3 }).zug([[700, 725, 4], [784, 724, 4]], R, GOLD).zug([[738, 684, 3], [728, 716, 3]], R, GOLD);
    kleid(b, h, { tuch: LEINWAND, saum: GOLD });
    mieder(b, h, LEINWAND);
    // Schärpe des Spielers: um die Hüfte, vorn zwei lange Enden
    const band = { stoff: 'rock', f: TUCH, rund: 12, ao: 0.4, aoR: 8 } as const;
    if (!b.thront) b.teil('bein').flaeche([[628, 356], [648, 352], [676, 440], [694, 560], [690, 640, 1], [660, 646, 1], [656, 540], [640, 430]], Q, { ...band, win: 1.35 }).zug([[660, 644, 5], [690, 638, 5]], Q, GOLD_HELL, { glanz: 1 });
    b.teil('brust').flaeche([[534, 334], [590, 346], [648, 332], [650, 358], [590, 372], [534, 360]], T, { ...band, win: 0.1 }).zug([[536, 361, 3], [590, 373, 3], [650, 359, 3]], T, GOLD).knopf(642, 350, 9, T, GOLD_HELL).knopf(642, 350, 5, T, LAPIS);
  },
  umhang: { muster: federn },
};
