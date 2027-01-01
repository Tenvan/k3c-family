// Knochensamurai: Gebein des Skeletts, darüber die Reste einer Rüstung – halber Brustpanzer, Schulterschilde, Hüftplatten – und das zerrissene Rückenbanner. Einheiten: stehend rund 1000 hoch.
import { glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { waffe, type Arm, type Bein } from '../foes/skeleton';
import { arm, bein, gebein, GRAU, hand, HOHL, TIEF, wirbel } from '../foes-cave/skeletonBones';
import type { Knochengerippe } from '../foes-cave/skeletonBody';
import { fransen, platte } from './gear';
import { kopf } from './bonesHead';
import { GOLD, GOLD_D, lack, LACK_D, ROT, ROT_D, STAHL, STAHL_D, STAHL_H, tuch } from './tones';

export type Samuraigerippe = Knochengerippe & { ph: number };
/** Naginata: Abstand von der nahen Hand bis zur Spitze und bis zum Ende des Schafts. */
export const LANZE = 640;
const SCHAFT = 330;
export const PANZER = hex('#2c5a60');
const SCHNUR = hex('#c98a3c');

function naginata(b: Fellblatt, o: P2, w: number): void {
  const K = kreuz(o, 180 - w), win = ((90 - w) * Math.PI) / 180, a = 400, L = LANZE;
  b.form(glied(G([[0, SCHAFT, 11], [0, 0, 11.5], [0, -a, 11]], K)), { f: lack(hex('#6e2a22'), LACK_D, 5, o), rund: 9, ao: 0.5, aoR: 7, win: win + 1.57, glanz: 0.9 });
  b.form(glied(G([[0, SCHAFT + 16, 7], [0, SCHAFT - 16, 15]], K)), { f: STAHL_D, rund: 9, ao: 0.4, glanz: 0.8 });
  for (const y of [-a + 8, -a + 40, -a + 72, 60, -60]) b.strich(G([[-13, y + 5, 5], [13, y - 5, 5]], K), GOLD, { glanz: 0.8 });
  // Geschwungene Klinge mit breiter Spitze, schartig
  b.feinform(kurve(F([[13, -a - 8, 1], [18, -a - 90], [32, -a - 160], [28, -a - 206], [-22, -L, 1], [-16, -a - 190], [-10, -a - 110], [-13, -a - 8, 1]], K)), { f: mix3(STAHL, hex('#8a7a66'), 0.25), rund: 11, ao: 0.45, aoR: 8, glanz: 1.1, win });
  b.haar(G([[10, -a - 14, 3], [22, -a - 110, 5], [26, -a - 176, 5], [-10, -L + 20, 1.5]], K), STAHL_H, undefined, { glanz: 1.3 });
  for (const [x, y] of [[20, -a - 96], [30, -a - 168]]) b.feinform(kurve(F([[x + 9, y - 9, 1], [x - 5, y, 1], [x + 9, y + 9, 1]], K)), { f: STAHL_D, rund: 2, ao: 0.2, lk: 0.5 });
  b.form(glied(G([[-24, -a, 8], [0, -a - 4, 11], [24, -a, 8]], K)), { f: GOLD, rund: 8, ao: 0.5, aoR: 6, glanz: 1 });
  const r = zufall(4), t = K(0, -a + 26);
  for (let i = 0; i < 9; i++) {
    const x = (r() - 0.5) * 40;
    b.haar([[t[0], t[1], 6], [t[0] + x * 0.6, t[1] + 40, 6], [t[0] + x, Math.min(-5, t[1] + 74 + r() * 24), 1]], ROT_D, ROT, { nk: 0.7 });
  }
}

/** Rückenbanner (Sashimono): verblichenes Tuch mit Mondwappen, unten in Fetzen. */
function banner(b: Fellblatt, g: Samuraigerippe): void {
  const { brust: B, h, ph } = g, K = kreuz(B(-86, 40), h.bw * 0.7 - 7 - 110 * klemme((0.98 - h.dehn) / 0.36)), w = -h.weh * 0.5 - h.schw * 0.4, H = (u: number, v: number): P2 => {
    const wind = Math.sin(6.283 * (ph - u * 0.6 - v * 0.3)) * 16 * u, [x, y] = K(-8 - 168 * u, -478 + 300 * v + 10 * u);
    return [x + w * v * u * 1.4, Math.min(-10, y + wind)];
  };
  b.form(glied(G([[0, 60, 8], [0, -490, 7]], K)), { f: lack(hex('#4a3026'), LACK_D, 3, K(0, 0)), rund: 7, lk: 0.7, ao: 0.4 });
  b.form(glied([[...K(8, -484), 6], [...H(0.5, -0.01), 6], [...H(1.04, -0.01), 5]]), { f: hex('#4a3026'), rund: 5, lk: 0.7, ao: 0.4 });
  const rand: Pt[] = [0, 0.25, 0.5, 0.75, 1].map((v) => H(1, v)), r = zufall(33), saum: Pt[] = Array.from({ length: 9 }, (_v, i) => [...H(1 - (i + 0.5) / 9, 1 + (i % 2 ? -0.16 : 0.06) - 0.1 * r()), 1] as Pt);
  b.form(kurve([[...H(0, 0), 1], [...H(1, 0), 1], ...rand.slice(1), ...saum, [...H(0, 0.95), 1], H(0, 0.5)]), { f: tuch(hex('#a33a34'), hex('#45141c'), 21, K(0, 0)), rund: 20, lk: 0.72, ao: 0.4 });
  for (const u of [0.22, 0.52, 0.8]) b.wulst(glied([0.03, 0.35, 0.7, 0.95].map((v) => [...H(u + 0.03 * Math.sin(v * 6), v), 10] as Gl)), u === 0.52 ? 0.8 : -0.9, 12, u === 0.52 ? 0.14 : -0.24);
  const mond = (q: number, d: number): Gl => [...H(0.5 + 0.27 * Math.cos(q), 0.4 + 0.15 * Math.sin(q)), d];
  b.strich([mond(-0.6, 2), mond(0.5, 9), mond(1.6, 13), mond(2.7, 9), mond(3.8, 2)], hex('#e6d6b0'), { lk: 0.72, nur: true });
  b.form(kurve([[...H(0.66, 0.66), 1], [...H(0.8, 0.72), 1], [...H(0.7, 0.86), 1], [...H(0.6, 0.76), 1]]), { f: HOHL, rund: 4, lk: 0.5, ao: 0, nur: true });
  fransen(b, H(1, 0.98), H(0, 0.96), { n: 9, l: 46, b: 6, w: w - 6, f: hex('#a33a34'), d: ROT_D, seed: 9, lk: 0.72 });
}

/** Wirbel vom Becken bis zum Schädel. */
function wirbelsaeule(b: Fellblatt, g: Samuraigerippe, von: number, bis: number): void {
  const stuetz: P2[] = [g.becken(-14, -20), g.becken(-34, -76), g.brust(-52, 92), g.brust(-66, 10), g.brust(-52, -84), g.brust(-14, -132), g.kopf(-44, 34)], kette = kurve(stuetz.map(([x, y]) => [x, y]), false, 3), n = kette.length - 1;
  for (let i = von; i <= Math.min(bis, n); i++) wirbel(b, kreuz(kette[i], (strecke(kette[Math.max(0, i - 1)], kette[Math.min(n, i + 1)]) * 180) / Math.PI + 90), mix(1.35, 0.96, i / n), 0.95);
}

/** Brustkorb: dunkle Höhle, ferne und nahe Rippen. */
function brustkorb(b: Fellblatt, B: Abb): void {
  b.form(kurve(F([[-62, -112], [10, -122], [72, -98], [96, -36], [92, 36], [56, 84], [0, 92], [-54, 80], [-78, 10], [-80, -60]], B)), { f: HOHL, rund: 40, lk: 0.3, ao: 0.3 });
  for (let i = 0; i < 5; i++) b.feinform(glied(G([[-40, -94 + i * 38, 7], [20, -110 + i * 38, 8], [78, -92 + i * 38, 7]], B)), { f: mix3(GRAU, TIEF, 0.5), rund: 7, lk: 0.42, ao: 0.2, aoR: 5 }, 0.5);
  const f = gebein(B(0, 0), 40);
  for (let i = 5; i >= 0; i--) {
    const y = -104 + i * 34, eng = i > 3 ? (i - 3) * 16 : 0;
    b.feinform(glied(G([[-66, y - 4, 10], [-88 + eng * 0.4, y + 18, 11], [-56 + eng * 0.3, y + 42, 12], [2, y + 47, 12], [50 - eng, y + 32, 11]], B), 7), { f, rund: 10, lk: 1 - i * 0.03, ao: 0.6, aoR: 8, win: 0.2, glanz: 0.12 }, 0.7);
  }
}

/** Halber Brustpanzer (Do): vorn ganz, hinten weggebrochen, sodass die Rippen frei liegen. */
function brustpanzer(b: Fellblatt, B: Abb): void {
  b.form(kurve(F([[10, -108, 1], [64, -112], [98, -80], [112, -20], [100, 50], [90, 96, 1], [20, 104, 1], [-20, 84, 1], [0, 50, 1], [-34, 20, 1], [-8, -16, 1], [-26, -60, 1]], B)), { f: lack(mix3(PANZER, LACK_D, 0.3), LACK_D, 15, B(0, 0)), rund: 34, ao: 0.7, win: 0.9, glanz: 0.9 });
  platte(b, { ecken: [B(-10, -24), B(110, -26), B(94, 98), B(6, 104)], n: 4, f: PANZER, schnur: SCHNUR, kante: GOLD, bauch: 9, seed: 8 });
  b.form(kurve(F([[10, -104, 1], [62, -110], [94, -80], [108, -30, 1], [40, -22], [-16, -34, 1]], B)), { f: lack(PANZER, LACK_D, 17, B(0, 0)), rund: 22, ao: 0.6, win: 0.9, glanz: 1 });
  // Riss mit dunklem Grund
  b.strich(G([[58, -96, 2], [44, -74, 5], [58, -58, 4], [42, -36, 2]], B), HOHL, { nur: true });
  for (const x of [22, 76]) b.form(glied(G([[x, -84, 9], [x + 3, -84, 9]], B)), { f: GOLD, rund: 7, ao: 0.5, aoR: 5, glanz: 1 });
  b.form(glied(G([[-62, -120, 12], [-10, -126, 13], [38, -108, 12]], B)), { f: tuch(SCHNUR, GOLD_D, 6, B(0, 0)), rund: 9, ao: 0.5, aoR: 6 });
}

/** Hüftplatten (Kusazuri) an Schnüren, eine fehlt zur Hälfte. */
function hueftplatten(b: Fellblatt, g: Samuraigerippe, fern: boolean): void {
  const { becken: P, h } = g, w = (-h.schw * 0.7 * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, -10);
    return [a + Math.sin(w) * l + x * 0.24 * (l / 150), Math.min(-12, c + Math.cos(w) * l)];
  };
  for (const [x, l, luecke, n] of (fern ? [[30, 150, 0.1, 4]] : [[-80, 168, 0.2, 4], [-20, 176, 0.34, 4], [42, 112, 0.6, 3]])) platte(b, { ecken: [H(x, 6), H(x + 52, 6), H(x + 54, l), H(x - 2, l)], n, f: PANZER, schnur: SCHNUR, kante: GOLD_D, bauch: 5, lk: fern ? 0.55 : 1, seed: 11 + x, luecke });
  if (!fern) b.form(glied(G([[-84, -14, 15], [0, 2, 17], [84, -18, 15]], P)), { f: tuch(ROT, ROT_D, 5, P(0, 0)), rund: 11, ao: 0.6, aoR: 8 });
}

