// Mumie: Leib ganz aus Leinenbinden, goldener Brustkragen, Königsschurz mit Lapis, wehende Bindenenden. Haltung und Schläge teilt sie mit dem Zombie.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { waffe, type Arm, type Bein } from '../foes/skeleton';
import type { Zombiegerippe } from '../foes-mine/zombieBody';
import { hand } from '../foes-mine/zombieLimbs';
import { kopf } from './mummyHead';
import { axt, ende, goldton, leinen, reif, wickel, zeile } from './mummyWrap';
import { FUGE, GOLD, GOLD_D, LAPIS } from './tones';

const KARNEOL = hex('#b3452c');
const DUERR = (o: P2) => (x: number, y: number): RGB => mix3(hex('#a98a5e'), hex('#4c3426'), klemme(fbm((x - o[0]) / 18 + 9, (y - o[1]) / 18 + 9, 2, 5) * 2 - 0.55));

/** Umwickelter Fuß, rollt über den Ballen ab. */
function fuss(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const A = kreuz(l.knoechel, l.dreh), f = leinen(l.knoechel, seed, lk);
  b.form(kurve(F([[-42, -30], [4, -40], [46, -14], [92, 14], [100, 36], [84, 52], [-44, 52], [-56, 24]], A)), { f, rund: 22, lk, ao: 0.4, win: 0.4 });
  for (const [x, y, u, v] of [[74, 0, 82, 46], [44, -18, 48, 48], [14, -36, 10, 46], [-40, -8, -20, 48]]) b.haar(G([[x, y, 2], [(x + u) / 2 + 8, (y + v) / 2, 4], [u, v, 2]], A), FUGE, FUGE, { nk: 0.3, deck: 0.7, lk });
}

function bein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l;
  fuss(b, l, lk, seed);
  b.form(glied([[...h, 56], [...zwischen(h, k, 0.5), 50], [...k, 38], [...zwischen(k, a, 0.4), 38], [...a, 27]]), { f: DUERR(k), rund: 30, lk: lk * 0.85, ao: 0.45 });
  wickel(b, { a: k, b: a, breit: (t) => mix(41, 30, t), n: 6, seed: seed + 10, lk, von: 0.14, bis: 1.06 });
  wickel(b, { a: h, b: k, breit: (t) => mix(60, 42, t), n: 6, seed: seed + 20, lk, von: 0, bis: 1.08 });
}

/** Arm: Binden bis zum Handgelenk, Goldreif am Oberarm, lose Bahn am Ellbogen. */
function arm(b: Fellblatt, a: Arm, lk: number, seed: number, w: number, ph: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a;
  ende(b, { ort: neben(e, h, 0.1, 16), l: 160, b: 16, w, ph, seed: seed + 2, lk: lk * 0.9 });
  b.form(glied([[...s, 46], [...e, 32], [...zwischen(e, h, 0.4), 32], [...h, 21]]), { f: DUERR(e), rund: 24, lk: lk * 0.85, ao: 0.5 });
  wickel(b, { a: e, b: h, breit: (t) => mix(35, 23, t), n: 6, seed: seed + 30, lk, von: 0.02, bis: 0.96 });
  wickel(b, { a: s, b: e, breit: (t) => mix(50, 35, t), n: 6, seed: seed + 40, lk, von: -0.18, bis: 1.06 });
  reif(b, s, e, 0.52, 47, lk);
}

/** Rumpf: eingefallener Bauch, Binden quer, zwei Bahnen über Kreuz, ein Riss zeigt die Rippen. */
function rumpf(b: Fellblatt, g: Zombiegerippe): void {
  const { brust: B, becken: P } = g, u = P(0, 10), o = B(-6, -130);
  b.form(kurve([...F([[36, -142], [84, -118], [104, -60], [90, 20], [66, 90]], B), ...F([[72, -24], [78, 28], [0, 40], [-74, 28], [-74, -26]], P), ...F([[-100, 90], [-130, 0], [-122, -86], [-70, -136], [-16, -150]], B)]), { f: DUERR(B(0, 0)), rund: 66, ao: 0.55, win: 1.4, lk: 0.9 });
  wickel(b, { a: o, b: u, breit: (t) => (mix(100, 78, t) + 16 * Math.sin(Math.PI * klemme(t * 1.5))) * mix(0.62, 1, klemme(t * 4)), n: 9, seed: 90, lk: 1, schief: 0.9, von: 0.06, bis: 1.02 });
  b.form(glied(G([[-92, -104, 17], [-40, -140, 20], [22, -146, 20], [70, -124, 14]], B)), { f: leinen(B(0, 0), 96), rund: 16, ao: 0.6, aoR: 10, win: 0.3 });
  b.feinform(kurve(F([[20, -46, 1], [58, -56], [90, -30, 1], [82, 14], [60, 40, 1], [30, 22], [12, -10, 1]], B)), { f: hex('#140c0e'), rund: 12, ao: 0, lk: 0.4, nur: true });
  for (let i = 0; i < 3; i++) b.feinform(glied(G([[16, -34 + i * 24, 6], [48, -24 + i * 24, 8], [86, -36 + i * 24, 6]], B)), { f: mix3(hex('#d8c08a'), hex('#8a6a44'), i * 0.3), rund: 8, ao: 0.6, aoR: 7, nur: true }, 0.8);
  for (const p of [[[-104, -40, 15], [-20, 30, 18], [60, 120, 14]], [[92, 40, 13], [10, 90, 16], [-80, 110, 13]]] as Gl[][]) {
    b.form(glied(G(p, B)), { f: leinen(B(0, 0), 97), rund: 14, ao: 0.65, aoR: 10, win: 0.7, nur: true });
  }
}

