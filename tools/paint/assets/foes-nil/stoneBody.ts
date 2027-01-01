// Steinwächter: lebende Statue aus behauenen Sandsteinblöcken. Zwischen den Blöcken und in den Rissen glimmt türkise Glut, in der Faust liegt ein Hammer aus Tempelstein.
import { glied, hex, kurve, mix, mix3, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { waffe, type Arm, type Bein } from '../foes/skeleton';
import { bruch } from '../foes-cave/glimmer';
import type { Trollgerippe } from '../foes-cave/trollBody';
import { block, furche, kante, scharten, spalt, SPALT } from './stoneSkin';
import { kopf } from './stoneHead';
import { fleck, GOLD, gold, KARNEOL, LAPIS, TUERKIS, zeile } from './tones';

/** Hammer von der führenden Hand bis zur Mitte des Kopfs, so lang wie die Keule des Trolls. */
export const HAMMER = 560;
/** Achse eines Glieds: x entlang in Einheiten, y quer dazu. */
const laengs = (a: P2, c: P2): Abb => kreuz(a, (strecke(a, c) * 180) / Math.PI);
const weite = (a: P2, c: P2) => Math.hypot(c[0] - a[0], c[1] - a[1]);

/** Gelenk: dunkle Kugel, aus der Glut dringt. */
const gelenk = (b: Fellblatt, p: P2, r: number, lk: number) => b.form(glied([[p[0] - 3, p[1], r], [p[0] + 3, p[1], r]]), { f: mix3(SPALT, hex('#1d6f6c'), 0.45), rund: r * 0.7, lk: lk * 0.8, ao: 0.4 });

function bein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, O = laengs(h, k), U = laengs(k, a), o = weite(h, k), u = weite(k, a), A = kreuz(a, l.dreh);
  gelenk(b, a, 50, lk);
  block(b, [[-88, 50, 1], [-92, -10, 1], [-64, -44, 1], [34, -46, 1], [96, -8, 1], [126, 24, 1], [126, 50, 1]], { K: A, lk, rund: 24 });
  for (const x of [62, 88, 112]) furche(b, [[x - 8, 12, 2], [x, 48, 5]], A, 0.8);
  gelenk(b, k, 66, lk);
  block(b, [[20, -66, 1], [u * 0.5, -72], [u - 24, -62, 1], [u - 24, 58, 1], [u * 0.5, 74], [20, 70, 1]], { K: U, lk, rund: 34, win: 1.5 });
  b.form(glied(G([[u - 50, -66, 12], [u - 46, 0, 15], [u - 50, 64, 12]], U)), { f: gold(seed, a), rund: 12, lk, ao: 0.6, aoR: 10, glanz: 0.6 });
  block(b, [[-30, -92, 1], [o * 0.5, -94], [o + 8, -76, 1], [o + 20, 0], [o + 8, 76, 1], [o * 0.5, 96], [-30, 96, 1]], { K: O, lk, rund: 42, win: 1.5 });
  if (lk > 0.8) {
    scharten(b, O, [20, -60, o, 60], 4, seed);
    scharten(b, U, [30, -40, u - 70, 40], 3, seed + 1);
    kante(b, [[10, -88, 2], [o * 0.5, -90, 5], [o, -74, 3]], O);
    kante(b, [[26, -62, 2], [u * 0.5, -68, 5], [u - 66, -62, 3]], U);
  }
}

/** Steinerne Faust: Block mit vier Fingerquadern. */
function faust(b: Fellblatt, h: P2, w: number, lk: number, s = 1): void {
  const K0 = kreuz(h, (w * 180) / Math.PI), K: Abb = (x, y) => K0(x * s, y * s);
  block(b, [[-34, -58, 1], [40, -66, 1], [64, -40, 1], [66, 46, 1], [40, 66, 1], [-34, 58, 1]], { K, lk, rund: 24, hell: 0.05 });
  for (let i = 0; i < 4; i++) block(b, [[26, -60 + i * 31, 1], [80, -58 + i * 30, 1], [92, -44 + i * 30], [80, -32 + i * 30, 1], [26, -32 + i * 31, 1]], { K, lk, rund: 11, rau: 0.25, hell: 0.05 });
  block(b, [[-10, -76, 1], [44, -84, 1], [66, -66], [44, -52, 1], [-10, -50, 1]], { K, lk, rund: 12, rau: 0.25 });
}

