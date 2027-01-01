// Grabräuber: geduckter Plünderer mit Kopftuch und verdecktem Gesicht, Lumpen, langen Händen und einem prallen Beutel voll Grabgold.
import { glied, hex, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { bahn, type Arm, type Bahn, type Gerippe } from '../foes/greedPose';
import { F, G, knick, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { hand } from './gear';
import { fleck, GOLD, GOLD_D, GOLD_H, gold, HOHL, KARNEOL, LAPIS, leinen, TUERKIS } from './tones';

const HAUT = hex('#a86a42');
const HAUT_D = hex('#5c321f');
const TUCH = hex('#c04a34');
const TUCH_D = hex('#5c1a1c');
const KITTEL = hex('#cbb07a');
const KITTEL_D = hex('#75572f');
const SACK = hex('#9a7644');
const SACK_D = hex('#4a331f');
const GRAU = hex('#171018');

const haut = (o: P2, lk: number) => fleck(lk > 0.9 ? HAUT : mix3(HAUT, GRAU, 0.35), lk > 0.9 ? HAUT_D : mix3(HAUT_D, GRAU, 0.4), 40, 7, o);

/** Schmaler Menschenleib statt des breiten Schattens; gleiche Achse wie beim Gierling. */
function leib(g: Gerippe): Bahn {
  const { h } = g, [x, y] = [h.cx - h.bx, h.cy - h.by];
  return bahn([[h.bx - x * 0.16, h.by + 30], [h.bx, h.by], [h.bx + x * 0.5 - 10, h.by + y * 0.5 - 22 - h.bogen * 0.6], [h.cx, h.cy], [mix(h.cx, h.kx, 0.55), mix(h.cy, h.ky, 0.55)]], (u) => [mix(64, 76, Math.sin(u * Math.PI)) - 26 * u ** 4, mix(54, 70, Math.sin(u * Math.PI)) - 18 * u ** 4]);
}

function bein(b: Fellblatt, huefte: P2, ballen: P2, w: number, lk: number): void {
  const ferse: P2 = [ballen[0] - Math.cos(w) * 96, Math.min(-10, ballen[1] - Math.sin(w) * 96)], a: P2 = [ferse[0] + Math.sin(w) * 34 + 12, Math.min(-38, ferse[1] - Math.cos(w) * 36)], k = knick(huefte, a, [204, 196], 1), A = kreuz(ferse, (strecke(ferse, ballen) * 180) / Math.PI), f = haut(k, lk);
  b.form(kurve(F([[-18, -24], [24, -44], [70, -26], [104, -14], [128, 0], [122, 11], [20, 12], [-20, 8]], A)), { f, rund: 17, lk, ao: 0.4 });
  for (const [x, y, u, v] of [[10, -42, 22, 8], [44, -36, 54, 8], [78, -24, 86, 8]]) b.haar(G([[x, y, 7], [u, v, 8]], A), leinenton(lk), leinenton(lk), { lk, nk: 0.8 });
  b.form(glied([[...k, 36], [...neben(k, a, 0.3, 6), 40], [...a, 23]]), { f, rund: 26, lk, ao: 0.4, win: strecke(k, a) });
  for (const t of [0.5, 0.64, 0.78, 0.92]) b.form(glied([[...neben(k, a, t - 0.03, 34 - t * 10), 9], [...neben(k, a, t + 0.04, 0), 11], [...neben(k, a, t - 0.01, t * 10 - 34), 9]]), { f: leinenton(lk), rund: 9, lk, ao: 0.5, aoR: 7 });
  // Kurze, zerrissene Hose
  b.form(glied([[...huefte, 70], [...zwischen(huefte, k, 0.5), 62], [...zwischen(huefte, k, 0.94), 52]]), { f: fleck(hex('#6b4a58'), hex('#35222f'), 36, 15, k), rund: 32, lk, ao: 0.5, win: strecke(huefte, k) });
  for (const v of [-38, -12, 16, 40]) b.haar([[...neben(huefte, k, 0.9, v), 13], [...neben(huefte, k, 1.08 + (v % 3) * 0.03, v * 1.08), 2]], hex('#5c3e4b'), hex('#452d3a'), { lk });
}
const leinenton = (lk: number): RGB => mix3(hex('#d6c08c'), GRAU, lk > 0.9 ? 0.05 : 0.4);

function arm(b: Fellblatt, a: Arm, lk: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, f = haut(e, lk), n = strecke(e, h);
  hand(b, zwischen(h, [h[0] + Math.cos(a.w) * 30, h[1] + Math.sin(a.w) * 30], 0.5), a.w, f, lk, { greift: false, k: 1.2, kralle: 14, nagel: hex('#e6cf9a') });
  b.form(glied([[...e, 31], [...neben(e, h, 0.3, -4), 35], [...h, 21]]), { f, rund: 23, lk, ao: 0.4, win: n });
  for (const t of [0.6, 0.72, 0.84, 0.95]) b.form(glied([[...neben(e, h, t, 30), 8], [...neben(e, h, t + 0.03, 0), 10], [...neben(e, h, t, -30), 8]]), { f: leinenton(lk), rund: 8, lk, ao: 0.5, aoR: 6 });
  b.form(glied([[...s, 54], [...zwischen(s, e, 0.5), 47], [...e, 33]]), { f, rund: 30, lk, ao: 0.5, win: strecke(s, e) });
  // Zerrissener Ärmel und erbeuteter Armreif
  b.form(glied([[...s, 62], [...zwischen(s, e, 0.25), 58], [...zwischen(s, e, 0.5), 54]]), { f: leinen(33, s, mix3(KITTEL, GRAU, lk > 0.9 ? 0 : 0.35), KITTEL_D), rund: 30, lk, ao: 0.5, win: strecke(s, e) });
  for (const v of [-42, -14, 14, 40]) b.haar([[...neben(s, e, 0.48, v), 14], [...neben(s, e, 0.66 + 0.05 * Math.sin(v), v), 2]], mix3(KITTEL, KITTEL_D, 0.3), KITTEL_D, { lk });
  b.form(glied([[...neben(s, e, 0.86, 38), 9], [...neben(s, e, 0.9, 0), 12], [...neben(s, e, 0.86, -38), 9]]), { f: GOLD, rund: 10, lk, ao: 0.5, aoR: 7, glanz: 0.8 });
}

/** Praller Beutel auf dem Rücken: Goldsaum am Hals, Münzen und ein Kelch schauen heraus, der Strick läuft über die Schulter. */
function beutel(b: Fellblatt, q: Bahn, W: P2, zug: number): void {
  const m = q.p(0.62, -1), n = q.n(0.62, -1), c: P2 = [m[0] + n[0] * 84 + W[0] * 16, Math.min(-170, m[1] + n[1] * 84 - W[1] * 22)], K = kreuz(c, zug), r = zufall(5), f = leinen(12, c, SACK, SACK_D);
  // Schätze im offenen Hals
  b.form(kurve(F([[20, -150], [52, -222], [44, -236, 1], [102, -236, 1], [96, -220], [118, -150]], kreuz(K(-6, 0), -6))), { f: gold(3, K(0, 0)), rund: 20, ao: 0.5, glanz: 0.9 });
  b.haar(G([[18, -126, 11], [-20, -196, 10], [-38, -232, 9], [-14, -252, 7], [6, -236, 5]], K), GOLD_D, GOLD_H, { glanz: 0.9, nk: 0.8 });
  for (const [x, y, t] of [[4, -158, 24], [44, -172, 25], [84, -160, 22], [26, -136, 24], [68, -138, 24]]) b.form(glied(G([[x - 4, y, t], [x + 4, y, t]], K)), { f: mix3(GOLD, GOLD_H, r() * 0.5), rund: 12, ao: 0.6, aoR: 6, glanz: 1 });
  b.form(glied(G([[100, -150, 13], [104, -148, 13]], K)), { f: TUERKIS, rund: 11, ao: 0.5, aoR: 5, glanz: 1 });
  b.form(kurve(F([[10, -128], [90, -134], [124, -82], [150, 0], [128, 98], [44, 144], [-58, 134], [-132, 66], [-142, -24], [-96, -92], [-30, -118]], K)), { f, rund: 92, ao: 0.6, win: 1.2 });
  for (const p of [[[16, -112, 8], [-50, -50, 14], [-96, 30, 10]], [[50, -112, 8], [20, -20, 15], [-20, 90, 11]], [[86, -112, 7], [100, -20, 13], [72, 80, 10]]] as Gl[][]) b.wulst(glied(G(p, K)), -0.8, 17, -0.2);
  // Unterer Goldsaum und herabhängende Kette
  b.form(glied(G([[-126, 52, 9], [-40, 104, 12], [60, 108, 12], [134, 62, 9]], K)), { f: gold(9, c), rund: 11, ao: 0.6, aoR: 8, glanz: 0.9 });
  for (let i = 0; i < 6; i++) b.form(glied(G([[104 + 5 * i - i * i, -96 + i * 22, 8], [105 + 5 * i - i * i, -92 + i * 22, 8]], K)), { f: GOLD_H, rund: 7, ao: 0.5, aoR: 4, glanz: 1 });
  b.form(kurve(F([[-86, 24, 1], [-38, 10, 1], [-30, 62, 1], [-76, 72, 1]], K)), { f: mix3(TUCH_D, SACK, 0.4), rund: 8, ao: 0.5, aoR: 7 });
  for (let i = 0; i < 4; i++) b.strich(G([[-84 + i * 15, 18 - i * 3, 2.5], [-82 + i * 15, 32 - i * 3, 2.5]], K), hex('#e2c98c'), { nur: true });
  b.form(glied(G([[-22, -116, 17], [48, -98, 23], [122, -122, 17]], K)), { f: gold(8, c), rund: 14, ao: 0.6, aoR: 9, glanz: 0.9 });
  for (const x of [10, 50, 90]) b.form(glied(G([[x - 3, -101 - Math.abs(x - 50) * 0.16, 10], [x + 3, -101 - Math.abs(x - 50) * 0.16, 10]], K)), { f: x === 50 ? KARNEOL : LAPIS, rund: 6, ao: 0.4, aoR: 4, glanz: 1 });
  b.strich([[...K(60, -96), 9], [...q.p(0.86, -0.5), 9], [...q.p(0.82, 0.4), 10], [...q.p(0.6, 0.98), 9]], hex('#c9a866'), { ao: 0.5, aoR: 7 });
}

/** Kittel aus Lumpen mit ausgefranstem Saum; er schleift nach. */
function kittel(b: Fellblatt, q: Bahn, W: P2): void {
  const f = leinen(21, q.p(0.5, 0), KITTEL, KITTEL_D), r = zufall(8);
  b.form(q.kontur(), { f, rund: 62, ao: 0.55, win: 1.3 });
  for (const [u, v, s] of [[0.3, -0.5, 1], [0.48, 0.2, -1], [0.66, -0.2, 1]]) b.wulst(glied([[...q.p(u, v - 0.5), 6], [...q.p(u + 0.06, v), 12], [...q.p(u + 0.02, v + 0.55), 6]]), -0.9 * s, 14, -0.2);
  const [x, y] = q.p(0.1, 0), H = (a: number, l: number): P2 => [x + a + W[0] * l * 0.55 * Math.min(1, l / 90) + 14, Math.min(-12, y + l - W[1] * l * 0.4)];
  const saum: Pt[] = [];
  for (let i = 0; i <= 10; i++) saum.push([...H(mix(-96, 92, i / 10), i % 2 ? 118 + 30 * r() : 76 + 22 * r()), 1]);
  b.form(kurve([H(84, -36), ...saum.reverse(), H(-84, -36)]), { f: leinen(22, [x, y], KITTEL, KITTEL_D), rund: 30, ao: 0.6, win: 1.5 });
  for (const a of [-50, -8, 38]) b.wulst(glied([[...H(a, -10), 6], [...H(a * 1.05, 84), 10]]), -1, 13, -0.25);
  b.form(glied([[...q.p(0.17, -1.0), 14], [...q.p(0.2, 0), 17], [...q.p(0.17, 1.0), 14]]), { f: fleck(TUCH, TUCH_D, 30, 6, [x, y]), rund: 14, ao: 0.6, aoR: 9 });
  // Erbeuteter Dolch im Gürtel
  const d = q.p(0.2, 0.5), D = kreuz(d, 24);
  b.form(glied(G([[0, -52, 9], [0, 0, 9]], D)), { f: gold(2, d), rund: 9, ao: 0.5, aoR: 7, glanz: 0.9 });
  b.form(glied(G([[0, 4, 13], [0, 52, 11], [2, 78, 3]], D)), { f: LAPIS, rund: 11, ao: 0.5, aoR: 7, glanz: 0.7 });
}

/** Augen im Kopfkreuz. */
export const AUGEN = [{ u: 42, v: -6, l: 13 }, { u: 80, v: -7, l: 8 }];

/** Kopf: nur ein dunkler Schlitz zwischen Stirntuch und Gesichtstuch; der Zipfel weht nach hinten. */
function kopf(b: Fellblatt, K: Abb, W: P2, maul: number): void {
  const f = fleck(TUCH, TUCH_D, 42, 31, K(0, 0)), wx = W[0] * 60, wy = W[1] * 40;
  for (const [d, l] of [[0, 1], [26, 0.8]]) b.form(glied([[...K(-74, -10 + d), 20], [...K(-140 + wx * 0.5, 2 + d - wy * 0.5), 30], [...K(-206 * l + wx, 40 + d * 1.6 - wy), 27], [...K(-262 * l + wx * 1.4, 92 + d * 2 - wy * 1.4), 4]]), { f, rund: 20, ao: 0.5, lk: 0.9 });
  b.form(kurve(F([[-70, 30], [0, 60], [60, 50], [70, 96], [0, 124], [-84, 112]], K)), { f: fleck(hex('#8f3428'), TUCH_D, 36, 32, K(0, 0)), rund: 26, ao: 0.5 });
  b.form(kurve(F([[-88, -20], [-76, -84], [-20, -116], [44, -104], [88, -60], [98, -10], [96, 40], [30, 66], [-60, 56]], K)), { f: haut(K(0, 0), 1), rund: 40, ao: 0.5 });
  // Augenhöhlen unter dichter Braue, dazwischen der Nasenrücken
  for (const [x, y, q] of [[40, -7, 1], [82, -8, 0.7]]) b.feinform(kurve(F([[x - 22 * q, y, 1], [x, y - 13], [x + 20 * q, y - 2, 1], [x, y + 10]], K)), { f: HOHL, rund: 7, ao: 0.3, aoR: 6, lk: 0.35 }, 0.8);
  b.haar(G([[12, -26, 5], [44, -28, 9], [64, -18, 5]], K), hex('#2a1612'));
  b.haar(G([[72, -20, 5], [88, -26, 7], [102, -22, 3]], K), hex('#2a1612'));
  // Tuch vor Mund und Nase
  b.form(kurve(F([[-60, 16], [10, 18], [62, 10], [106, 4, 1], [128, 30], [104, 62 + maul * 16], [70, 98 + maul * 26], [10, 96 + maul * 14], [-64, 66]], K)), { f: leinen(34, K(0, 0), hex('#4b4a78'), hex('#1d1c36')), rund: 30, ao: 0.6, win: 0.3 });
  for (const p of [[[-50, 38, 4], [30, 44, 8], [110, 24, 4]], [[-46, 60, 4], [20, 74, 8], [92, 58, 4]]] as Gl[][]) b.wulst(glied(G(p, K)), -0.9, 10, -0.22);
  // Kopftuch mit dickem Wulst um die Stirn
  b.form(kurve(F([[92, -36], [84, -92], [36, -132], [-30, -134], [-88, -96], [-116, -30], [-136, 50], [-166, 116, 1], [-112, 140], [-84, 166, 1], [-40, 128], [-10, 132, 1], [-16, 50], [-6, -24], [40, -44]], K)), { f, rund: 46, ao: 0.65, win: 1.7 });
  for (const p of [[[-20, -24, 5], [-56, -50, 10], [-80, -96, 5]], [[10, -40, 5], [-14, -84, 10], [-30, -130, 5]], [[-40, 116, 7], [-44, 40, 11], [-50, -20, 5]], [[-96, 124, 7], [-88, 40, 11], [-84, -30, 5]]] as Gl[][]) b.wulst(glied(G(p, K)), -0.8, 12, -0.22);
  b.form(glied(G([[-100, -28, 14], [-36, -58, 18], [40, -60, 18], [98, -40, 13]], K)), { f: leinen(35, K(0, 0), hex('#e8d29a'), hex('#8c6a3c')), rund: 15, ao: 0.6, aoR: 9 });
  for (let i = 0; i < 6; i++) b.strich(G([[-88 + i * 33, -56 + Math.abs(i - 2.5) * 4, 3], [-74 + i * 33, -34 + Math.abs(i - 2.5) * 3, 4]], K), TUCH_D, { nur: true, a: 0.8 });
  b.form(glied(G([[-30, 30, 12], [-28, 38, 12]], K)), { f: GOLD, rund: 9, ao: 0.5, aoR: 6, glanz: 1 });
}

export function male(b: Fellblatt, g: Gerippe): void {
  const q = leib(g), W = g.wehen, { h } = g;
  arm(b, g.armF, 0.62);
  bein(b, g.beinF.huefte, g.beinF.ballen, g.beinF.w, 0.62);
  beutel(b, q, W, h.kw * 30 - 14 - W[0] * 8);
  bein(b, g.beinN.huefte, g.beinN.ballen, g.beinN.w, 1);
  kittel(b, q, W);
  b.strich([[...q.p(0.94, -0.7), 10], [...q.p(0.8, 0), 11], [...q.p(0.56, 0.95), 10]], hex('#c9a866'), { ao: 0.5, aoR: 7 });
  kopf(b, (x, y) => g.kopf(x, y), W, h.maul);
  arm(b, g.armN, 1);
}