/** Breiter Halskragen aus Goldperlen, Lapis und Karneol. */
function kragen(b: Fellblatt, B: Abb): void {
  const ring = (r: number, d: number, f: RGB | ((x: number, y: number) => RGB), glanz: number) => b.form(glied(G([[-104 * r - 6, -118 + 50 * r, d * 0.8], [-52 * r, -128 + 96 * r, d], [16, -130 + 112 * r, d], [72 * r + 10, -128 + 92 * r, d], [100 * r + 4, -130 + 60 * r, d * 0.7]], B)), { f, rund: d * 0.8, ao: 0.5, aoR: 7, glanz, win: 0.2 });
  ring(1, 15, goldton(51, B(0, 0)), 0.6);
  ring(0.8, 12, LAPIS, 0.5);
  ring(0.6, 12, goldton(52, B(0, 0)), 0.6);
  ring(0.4, 11, KARNEOL, 0.5);
  ring(0.2, 14, goldton(53, B(0, 0)), 0.6);
  // Tropfen am Rand
  for (const t of zeile(-0.9, 0.9, 8)) b.form(glied(G([[2 + 98 * t, 2 - 44 * t * t, 8], [2 + 100 * t, 14 - 46 * t * t, 7]], B)), { f: t > -0.2 && t < 0.2 ? LAPIS : GOLD, rund: 7, ao: 0.4, aoR: 5, glanz: 0.6 });
}

/** Schurz: kurzer Faltenrock aus Leinen, Goldgürtel, vorn die steife Bahn mit Lapis. */
function schurz(b: Fellblatt, g: Zombiegerippe): void {
  const { becken: P, h } = g, w = (-h.schw * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, 0);
    return [a + Math.sin(w * (0.6 + l / 300)) * l + x * 0.12 * (l / 160), Math.min(-10, c + Math.cos(w) * l)];
  };
  b.form(kurve([P(-88, -8), H(-98, 80), H(-100, 168), H(-50, 182), H(10, 176), H(70, 184), H(98, 160), H(94, 70), P(86, -8)]), { f: leinen(P(0, 0), 71), rund: 32, ao: 0.6, win: 1.6 });
  for (const x of zeile(-78, 80, 7)) b.wulst(glied([[...H(x, 20), 4], [...H(x * 1.04, 100), 6], [...H(x * 1.08, 172), 5]]), -1, 8, -0.3);
  b.haar([-96, -48, 8, 68, 96].map((x, i) => [...H(x, [156, 170, 164, 172, 150][i]), 6] as Gl), LAPIS, LAPIS, { nk: 0.5, deck: 0.85 });
  b.form(kurve([P(20, 6), H(8, 90), H(0, 196), H(38, 214), H(78, 192), H(72, 90), P(64, 4)]), { f: goldton(72, P(0, 0)), rund: 14, ao: 0.6, win: 1.6, glanz: 0.4 });
  for (const l of [40, 78, 116, 154]) b.strich([[...H(18, l), 6], [...H(40, l + 6), 8], [...H(66, l), 6]], l % 3 ? LAPIS : KARNEOL, { ao: 0.3, aoR: 4, nur: true });
  b.form(glied(G([[-90, -4, 16], [-10, 14, 18], [88, -6, 16]], P)), { f: goldton(74, P(0, 0)), rund: 13, ao: 0.6, aoR: 9, glanz: 0.6 });
  b.form(glied(G([[40, 6, 15], [46, 6, 15]], P)), { f: LAPIS, rund: 11, ao: 0.5, aoR: 6, glanz: 0.8 });
  b.strich(G([[-86, 8, 3], [-10, 28, 4], [84, 6, 3]], P), GOLD_D, { a: 0.8, nur: true });
}

/** Phase der wehenden Enden: hängt an der Haltung, damit sie im Umlauf aufgeht. */
export type Mumiengerippe = Zombiegerippe & { ph: number };

export function male(b: Fellblatt, g: Mumiengerippe): void {
  const { h, brust: B, ph } = g, haelt = h.keule > 0.5, vorn = h.kvorn > 0.5, zwei = h.zwei > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), weht = 20 + h.schw * 1.6, r = zufall(3);
  const haut = (p: P2, lk: number) => leinen(p, 80 + Math.round(r() * 3), lk), werkzeug = () => axt(b, waffe(h), h.kwi, h.gl);
  ende(b, { ort: B(-96, -70), l: 320, b: 20, w: weht + 14, ph, seed: 1, lk: 0.7 });
  if (!vorn) werkzeug();
  if (!vorn || !zwei) {
    arm(b, g.armF, 0.62, 3, weht, ph);
    hand(b, g.armF.hand, wF, 0.72, zwei ? 1 : 0, haut(g.armF.hand, 0.72));
  }
  ende(b, { ort: g.becken(-70, 16), l: 250, b: 19, w: weht, ph, seed: 2, lk: 0.75 });
  bein(b, g.beinF, 0.6, 12);
  bein(b, g.beinN, 1, 16);
  rumpf(b, g);
  schurz(b, g);
  b.form(glied([[...B(0, -96), 50], [...B(46, -132), 42], [...g.kopf(-46, 26), 42]]), { f: leinen(B(0, 0), 83, 0.8), rund: 26, ao: 0.5, lk: 0.8, win: 0.6 });
  kragen(b, B);
  if (vorn && zwei) arm(b, g.armF, 0.62, 3, weht, ph);
  kopf(b, g.kopf, h.maul, h.schw, ph);
  if (vorn) werkzeug();
  if (vorn && zwei) hand(b, g.armF.hand, wF, 0.72, 1, haut(g.armF.hand, 0.72));
  arm(b, g.armN, 1, 4, weht, ph);
  hand(b, g.armN.hand, wN, 1, haelt ? 1 : 0, haut(g.armN.hand, 1));
}