const sode = (b: Fellblatt, a: Arm, lk: number, luecke: number) => {
  const p = (t: number, v: number) => neben(a.schulter, a.ellbogen, t, v);
  platte(b, { ecken: [p(-0.3, -56), p(-0.3, 60), p(0.76, 66), p(0.76, -62)], n: 5, f: PANZER, schnur: SCHNUR, kante: GOLD, bauch: -9, lk, seed: 6, luecke });
};
/** Beinschiene aus drei Leisten. */
function schiene(b: Fellblatt, l: Bein, lk: number): void {
  const q = (t: number, v: number) => neben(l.knie, l.knoechel, t, v), w = strecke(l.knie, l.knoechel);
  for (const [v, d] of [[18, 11], [-2, 13], [-24, 12]]) b.form(glied([[...q(0.16, v), d], [...q(0.5, v - 2), d], [...q(0.84, v * 0.8), d * 0.8]]), { f: lack(mix3(PANZER, LACK_D, lk > 0.8 ? 0.1 : 0.5), LACK_D, 9, l.knie), rund: 9, lk, ao: 0.5, aoR: 6, win: w, glanz: 0.9 });
  for (const t of [0.26, 0.72]) b.strich([[...q(t, 30), 5], [...q(t + 0.02, -36), 5]], SCHNUR, { lk, ao: 0.3, aoR: 4 });
}