function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, O = laengs(s, e), U = laengs(e, h), o = weite(s, e), u = weite(e, h);
  gelenk(b, s, 84, lk);
  gelenk(b, e, 54, lk);
  gelenk(b, h, 46, lk);
  block(b, [[30, -70, 1], [u * 0.4, -80], [u - 28, -60, 1], [u - 28, 56, 1], [u * 0.4, 76], [26, 66, 1]], { K: U, lk, rund: 36, win: 1.5 });
  // Armreif mit Steinen
  b.form(glied(G([[u * 0.72, -68, 20], [u * 0.74, 0, 23], [u * 0.72, 64, 20]], U)), { f: gold(seed, h), rund: 18, lk, ao: 0.65, aoR: 12, glanz: 0.7 });
  for (const [i, v] of [-38, -4, 30].entries()) b.form(glied(G([[u * 0.735 - 5, v, 11], [u * 0.735 + 5, v, 11]], U)), { f: [LAPIS, KARNEOL, TUERKIS][i], rund: 9, lk, ao: 0.4, aoR: 6, glanz: 0.9 });
  block(b, [[-50, -96, 1], [o * 0.4, -92], [o - 30, -66, 1], [o - 26, 68, 1], [o * 0.4, 88], [-40, 96, 1], [-84, 40], [-84, -40]], { K: O, lk, rund: 46, win: 1.5 });
  for (const t of [0.36, 0.42]) furche(b, [[o * t, -88, 4], [o * t + 6, 0, 6], [o * t, 86, 4]], O, 0.9);
  if (lk < 0.8) return;
  scharten(b, O, [-30, -60, o * 0.9, 60], 5, seed + 1);
  scharten(b, U, [40, -50, u * 0.6, 50], 3, seed + 2);
  kante(b, [[-40, -90, 3], [o * 0.4, -87, 6], [o - 34, -64, 3]], O);
  kante(b, [[36, -66, 3], [u * 0.4, -75, 6], [u * 0.64, -68, 3]], U);
}

/** Gekreuzte Zeichen auf der Brust: eingemeißelte Kartusche. */
function kartusche(b: Fellblatt, B: Abb): void {
  const K: Abb = (x, y) => B(118 + x, 70 + y);
  for (const p of [[[-34, -70, 4], [-44, 0, 5], [-34, 70, 4]], [[34, -74, 4], [44, -4, 5], [34, 64, 4]], [[-34, -72, 4], [0, -86, 5], [34, -76, 4]], [[-34, 72, 4], [0, 80, 5], [34, 66, 4]]] as Gl[][]) furche(b, p, K, 1);
  b.strich(G([[-12, -44, 7], [12, -46, 7]], K), LAPIS, { nur: true, a: 0.8 }).strich(G([[0, -24, 5], [0, 14, 6]], K), KARNEOL, { nur: true, a: 0.8 }).strich(G([[-20, -12, 5], [20, -14, 5]], K), KARNEOL, { nur: true, a: 0.8 }).strich(G([[-20, 34, 5], [-4, 28, 6], [8, 38, 6], [22, 30, 5]], K), LAPIS, { nur: true, a: 0.8 });
}

function rumpf(b: Fellblatt, g: Trollgerippe): void {
  const { brust: B, becken: P } = g;
  b.form(kurve([...F([[-110, -60], [150, -60], [140, 190]], B), ...F([[130, 20], [-130, 20]], P)]), { f: mix3(SPALT, hex('#1d6f6c'), 0.4), rund: 60, lk: 0.7, ao: 0.3 });
  // Bauchblock und die mächtige Brust
  block(b, [...F([[-120, 96, 1], [156, 88, 1]], B), ...F([[146, -40, 1], [140, 34, 1], [-136, 34, 1], [-146, -40, 1]], P)].map(([x, y, e]) => [x - B(0, 100)[0], y - B(0, 100)[1], e] as Pt), { K: kreuz(B(0, 100), 0), lk: 0.96, rund: 46, win: 1.5 });
  for (const y of [122, 158]) furche(b, [[20, y, 3], [90, y + 8, 6], [150, y - 2, 3]], B, 0.8);
  block(b, [[-206, -190, 1], [-60, -240], [110, -236], [232, -176, 1], [252, -50], [190, 88, 1], [20, 106], [-160, 92, 1], [-228, -40]], { K: B, lk: 1, rund: 74, win: 1.3 });
  b.wulst(glied(G([[60, -90, 60], [150, -80, 56]], B)), 0.45, 36, 0.1);
  furche(b, [[10, 4, 4], [110, 22, 7], [200, -6, 4]], B, 0.9);
  furche(b, [[112, -130, 4], [122, -40, 6], [116, 20, 3]], B, 0.8);
  scharten(b, B, [-150, -170, 180, 80], 9, 77);
  kante(b, [[-198, -186, 4], [-60, -234, 8], [84, -224, 6]], B);
  kartusche(b, B);
}

