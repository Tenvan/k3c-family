// Schattenkrieger: nachtviolette Wickeltracht, rotes Halstuch und rote Schärpe, geschwärzte Armschienen. Der Meister trägt darüber Schulterplatten und einen zerfetzten Schattenschleier.
import { glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, neben, strecke, zwischen, type P2 } from '../foes/rig';
import { waffe, type Arm, type Bein, type Gerippe } from '../foes/skeleton';
import { hand } from '../foes-mine/zombieLimbs';
import { aermel, band, fransen, hosenbein, katana, platte, schuh } from './gear';
import { kopf, SCHATTEN, SCHATTEN_D, SCHATTEN_H } from './shadowHead';
import { KLINGE, type Schattenhaltung } from './shadowMoves';
import { fern, GOLD, LACK, LACK_D, lack, ROT, ROT_D, ROT_H, tuch } from './tones';

export type Schattengerippe = Gerippe<Schattenhaltung> & { ph: number };
/** Krieger oder Meister; `breit` streckt die Glieder. */
export interface Art { meister: boolean; breit: number }
export const KRIEGER: Art = { meister: false, breit: 1 };
export const MEISTER: Art = { meister: true, breit: 1.14 };

const KLINGENSTAHL = hex('#b9bdd6');
const WICKEL = hex('#2c2438');
const HANDSCHUH = hex('#3a3050');

/** Schattenschleier des Meisters: in lange Fetzen gerissen, am Saum löst er sich auf. */
function schleier(b: Fellblatt, g: Schattengerippe): void {
  const { brust: B, h, ph } = g, t0 = B(30, -104), t1 = B(-92, -60);
  for (let lage = 0; lage < 2; lage++) for (let i = 0; i < 7; i++) {
    const u = (i + lage * 0.5) / 7, a = zwischen(t1, t0, u), L = (lage ? 500 : 620) * (0.82 + 0.3 * Math.sin(i * 3.1 + lage) ** 2), p: Gl[] = [];
    for (let j = 0; j <= 7; j++) {
      const v = j / 7, w = ((-h.schw * (0.7 + 0.5 * v) - h.weh * 0.5 * v - 26 + 12 * u - 9 * v * Math.sin(6.283 * (ph - v * 0.7 - i * 0.13))) * Math.PI) / 180;
      p.push([a[0] + Math.sin(w) * L * v, Math.min(-8, a[1] + Math.cos(w) * L * v), mix(36, 20, v) * (j === 7 ? 0.05 : 1)]);
    }
    b.form(glied(p, 4), { f: tuch(mix3(SCHATTEN, hex('#6a3f8c'), lage * 0.4), SCHATTEN_D, 60 + i + lage * 9, a), rund: 22, lk: 0.62 + lage * 0.16, ao: 0.4, a: 0.94 });
    b.haar(p.map(([x, y, q], j) => [x - q * 0.3, y, j === 0 ? 2 : q * 0.16] as Gl), SCHATTEN_H, hex('#b45cd0'), { lk: 0.8, nk: 0.4, deck: 0.7 });
  }
}

/** Armschiene: geschwärzte Platte mit zwei Spitzen. */
function schiene(b: Fellblatt, a: Arm, lk: number, br: number): void {
  const { ellbogen: e, hand: h } = a, q = (t: number, v: number) => neben(e, h, t, v * br), w = strecke(e, h);
  b.form(kurve([q(0.3, -30), q(0.6, -28), q(0.92, -22), q(0.92, 10), q(0.6, 14), q(0.3, 16)] as Pt[]), { f: lack(fern(LACK, lk), LACK_D, 8, e), rund: 14, lk, ao: 0.5, win: w, glanz: 1 });
  b.haar([[...q(0.34, -20), 2], [...q(0.62, -19), 3], [...q(0.88, -14), 2]], SCHATTEN_H, undefined, { lk, glanz: 1 });
  for (const t of [0.42, 0.66]) b.haar([[...q(t, -26), 6], [...q(t - 0.1, -50), 0.8]], LACK, SCHATTEN_H, { lk, glanz: 1, fein: 0.5 });
}