export function male(b: Fellblatt, g: Samuraigerippe): void {
  const { h, brust: B, becken: P } = g, haelt = h.keule > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), ganz = h.keule > 0.5;
  banner(b, g);
  arm(b, g.armF, 0.7, 3);
  sode(b, g.armF, 0.55, 0.1);
  if (!haelt) hand(b, g.armF.hand, wF, 0.74, false);
  hueftplatten(b, g, true);
  bein(b, g.beinF, 0.68, 12);
  schiene(b, g.beinF, 0.6);
  brustkorb(b, B);
  wirbelsaeule(b, g, 0, 8);
  b.feinform(kurve(F([[-70, -40], [-30, -46], [6, -24], [44, -48], [80, -40], [78, -2], [52, 34], [16, 50], [-22, 48], [-58, 26], [-76, -6]], P)), { f: gebein(P(0, 0), 36), rund: 26, ao: 0.5 });
  bein(b, g.beinN, 1, 16);
  schiene(b, g.beinN, 1);
  hueftplatten(b, g, false);
  wirbelsaeule(b, g, 13, 18);
  brustpanzer(b, B);
  b.feinform(glied([[...B(40, -112), 10], [...zwischen(B(40, -112), g.armN.schulter, 0.5), 9], [...g.armN.schulter, 12]]), { f: gebein(B(0, 0), 26), rund: 9, ao: 0.5, aoR: 7 });
  kopf(b, g.kopf, h.maul, h.weh);
  if (!ganz) arm(b, g.armN, 1, 4);
  naginata(b, waffe(h), h.kwi);
  if (haelt) hand(b, g.armF.hand, wF, 0.85, h.zwei > 0.5);
  if (ganz) arm(b, g.armN, 1, 4);
  hand(b, g.armN.hand, wN, 1, haelt);
  sode(b, g.armN, 1, 0.3);
}