/** Steinerner Halskragen mit Resten von Gold und Farbe. */
function kragen(b: Fellblatt, B: Abb): void {
  const ring = (r: number, d: number, f: Parameters<Fellblatt['form']>[1]['f']) => b.form(glied(G([[20 - 176 * r, -196 + 40 * r, d * 0.8], [20 - 100 * r, -196 + 116 * r, d], [30, -196 + 148 * r, d], [30 + 104 * r, -196 + 120 * r, d], [30 + 168 * r, -196 + 50 * r, d * 0.8]], B)), { f, rund: d * 0.8, ao: 0.6, aoR: 10, glanz: 0.45, win: 0.2 });
  ring(1, 21, gold(51, B(0, 0)));
  ring(0.77, 18, fleck(LAPIS, hex('#8a7a66'), 60, 3, B(0, 0)));
  ring(0.55, 17, gold(52, B(0, 0)));
  ring(0.35, 15, fleck(KARNEOL, hex('#9a7a5a'), 60, 4, B(0, 0)));
  for (const t of zeile(-0.85, 0.85, 8)) b.form(glied(G([[26 + 164 * t, -24 - 116 * t * t, 11], [26 + 170 * t, -8 - 120 * t * t, 9]], B)), { f: GOLD, rund: 10, ao: 0.5, aoR: 7, glanz: 0.6 });
}

/** Schurz aus Stein: Falten als Furchen, in der Mitte die steife Bahn mit Farbresten. */
function schurz(b: Fellblatt, g: Trollgerippe): void {
  const { h, becken: P } = g, w = (-h.schw * 0.5 * Math.PI) / 180, K: Abb = (x, y) => P(x + Math.sin(w) * Math.max(0, y), y);
  block(b, [[-158, -36, 1], [160, -36, 1], [188, 120, 1], [60, 138], [-60, 138], [-186, 120, 1]], { K, lk: 1, rund: 40, win: 1.5, rau: 0.3 });
  for (const x of zeile(-140, 150, 9)) if (x < 10 || x > 100) furche(b, [[x, -6, 3], [x * 1.1, 60, 5], [x * 1.18, 118, 4]], K, 0.9);
  block(b, [[16, -30, 1], [100, -30, 1], [120, 166, 1], [58, 184, 1], [0, 166, 1]], { K, lk: 1, rund: 18, hell: 0.1, rau: 0.2 });
  for (const [i, y] of [10, 44, 78, 112, 146].entries()) b.strich(G([[14, y, 11], [58, y + 6, 13], [108, y, 11]], K), [LAPIS, GOLD, KARNEOL][i % 3], { nur: true, ao: 0.4, aoR: 6, a: 0.85 });
  b.form(glied(G([[-162, -32, 20], [0, -16, 24], [164, -34, 20]], K)), { f: gold(74, P(0, 0)), rund: 18, ao: 0.65, aoR: 12, glanz: 0.6 });
  b.form(glied(G([[52, -20, 20], [62, -20, 20]], K)), { f: LAPIS, rund: 15, ao: 0.5, aoR: 8, glanz: 0.9 });
}