function rumpf(b: Fellblatt, g: Schattengerippe, a: Art): void {
  const { brust: B, becken: P } = g, k = a.breit, s = (p: Pt[]): Pt[] => p.map(([x, y, e]) => [x * k, y, e ?? 0] as Pt), f = tuch(SCHATTEN, SCHATTEN_D, 11, B(0, 0));
  b.form(kurve([...F(s([[16, -108], [72, -92], [94, -30], [80, 66]]), B), ...F(s([[76, -76], [78, -6], [52, 40], [-50, 40], [-78, 0], [-70, -76]]), P), ...F(s([[-84, 56], [-92, -20], [-70, -92]]), B)] as Pt[]), { f, rund: 52, ao: 0.5, win: 1.3 });
  for (const [x0, y0, x1, y1, q] of [[-60, -70, -40, 90, -0.9], [-20, -80, -4, 90, 0.8], [30, -60, 30, 80, -0.8]]) b.wulst(glied(G([[x0 * k, y0, 7], [x1 * k, y1, 12]], B)), q, 12, q < 0 ? -0.26 : 0.14);
  // Kreuzkragen mit Kettenhemd darunter
  b.form(kurve(F(s([[24, -106], [72, -92], [84, -50], [56, -20]]), B)), { f: (x, y) => mix3(hex('#3b3a4c'), hex('#8f8fa8'), klemme(0.5 + 0.6 * Math.sin(x * 0.5) * Math.sin(y * 0.5))), rund: 8, ao: 0.4, aoR: 6, glanz: 0.7 });
  b.form(glied(G([[74 * k, -94, 12], [74 * k, -30, 13], [30 * k, 70, 12]], B)), { f: tuch(WICKEL, LACK_D, 12, B(0, 0)), rund: 9, ao: 0.4, aoR: 6 });
  b.form(glied(G([[6 * k, -108, 13], [44 * k, -34, 15], [84 * k, 50, 12]], B)), { f: tuch(WICKEL, LACK_D, 13, B(0, 0)), rund: 10, ao: 0.5, aoR: 8 });
}

/** Schöße und rote Schärpe mit wehenden Enden. */
function schaerpe(b: Fellblatt, g: Schattengerippe, a: Art): void {
  const { becken: P, h, ph } = g, k = a.breit, w = (-h.schw * 0.75 * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [u, c] = P(x * k, 0);
    return [u + Math.sin(w) * l + x * 0.2 * (l / 120), Math.min(-12, c + Math.cos(w) * l)];
  };
  b.form(kurve([P(-82 * k, -24), H(-88, 50), [...H(-92, 112), 1], [...H(-56, 96), 1], [...H(-30, 130), 1], [...H(6, 92), 1], [...H(40, 118), 1], [...H(86, 84), 1], H(86, 40), P(80 * k, -24)] as Pt[]), { f: tuch(SCHATTEN, SCHATTEN_D, 24, P(0, 0)), rund: 24, ao: 0.5, win: 1.6 });
  b.wulst(glied([[...H(-50, 10), 6], [...H(-52, 92), 10]]), -1, 12, -0.24);
  b.form(glied(G([[-82 * k, -28, 19], [0, -12, 22], [82 * k, -32, 19]], P)), { f: tuch(ROT, ROT_D, 41, P(0, 0)), rund: 14, ao: 0.6, aoR: 10 });
  b.wulst(glied(G([[-74 * k, -26, 4], [0, -8, 5], [76 * k, -30, 4]], P)), -0.9, 5, -0.3);
  for (const i of [0, 1]) band(b, { ort: P(-66 * k, -22), l: 210 - i * 50, b: 13, w: -h.schw * 1.1 - 16 - i * 14, ph, f: ROT, d: ROT_D, seed: i + 1, wellig: 0.35 });
}

/** Rotes Halstuch: Wulst am Hals, zwei lange Bahnen fliegen nach hinten. */
function halstuch(b: Fellblatt, g: Schattengerippe, a: Art, hinten: boolean): void {
  const { brust: B, h, ph } = g, k = a.breit;
  if (hinten) {
    for (const i of [1, 0]) band(b, { ort: B(-56 * k, -94), l: (a.meister ? 470 : 400) - i * 110, b: a.meister ? 24 : 20, w: -58 - h.schw * 0.75 - i * 14, ph, f: i ? mix3(ROT, ROT_D, 0.3) : ROT, d: ROT_D, seed: i * 2, wellig: 0.55, biegt: -8, lk: i ? 0.7 : 0.95 });
    return;
  }
  b.form(kurve(F([[-76 * k, -78], [-34, -120], [40, -122], [80 * k, -92], [62 * k, -62], [-10, -54], [-64 * k, -52]], B)), { f: tuch(ROT, ROT_D, 44, B(0, 0)), rund: 22, ao: 0.6, win: 0.1 });
  b.wulst(glied(G([[-60 * k, -72, 7], [0, -82, 9], [62 * k, -86, 6]], B)), -0.9, 9, -0.24);
  b.haar(G([[-50, -98, 3], [0, -108, 5], [50, -104, 3]], B), ROT_H, undefined, { deck: 0.7 });
}

