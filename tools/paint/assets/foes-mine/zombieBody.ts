// Zombie: gebeugter Rumpf im zerrissenen Hemd, freiliegende Rippen, Hosenträger und Gurt; dazu die Reihenfolge aller Teile. Einheiten: gebeugt rund 900 hoch.
import { glied, hex, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, plus, richtung, strecke, type Abb, type P2 } from '../foes/rig';
import { waffe, type Gerippe, type Mass, type Waffenhaltung } from '../foes/skeleton';
import { stoff } from '../foes/tones';
import { ALT, BLATT, fetzen, hacke, rostig } from './miner';
import { kopf } from './zombieHead';
import { arm, bein, DUNKEL, faul, hand, HEMD, HEMD_D, HEMD_H, schulterkreuz } from './zombieLimbs';

/** `gl` = Abstand der Hand vom Hackenblatt: Der Stiel gleitet durch die Faust. `schleif` 1 = das Blatt schleift am Boden nach, `steckt` 1 = die vordere Spitze steckt vorn im Boden. */
export interface Zombiehaltung extends Waffenhaltung { gl: number; schleif: number; steckt: number }
export type Zombiegerippe = Gerippe<Zombiehaltung>;
export const MASS: Mass = { bein: [206, 200], arm: [184, 184], rumpf: 236, schulterN: [-66, -84], schulterF: [78, -84], huefteN: [-34, 26], huefteF: [40, 18], knoechel: 56, ballen: 82, ferse: 46 };
const LEDER = hex('#6a4630');
const LEDER_D = hex('#241712');
/** Die Weste ist dunkler als die Ärmel, damit sich der Arm vom Leib löst. */
const WESTE = hex('#574448');
const WESTE_D = hex('#1f191f');
/** Schmale helle Linie, mit der sich der Rücken vom braunen Dunkel der Mine löst. */
const KANTE = hex('#cdbfb4');
const STAUB = hex('#d8ccb2');

/** Vordere Spitze des Blatts; sie eilt dem Stiel voraus. `q` = Abstand von der Mitte, negativ am hinteren Ende. */
export const spitze = (h: Zombiehaltung, q = BLATT): P2 => plus(plus(waffe(h), richtung(h.kwi, h.gl - (66 * Math.abs(q)) / BLATT)), richtung(h.kwi - 90, q));

/** Hemd über dem Buckel: Falten laufen von der Schulter zum Gurt, auf dem Rücken liegt Steinstaub. */
function hemd(b: Fellblatt, B: Abb, P: Abb): void {
  const r = zufall(17), W = (p: Gl[]) => glied(G(p, B));
  b.form(kurve([...F([[36, -142], [84, -118], [106, -60], [96, 20], [82, 90]], B), ...F([[84, -24], [84, 28], [0, 40], [-80, 28], [-86, -26]], P), ...F([[-112, 90], [-134, 0], [-122, -86], [-70, -136], [-16, -150]], B)]), { f: stoff(WESTE, WESTE_D, 54, 11, B(0, 0)), rund: 70, ao: 0.55, win: 1.4 });
  b.wulst(W([[-70, -96, 34], [-94, -20, 32]]), 0.55, 30, 0.12);
  for (const [p, k] of [[[[-40, -110, 6], [-64, 10, 13], [-52, 130, 10]], -1], [[[-10, -90, 7], [-22, 40, 13], [-20, 150, 10]], 0.8], [[[30, -80, 6], [10, 60, 12], [16, 160, 9]], -1], [[[-104, -30, 6], [-100, 60, 10], [-84, 150, 8]], -0.8]] as [Gl[], number][]) b.wulst(W(p), k, 12, k < 0 ? -0.3 : 0.16);
  b.strich(G([[-58, -132, 2], [-98, -100, 5], [-122, -50, 6], [-129, 14, 5.5], [-110, 92, 2]], B), KANTE, { a: 0.85 });
  // Quer gestauchte Falten über dem Gurt
  for (const [y, x] of [[-20, -60], [-34, 6], [-12, 44]]) b.wulst(glied(G([[x - 26, y, 4], [x, y + 9, 8], [x + 28, y + 2, 4]], P)), -0.9, 7, -0.26);
  for (let i = 0; i < 44; i++) {
    const t = r(), x = mix(-126, 40, t), y = -146 + 60 * (1 - t) ** 1.7 * 1.4 + r() * 34, l = 8 + r() * 16;
    b.haar(G([[x, y, 4], [x - l * 0.6, y + l, 1]], B), STAUB, undefined, { deck: 0.3 + 0.35 * r(), nk: 0.2 });
  }
}

/** Aufgerissene Brust: dunkle Höhle, darin drei Rippen, der Stoff franst am Rand. */
function rippen(b: Fellblatt, B: Abb): void {
  const r = zufall(19);
  b.feinform(kurve(F([[20, -84, 1], [58, -92], [98, -64, 1], [92, -10], [98, 44, 1], [64, 66, 1], [38, 40, 1], [22, 54, 1], [18, 0], [4, -40, 1]], B)), { f: DUNKEL, rund: 14, ao: 0, lk: 0.4, nur: true });
  for (let i = 0; i < 4; i++) {
    const y = -70 + i * 32;
    b.feinform(glied(G([[14, y + 6, 6], [44, y + 17, 9.5], [78, y + 9, 9], [94, y - 7, 6]], B)), { f: mix3(hex('#e2d6b0'), hex('#a08c68'), i * 0.2), rund: 8, ao: 0.6, aoR: 7, lk: 0.95, nur: true, glanz: 0.2 }, 0.8);
  }
  for (let i = 0; i < 12; i++) {
    const t = i / 11, x = 8 + 14 * Math.sin(i * 2.1), y = mix(-88, 56, t);
    b.haar(G([[x - 6, y, 6], [x + 14 + r() * 12, y + 8, 0.8]], B), HEMD_H, HEMD, { nk: 0.7, deck: 0.9 });
  }
}

