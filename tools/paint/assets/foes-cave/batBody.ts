// Leib und Kopf der Fledermaus: struppiger Pelz, helle Mähne, riesige Ohren, Nasenblatt, Rachen mit vier Fängen.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, richtung, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { zottel } from '../foes/shag';
import { stoff, type Farbe } from '../foes/tones';
import { fluegel } from './batWing';
import type { Fluggerippe, P3 } from './batPose';

const PELZ = hex('#a58e94');
const PELZ_D = hex('#48363f');
const PELZ_H = hex('#f6e2c4');
const OHR = hex('#a56d74');
const OHR_I = hex('#f2b9ae');
const SCHNAUZE = hex('#bb998b');
const RACHEN = hex('#3a0c1c');
const ZAHN = hex('#efe4c8');
const KRALLE = hex('#c3b592');

const ton = (r: () => number, hell: number): RGB => (r() < hell ? mix3(PELZ, PELZ_H, r() * 0.85) : mix3(PELZ_D, PELZ, r()));

/** Hinterbeine mit gespreizten Krallen und der kurze Schwanz in seiner Haut. */
function hinten(b: Fellblatt, g: Fluggerippe): void {
  const ende = g.ort([-300, -40, 0]), haut: Farbe = stoff(OHR, PELZ_D, 40, 21, ende);
  b.form(kurve([g.ort([-120, 0, 34]), g.ort([-230, -36, 46]), [...ende, 1], g.ort([-230, -36, -46]), g.ort([-120, 0, -34])] as Pt[]), { f: haut, rund: 14, lk: 0.7, ao: 0.2 });
  for (const [i, [x, y]] of g.fuesse.entries()) {
    const s = i ? -1 : 1, h = g.ort([-150, -30, s * 34]), w = strecke(h, [x, y]), lk = i ? 0.6 : 0.95;
    b.feinform(glied([[...h, 20], [...zwischen(h, [x, y], 0.5), 12], [x, y, 9]]), { f: stoff(PELZ, PELZ_D, 24, 22, h), rund: 11, lk, ao: 0.3, win: w });
    for (const v of [-0.5, 0, 0.5]) b.haar([[x, y, 6], [x + Math.cos(w + v) * 22, y + Math.sin(w + v) * 22, 5], [x + Math.cos(w + v * 0.4 + 0.5) * 42, y + Math.sin(w + v * 0.4 + 0.5) * 42, 0.8]], KRALLE, KRALLE, { lk, fein: 0.7 });
  }
}

/** Rumpf: Eiform im Raum, darüber Fell in Lagen von hinten nach vorn. */
function rumpf(b: Fellblatt, g: Fluggerippe): void {
  const mitte: [number, number, number][] = [[-186, -18, 34], [-120, -12, 66], [-30, -2, 86], [66, 10, 84], [140, 26, 62]], linie = mitte.map(([x, y, w]) => [...g.ort([x, y, 0]), w] as [number, number, number]);
  const w = strecke(g.ort([0, 0, 0]), g.ort([-100, 0, 0])), r = zufall(31), o = g.ort([0, 0, 0]);
  b.form(glied(linie), { f: stoff(PELZ, PELZ_D, 46, 5, o), rund: 52, ao: 0.5, win: w });
  const quer: P2 = [-Math.sin(w), Math.cos(w)], grad = 90 - (w * 180) / Math.PI;
  for (let i = 0; i < 120; i++) {
    const t = i / 119, x = mix(-170, 150, t) + (r() - 0.5) * 30, v = (r() - 0.5) * 1.9, dick = 84 * Math.sqrt(klemme(1 - ((x + 10) / 200) ** 2)), p: P3 = [x, 0, 0], q = g.ort(p);
    zottel(b, { ort: [q[0] + quer[0] * v * dick, q[1] + quer[1] * v * dick], w: grad + v * 34 + (r() - 0.5) * 30, l: 34 + r() * 30, b: 8, f: ton(r, 0.3 + 0.5 * t), lk: 1 - 0.18 * Math.abs(v), deck: 0.9 });
  }
  // Helles Brustfell, nach unten hängend
  for (let i = 0; i < 26; i++) {
    const q = g.ort([mix(40, 150, r()), mix(-6, -46, r()), (r() - 0.5) * 60]);
    lichtzottel(b, q, -20 + (r() - 0.5) * 40, 30 + r() * 26, 9, mix3(PELZ, PELZ_H, 0.4 + 0.6 * r()), 0.95);
  }
}

/** Zottel, die sich dem Licht von oben zuwendet: Brust und Mähne lägen sonst im Dunkel des Bauchs. */
function lichtzottel(b: Fellblatt, ort: P2, w: number, l: number, breit: number, f: RGB, lk: number): void {
  const [dx, dy] = richtung(w, l);
  b.haar([[...ort, breit], [ort[0] + dx * 0.5, ort[1] + dy * 0.5, breit * 0.72], [ort[0] + dx, ort[1] + dy, 0.8]], f, f, { lk, n: [0.1, -0.42], glanz: 0.15 });
}

/** Mähne um den Hals, hell gegen den dunklen Leib. */
function maehne(b: Fellblatt, g: Fluggerippe): void {
  const r = zufall(33), K = g.kopf;
  for (let q = 0; q < 2; q++) for (let i = 0; i < 24; i++) {
    const t = i / 23, w = mix(-2.3, 0.7, t) + 0.4, rad = 60 - q * 18, a = K(-16 + Math.cos(w + 2.2) * rad, 8 + Math.sin(w + 2.2) * rad), z = K(-16 + Math.cos(w + 2.2) * (rad + 70), 14 + Math.sin(w + 2.2) * (rad + 70));
    lichtzottel(b, a, 90 - (strecke(a, z) * 180) / Math.PI + (r() - 0.5) * 34, 34 + r() * 26, 11, ton(r, q ? 0.95 : 0.7), 0.9 + 0.1 * q);
  }
}