/** Hammer: Bronzeschaft, der Kopf ist ein behauener Tempelstein mit Goldbändern und Zeichen. w = Richtung vom Griff zum Kopf. */
function hammer(b: Fellblatt, ort: P2, w: number): void {
  const A = kreuz(ort, 180 - w), K: Abb = (x, y) => {
    const [u, v] = A(x, y);
    return [u, Math.min(-5, v)];
  };
  b.form(glied(G([[0, 150, 20], [0, -HAMMER + 60, 22]], K)), { f: fleck(hex('#8a5030'), hex('#3c2016'), 30, 5, ort), rund: 17, ao: 0.6, win: ((90 - w) * Math.PI) / 180, glanz: 0.3 });
  for (const y of [146, 90, -90, -200, -310, -400]) b.form(glied(G([[0, y - 9, 26], [0, y + 9, 26]], K)), { f: GOLD, rund: 16, ao: 0.5, aoR: 9, glanz: 0.7 });
  const H: Abb = (x, y) => K(x, y - HAMMER + 20);
  block(b, [[-164, -84, 1], [-150, -98, 1], [150, -98, 1], [166, -82, 1], [166, 80, 1], [150, 94, 1], [-150, 94, 1], [-164, 80, 1]], { K: H, lk: 1, rund: 32, hell: 0.05 });
  for (const x of [-104, 104]) b.form(glied(G([[x, -96, 19], [x + 3, 0, 22], [x, 92, 19]], H)), { f: gold(8, ort), rund: 16, ao: 0.65, aoR: 10, glanz: 0.7 });
  // Zeichen: Auge, Wasser, Anch
  b.strich(G([[-58, -30, 6], [-20, -52, 9], [20, -52, 9], [58, -28, 6]], H), LAPIS, { nur: true, ao: 0.4, aoR: 6 }).strich(G([[-50, -18, 4], [0, 0, 7], [52, -18, 4]], H), LAPIS, { nur: true, ao: 0.4, aoR: 6 });
  b.form(glied(G([[-5, -28, 15], [5, -28, 15]], H)), { f: TUERKIS, rund: 11, ao: 0.4, aoR: 5, glanz: 0.9 });
  b.strich(G([[-60, 42, 6], [-36, 28, 6], [-12, 44, 6], [12, 28, 6], [36, 44, 6], [60, 30, 6]], H), KARNEOL, { nur: true, ao: 0.4, aoR: 6 });
  kante(b, [[-150, -94, 4], [0, -94, 7], [150, -94, 4]], H);
  scharten(b, H, [-150, -80, 150, 80], 4, 91);
}

const BRUCH = {
  brust: [bruch([[-20, -226], [-70, -140], [-30, -70], [-90, 10], [-60, 96]], 9, 3), bruch([[-30, -70], [50, -50], [96, 10], [70, 92]], 7, 5), bruch([[-190, -40], [-130, -60], [-90, 10]], 6, 7)],
  arm: [bruch([[-60, -30], [-10, 30], [40, -10], [90, 50], [130, 30], [190, 66]], 5.5, 11)],
  unter: [bruch([[40, -30], [90, 20], [150, -10]], 6, 13)],
  bein: [bruch([[20, -50], [70, 0], [120, -20], [170, 40]], 7, 17)],
  kopf: [bruch([[-30, -156], [-10, -110], [18, -96]], 5, 19), bruch([[30, -4], [14, 30], [36, 62], [16, 110]], 6, 23)],
};
/** Alle Risse in Weltlage, für Spalt und Glut. */
export function risse(g: Trollgerippe): Gl[][] {
  const { brust: B, armN: a, beinN: l } = g;
  return [...BRUCH.brust.map((p) => G(p, B)), ...BRUCH.arm.map((p) => G(p, laengs(a.schulter, a.ellbogen))), ...BRUCH.unter.map((p) => G(p, laengs(a.ellbogen, a.hand))), ...BRUCH.bein.map((p) => G(p, laengs(l.huefte, l.knie))), ...BRUCH.kopf.map((p) => G(p, kopfkreuz(g)))];
}
/** Kopfkreuz der Statue, etwas größer als das des Trolls. */
export const kopfkreuz = (g: Trollgerippe): Abb => (x, y) => g.kopf(x * 1.02, y * 1.02);

export function male(b: Fellblatt, g: Trollgerippe): void {
  const { h, brust: B } = g, zwei = h.zwei > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), [brust, [oben], [unter], [schenkel], haupt] = [0, 3, 4, 5, 6].map((i, n) => risse(g).slice(i, [3, 4, 5, 6, 8][n]));
  if (h.kvorn < 0.5) hammer(b, waffe(h), h.kwi);
  arm(b, g.armF, 0.55, 31);
  if (!zwei) faust(b, zwischen(g.armF.ellbogen, g.armF.hand, 1.04), wF, 0.6);
  bein(b, g.beinF, 0.55, 12);
  bein(b, g.beinN, 1, 16);
  spalt(b, schenkel);
  rumpf(b, g);
  for (const p of brust) spalt(b, p);
  schurz(b, g);
  kragen(b, B);
  kopf(b, kopfkreuz(g), h.maul);
  for (const p of haupt) spalt(b, p);
  if (h.kvorn > 0.5) hammer(b, waffe(h), h.kwi);
  arm(b, g.armN, 1, 41);
  spalt(b, oben);
  spalt(b, unter);
  faust(b, g.armN.hand, wN, 1, mix(1.04, 1, h.zwei));
  if (zwei) faust(b, neben(g.armF.ellbogen, g.armF.hand, 1, 0), wF, 0.85, 0.94);
}