/** Hosenträger über der Schulter, Gurt mit Rostschnalle, darunter der ausgefranste Hemdsaum. */
function gurt(b: Fellblatt, B: Abb, P: Abb, schw: number): void {
  const leder = stoff(LEDER, LEDER_D, 24, 41, P(0, 0));
  fetzen(b, { a: P(-88, 6), b: P(6, 26), l: 128, schwung: schw - 4, f: [HEMD, HEMD_D], lk: 0.95, seed: 43, zacken: 4 });
  fetzen(b, { a: P(-14, 24), b: P(86, 4), l: 104, schwung: schw + 3, f: [mix3(HEMD, HEMD_D, 0.25), HEMD_D], lk: 0.95, seed: 47, zacken: 4 });
  b.feinform(glied([...G([[-26, -146, 11], [-46, -70, 13], [-48, 40, 13]], B), ...G([[-44, 0, 12]], P)]), { f: leder, rund: 9, ao: 0.55, aoR: 8, win: 1.5, glanz: 0.3 }, 0.6);
  b.form(glied(G([[-90, 2, 15], [-10, 22, 17], [88, 0, 15]], P)), { f: leder, rund: 12, ao: 0.6, aoR: 9, win: 0.1, glanz: 0.3 });
  b.strich(G([[-86, -8, 2], [-10, 10, 4], [84, -10, 2]], P), hex('#b98a5c'), { a: 0.7 });
  b.feinform(kurve(F([[30, -4], [68, -10], [72, 22], [34, 30]], P)), { f: rostig(ALT, P(0, 0), 18, 0.4), rund: 9, glanz: 0.9, ao: 0.5, aoR: 6 });
  b.strich(G([[42, 6, 3], [60, 2, 3], [62, 16, 3]], P), LEDER_D);
}

/** Nacken zwischen Rücken und Kopf mit Sehnen, davor der offene Kragen. */
function hals(b: Fellblatt, g: Zombiegerippe): void {
  const { brust: B, kopf: K } = g, f = faul(B(0, 0), 30), sehne = (p: Pt[]) => p;
  b.feinform(glied([[...B(0, -96), 54], [...B(46, -132), 44], [...K(-52, 22), 44]]), { f, rund: 26, ao: 0.5, win: strecke(B(0, -96), K(-52, 22)) });
  b.wulst(glied([[...B(40, -100), 7], [...K(-30, 46), 5]]), 0.9, 6, 0.18).wulst(glied([[...B(16, -120), 7], [...K(-60, 30), 5]]), -0.8, 7, -0.25);
  b.form(kurve(F(sehne([[-74, -132], [-20, -164], [36, -160], [78, -126, 1], [86, -92, 1], [48, -112], [6, -122], [-44, -108, 1], [-60, -116]]), B)), { f: stoff(HEMD, HEMD_D, 26, 57, B(0, 0)), rund: 14, ao: 0.55, aoR: 10, win: 0.3 });
  b.strich(G([[-60, -138, 2], [-16, -156, 5], [40, -150, 3]], B), HEMD_H, { a: 0.7 });
}

export function male(b: Fellblatt, g: Zombiegerippe): void {
  const { h, brust: B, becken: P } = g, haelt = h.keule > 0.5, vorn = h.kvorn > 0.5, zwei = h.zwei > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), werkzeug = () => hacke(b, waffe(h), h.kwi, h.gl, ALT);
  if (!vorn) werkzeug();
  if (!vorn || !zwei) {
    arm(b, g.armF, 0.66, 3);
    hand(b, g.armF.hand, wF, 0.72, zwei ? 1 : 0);
  }
  bein(b, g.beinF, 0.62, 12, false);
  bein(b, g.beinN, 1, 16, true);
  hemd(b, B, P);
  rippen(b, B);
  gurt(b, B, P, -h.schw);
  hals(b, g);
  if (vorn && zwei) arm(b, g.armF, 0.66, 3);
  kopf(b, g.kopf, h.maul);
  if (vorn) werkzeug();
  if (vorn && zwei) hand(b, g.armF.hand, wF, 0.72, 1);
  arm(b, g.armN, 1, 4);
  hand(b, g.armN.hand, wN, 1, haelt ? 1 : 0);
  schulterstaub(b, schulterkreuz(g.armN, h.bw));
}

/** Helle Brösel auf der nahen Schulter: Er ist gerade erst aus dem Geröll gekrochen. */
function schulterstaub(b: Fellblatt, S: Abb): void {
  const r = zufall(29);
  for (let i = 0; i < 9; i++) {
    const x = mix(-50, 44, r()), y = -46 + 0.013 * x * x + r() * 20;
    b.haar(G([[x, y, 4.5], [x + (r() - 0.5) * 16, y + 9, 1.5]], S), STAUB, undefined, { deck: 0.35 + 0.4 * r(), nk: 0.3 });
  }
}