function ohr(b: Fellblatt, K: Abb, fern: boolean, legt: number): void {
  const Q = kreuz(K(fern ? 30 : -34, -44), (strecke(K(0, 0), K(1, 0)) * 180) / Math.PI + (fern ? 14 : -20) - legt * (fern ? 60 : 46)), lk = fern ? 0.7 : 1;
  b.feinform(kurve(F([[-34, 16], [-46, -44], [-34, -110], [-6, -164, 1], [22, -112], [36, -50], [30, 14]], Q)), { f: stoff(OHR, PELZ_D, 40, 34, K(0, 0)), rund: 16, lk, ao: 0.4, aoR: 9, win: 1.5 });
  b.feinform(kurve(F([[-18, 8], [-26, -44], [-18, -98], [-4, -136, 1], [12, -96], [20, -44], [16, 8]], Q)), { f: (x, y) => mix3(OHR_I, hex('#7a4048'), klemme(fbm(x / 18 + 9, y / 18 + 9, 2, 35) * 1.8 - 0.6)), rund: 12, lk: lk * 0.95, ao: 0 });
  for (const y of [-30, -60, -88]) b.haar(G([[-16, y, 2.6], [0, y + 8, 2.6], [12, y, 1]], Q), PELZ_D, PELZ_D, { lk, deck: 0.5, nk: 0.2 });
  for (const v of [-24, 0, 24]) zottel(b, { ort: Q(v, 14), w: -180 + v + 10, l: 30, b: 9, f: mix3(PELZ, PELZ_H, 0.4), lk });
}

/** K = Kopfkreuz: x zur Nase, y nach unten. Halb zum Betrachter gedreht. */
function kopf(b: Fellblatt, g: Fluggerippe): void {
  const K = g.kopf, { maul } = g.h, m = K(0, 0), r = zufall(36), fein = (p: Pt[], f: Farbe | RGB, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f, rund, ao, lk, aoR: 8, win: 0.4 }, 0.8);
  const auf = maul * 34, pelz = stoff(mix3(PELZ, PELZ_H, 0.25), PELZ_D, 34, 37, m);
  // Unterkiefer und Rachen zuerst, der Oberkopf liegt darüber
  fein([[-10, 40], [30, 46 + auf], [62, 40 + auf], [74, 28 + auf * 0.8], [60, 22], [0, 20]], mix3(SCHNAUZE, PELZ_D, 0.45), 14, 0.4, 0.9);
  fein([[-2, 24], [34, 30 + auf * 0.86], [62, 28 + auf * 0.8], [74, 20], [40, 10]], RACHEN, 6, 0, 0.6);
  for (const [x, l] of [[34, 15], [60, 12]]) b.haar(G([[x, 32 + auf * 0.8, 5], [x + 2, 32 + auf * 0.8 - l, 0.8]], K), ZAHN, ZAHN, { fein: 0.9 });
  b.form(kurve(F([[-62, 10], [-60, -34], [-24, -62], [24, -60], [58, -34], [70, -8], [60, 18], [20, 30], [-30, 40]], K)), { f: pelz, rund: 40, ao: 0.5, aoR: 12, win: 0.8 });
  for (let i = 0; i < 26; i++) {
    const u = r(), v = r(), a = K(mix(-54, 30, u), mix(-52, 24, v));
    zottel(b, { ort: a, w: mix(-120, -60, u) + (r() - 0.5) * 50 - (g.kopfW * 180) / Math.PI, l: 22 + r() * 16, b: 6, f: ton(r, 0.45), deck: 0.85 });
  }
  // Schnauze mit Nasenblatt, Brauen
  fein([[14, -2], [40, -16], [74, -14], [90, 4], [86, 22], [58, 30], [24, 26]], stoff(SCHNAUZE, hex('#5d413f'), 22, 38, m), 16, 0.45);
  fein([[62, -8], [68, -36, 1], [80, -10], [86, 2], [74, 6]], hex('#8f5f5c'), 7, 0.4);
  for (const [x, y] of [[72, 4], [84, 5]]) fein([[x - 4, y - 3], [x + 4, y - 3], [x + 3, y + 4], [x - 3, y + 4]], hex('#1a0a10'), 3, 0, 0.4);
  for (const [x, l] of [[42, 30], [76, 26], [54, 12], [64, 11]]) b.haar(G([[x, 22, l > 20 ? 6.5 : 4], [x + 1, 22 + l * 0.6, l > 20 ? 4.5 : 3], [x - 1, 22 + l, 0.8]], K), ZAHN, ZAHN, { fein: 0.95 });
  for (const [x, w] of [[24, 17], [66, 11]]) fein([[x - w, -18], [x, -30], [x + w, -20], [x + w * 0.6, -12], [x - w * 0.6, -10]], hex('#120a10'), 5, 0.2, 0.4);
  for (const p of [[[4, -38, 5], [24, -36, 7], [42, -24, 4]], [[56, -30, 4], [68, -34, 5], [82, -30, 2]]]) b.haar(G(p as [number, number, number][], K), PELZ_D, PELZ, { fein: 0.7 });
}

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 25, v: -20, l: 12, w: 0.35 }, { u: 67, v: -21, l: 8, w: -0.3 }];

export function male(b: Fellblatt, g: Fluggerippe): void {
  fluegel(b, g.fern, 0.72);
  ohr(b, g.kopf, true, g.h.ohr);
  hinten(b, g);
  rumpf(b, g);
  fluegel(b, g.nah, 1);
  maehne(b, g);
  ohr(b, g.kopf, false, g.h.ohr);
  kopf(b, g);
}