/** Schulterschild des Meisters. */
function sode(b: Fellblatt, a: Arm, lk: number): void {
  const { schulter: s, ellbogen: e } = a, p = (t: number, v: number) => neben(s, e, t, v);
  platte(b, { ecken: [p(-0.24, -58), p(-0.24, 58), p(0.72, 66), p(0.72, -66)], n: 4, f: hex('#40305c'), schnur: ROT, kante: GOLD, bauch: -10, lk, seed: 6 });
}

export const maler = (a: Art) => (b: Fellblatt, g: Schattengerippe): void => {
  const { h, kopf: K } = g, k = a.breit, haelt = h.keule > 0.5 ? 1 : 0, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), farben = { hell: SCHATTEN, dunkel: SCHATTEN_D };
  const bein = (l: Bein, lk: number, seed: number) => {
    schuh(b, l, { k: 46, lk, seed, socke: SCHATTEN, riemen: ROT_D, lang: 0.9 });
    hosenbein(b, l, { ...farben, lk, seed: seed + 1, weit: 64 * k, wickel: WICKEL, band: ROT, bis: 0.24 });
  };
  const arm = (x: Arm, lk: number, seed: number) => {
    aermel(b, x, { ...farben, lk, seed, breit: 44 * k, hang: 0, weh: 0, bis: 0.16, wickel: WICKEL, band: SCHATTEN });
    schiene(b, x, lk, k);
    if (a.meister) sode(b, x, lk);
  };
  if (a.meister) schleier(b, g);
  halstuch(b, g, a, true);
  if (a.meister) katana(b, g.armF.hand, h.kwf, { l: KLINGE, breit: 16, griff: 60, band: ROT, lk: 0.8, stahl: KLINGENSTAHL });
  if (h.zeichen < 0.3) {
    arm(g.armF, 0.62, 3);
    hand(b, g.armF.hand, wF, 0.75, a.meister ? 1 : 0, tuch(HANDSCHUH, SCHATTEN_D, 5, g.armF.hand));
  }
  bein(g.beinF, 0.6, 12);
  bein(g.beinN, 1, 16);
  rumpf(b, g, a);
  schaerpe(b, g, a);
  kopf(b, K, a.meister);
  halstuch(b, g, a, false);
  if (!a.meister) fransen(b, g.brust(-70, -40), g.brust(-76, 80), { n: 6, l: 46, b: 7, w: -40 - h.schw, f: SCHATTEN, d: SCHATTEN_D, seed: 8 });
  katana(b, waffe(h), h.kwi, { l: KLINGE, breit: 17, griff: 64, band: ROT, stahl: KLINGENSTAHL });
  if (h.zeichen >= 0.3) {
    arm(g.armF, 0.8, 3);
    zeigt(b, g.armF.hand, h.kwi);
  }
  arm(g.armN, 1, 4);
  hand(b, g.armN.hand, wN, 1, haelt, tuch(HANDSCHUH, SCHATTEN_D, 6, g.armN.hand));
};

/** Handzeichen: Faust, Zeige- und Mittelfinger gestreckt an der Klinge. */
function zeigt(b: Fellblatt, o: P2, w: number): void {
  const r = (w * Math.PI) / 180, A = (x: number, y: number): P2 => [o[0] + Math.sin(r) * y - Math.cos(r) * x, o[1] + Math.cos(r) * y + Math.sin(r) * x], f = tuch(HANDSCHUH, SCHATTEN_D, 5, o);
  for (const x of [-8, 7]) b.form(glied(G([[x, 6, 8], [x * 0.9, 42, 7.5], [x * 0.8, 74, 5]], A)), { f: mix3(HANDSCHUH, SCHATTEN_H, 0.35), rund: 6, ao: 0.5, aoR: 5 });
  b.form(kurve(F([[-24, -22], [18, -24], [26, 4], [20, 22], [-20, 22], [-28, 0]], A)), { f, rund: 15, ao: 0.5 });
}
