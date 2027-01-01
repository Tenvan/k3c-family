// Schakalkrieger: schlanker, schwarzhäutiger Tempelwächter mit Schakalkopf, goldenem Halskragen, Leinenschurz und Sichelschwert.
import { glied, hex, kurve, mix3, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, type Abb, type P2 } from '../foes/rig';
import { waffe, type Gerippe, type Mass, type Waffenhaltung } from '../foes/skeleton';
import { arm, bein, hand, kragen, reif, schurz, type Haut } from './gear';
import { bronze, fleck, GOLD, GOLD_D, GOLD_H, gold, HOHL, KARNEOL, LAPIS, ZAHN } from './tones';

export const MASS: Mass = { bein: [212, 196], arm: [232, 222], rumpf: 268, schulterN: [-66, -84], schulterF: [100, -78], huefteN: [-44, 24], huefteF: [48, 18], knoechel: 56, ballen: 78, ferse: 58 };
/** Länge des Sichelschwerts von der Hand bis zur Spitze; so lang wie die Keule des Goblins, damit der Hieb im Boden sitzt. */
export const KLINGE = 700;
type G1 = Gerippe<Waffenhaltung>;

const FELL = hex('#494657');
const FELL_D = hex('#1d1b27');
const FELL_H = hex('#7f7a92');
const FERN = hex('#15131c');
const haut: Haut = (seed, o, lk) => fleck(lk > 0.9 ? FELL : mix3(FELL, FERN, 0.45), lk > 0.9 ? FELL_D : FERN, 52, seed, o);

/** Sichelschwert (Chepesch): gerader Schaft, dann der weite Bogen mit der Schneide außen. w = Richtung vom Griff zur Spitze. */
export function chepesch(b: Fellblatt, ort: P2, w: number, lk = 1): void {
  const K = kreuz(ort, 180 - w), win = ((90 - w) * Math.PI) / 180, f = bronze(15, ort);
  const fein = (p: Gl[] | Pt[], o: { f: typeof f; rund: number; glanz?: number; win?: number }, g: boolean) => b.feinform(g ? glied(G(p as Gl[], K)) : kurve(F(p as Pt[], K)), { lk, ao: 0.5, aoR: 10, win, ...o }, 0.6);
  fein([[0, 84, 15], [0, 0, 14], [0, -230, 15]], { f: fleck(hex('#7a3f2a'), hex('#34180f'), 24, 5, ort), rund: 12 }, true);
  fein([[-15, -200, 1], [15, -200, 1], [20, -290], [62, -346], [136, -412], [166, -506], [140, -604], [66, -676], [-26, -704, 1], [32, -640], [86, -570], [98, -500], [68, -434], [0, -366], [-20, -290]], { f, rund: 20, glanz: 0.8, win: win + 0.5 }, false);
  // Blanke Schneide außen, Blutrinne innen
  b.haar(G([[24, -292, 2], [70, -346, 6], [136, -414, 8], [165, -506, 9], [140, -602, 8], [66, -672, 5], [-14, -700, 1]], K), hex('#fff0c0'), hex('#ffd98a'), { nk: 0.7, glanz: 1, lk, fein: 0.7 });
  b.strich(G([[4, -300, 3], [60, -380, 4], [118, -460, 5], [120, -550, 4], [64, -636, 2]], K), hex('#6e3a1c'), { lk, nur: true });
  for (const [y, q] of [[88, 19], [44, 17], [-46, 18], [-196, 21], [-226, 19]]) b.form(glied(G([[0, y - 8, q], [0, y + 8, q]], K)), { f: GOLD, rund: 12, lk, ao: 0.5, aoR: 7, glanz: 0.7 });
  b.form(glied(G([[0, -212, 9], [0, -206, 9]], K)), { f: LAPIS, rund: 7, lk, ao: 0.4, aoR: 5, glanz: 0.8 });
}

function ohr(b: Fellblatt, K: Abb, fern: boolean, w: number): void {
  const Q = kreuz(K(fern ? 14 : -44, fern ? -84 : -74), w * 0.7 + (fern ? 7 : -8) + (strecke(K(0, 0), K(1, 0)) * 180) / Math.PI), s = fern ? 0.94 : 1.06, lk = fern ? 0.6 : 1, S: Abb = (x, y) => Q(x * s, y * s);
  b.form(kurve(F([[-44, 26], [-50, -50], [-34, -140], [-4, -226, 1], [26, -140], [42, -50], [40, 24]], S)), { f: haut(21, K(0, 0), lk), rund: 22, lk, ao: 0.5, win: 1.57 });
  b.form(kurve(F([[-16, 10], [-22, -60], [-6, -182, 1], [18, -66], [18, 8]], S)), { f: fern ? hex('#4a2c3c') : hex('#7d4655'), rund: 10, lk: lk * 0.8, ao: 0.2, win: 1.57 });
  b.form(glied(G([[-50, -18, 7], [-4, -6, 9], [42, -20, 7]], S)), { f: GOLD, rund: 8, lk, ao: 0.4, aoR: 6, glanz: 0.7 });
}

/** Perücke der Schakalgötter: fällt in den Nacken und vorn auf die Schulter, mit Goldbändern. */
function peruecke(b: Fellblatt, K: Abb, schw: number): void {
  const S = (x: number, y: number): P2 => K(x - Math.max(0, y) * 0.004 * schw, y), f = fleck(hex('#37406e'), hex('#171a34'), 30, 31, K(0, 0));
  b.form(kurve([S(18, -96), S(-44, -104), S(-96, -70), S(-128, 10), S(-146, 84), S(-140, 138), S(-96, 146), S(-60, 134), S(-34, 144), S(2, 128), S(8, 80), S(-6, 30), S(8, -30)] as Pt[]), { f, rund: 40, ao: 0.65, win: 1.6, glanz: 0.25 });
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    b.wulst(glied([[...S(-10 - 60 * t, -88 + 22 * t), 3], [...S(-20 - 84 * t, 20), 5], [...S(-10 - 116 * t, 126), 5]]), -1, 8, -0.3);
  }
  for (const [y, l, r] of [[72, -142, 4], [112, -144, 2]]) b.strich([[...S(l, y), 8], [...S((l + r) / 2 - 14, y + 12), 9], [...S(r, y - 2), 8]], GOLD, { nur: true, ao: 0.4, aoR: 6, glanz: 0.7 });
}

function schaedel(b: Fellblatt, K: Abb, maul: number): void {
  const g = kreuz([16, 34], maul * 22), J: Abb = (x, y) => K(...g(x - 16, y - 34)), f = haut(22, K(0, 0), 1), fein = (p: Pt[], A: Abb, o: { f: typeof f | typeof HOHL; rund: number; ao?: number; lk?: number }) => b.feinform(kurve(F(p, A)), { ao: 0.55, lk: 1, win: 0.15, ...o }, 0.75);
  // Unterkiefer mit Zähnen, dahinter der Rachen
  fein([[-6, 34], [60, 46], [140, 44], [196, 40], [206, 52, 1], [170, 68], [90, 80], [20, 84], [-20, 66]], J, { f, rund: 15, lk: 0.9 });
  b.form(kurve([...F([[10, 26], [100, 34], [190, 30]], K), ...F([[192, 46], [100, 54], [14, 50]], J)]), { f: hex('#5c1822'), rund: 8, ao: 0, lk: 0.5 });
  for (const [i, x] of [84, 112, 140, 166, 190].entries()) {
    b.haar(G([[x, 30, 6], [x + 1, 30 + (i === 4 ? 24 : 14), 0.8]], K), ZAHN, ZAHN, { fein: 0.8 });
    if (i < 4) b.haar(G([[x + 10, 50, 5], [x + 10, 50 - 13, 0.8]], J), ZAHN, ZAHN, { fein: 0.8 });
  }
  // Schädel mit langer, gerader Schnauze
  fein([[-70, -40], [-40, -92], [16, -98], [56, -74], [84, -42], [140, -26], [198, -18], [222, -6], [218, 16], [200, 32], [130, 38], [70, 44], [20, 56], [-50, 50], [-80, 10]], K, { f, rund: 34 });
  b.wulst(glied(G([[78, -28, 10], [140, -14, 12], [200, -6, 9]], K)), 0.8, 10, 0.22).wulst(glied(G([[62, 20, 8], [130, 24, 10], [196, 18, 7]], K)), 0.6, 10, 0.1).wulst(glied(G([[60, 2, 6], [120, 8, 7], [180, 8, 5]], K)), -0.7, 9, -0.2);
  fein([[200, -20, 1], [222, -14], [228, 2], [212, 12], [198, 0]], K, { f: HOHL, rund: 8, lk: 1.2 });
  // Auge mit goldenem Lidstrich
  fein([[28, -42, 1], [54, -54], [84, -36, 1], [58, -24]], K, { f: HOHL, rund: 6, ao: 0, lk: 0.3 });
  b.haar(G([[88, -36, 3], [56, -62, 6], [22, -46, 6], [-22, -30, 3]], K), GOLD_H, GOLD, { nk: 0.5, glanz: 0.7 });
  b.haar(G([[84, -30, 2], [56, -16, 5], [30, -22, 5], [6, 4, 2]], K), GOLD, GOLD_D, { nk: 0.5, glanz: 0.6 });
}

/** Augen im Kopfkreuz. */
export const AUGEN = [{ u: 57, v: -39, l: 16 }];

export function kopf(b: Fellblatt, K: Abb, maul: number, ohren: number, schw: number): void {
  ohr(b, K, true, ohren);
  ohr(b, K, false, ohren);
  schaedel(b, K, maul);
  peruecke(b, K, schw);
  b.form(glied(G([[-84, -66, 9], [-38, -98, 12], [18, -98, 10]], K)), { f: gold(33, K(0, 0)), rund: 10, ao: 0.5, aoR: 8, glanz: 0.7 });
}

/** Schlanker, muskulöser Rumpf. */
function rumpf(b: Fellblatt, g: G1): void {
  const { brust: B, becken: P } = g, f = haut(11, B(0, 0), 1);
  b.form(kurve([...F([[20, -150], [86, -130], [134, -76], [126, 10], [88, 110]], B), ...F([[88, -50], [90, 30], [0, 52], [-84, 34], [-86, -46]], P), ...F([[-76, 110], [-112, 20], [-116, -80], [-64, -140]], B)]), { f, rund: 74, ao: 0.55, win: (x) => 1.3 + (x - B(0, 0)[0]) / 420 });
  // Brustmuskel, Rippenbogen, Bauchmuskeln
  b.wulst(glied(G([[30, -70, 36], [86, -58, 34], [118, -40, 18]], B)), 0.6, 26, 0.16).wulst(glied(G([[10, -12, 7], [64, 2, 9], [122, -14, 6]], B)), -0.9, 12, -0.3);
  for (let i = 0; i < 3; i++) b.wulst(glied(G([[34, 46 + i * 44, 14], [64, 48 + i * 44, 16]], B)), 0.7, 13, 0.14).wulst(glied(G([[72, 46 + i * 44, 12], [92, 44 + i * 44, 10]], B)), 0.5, 12, 0.1);
  b.wulst(glied(G([[54, 30, 4], [58, 160, 4]], B)), -0.8, 8, -0.22).wulst(glied(G([[-70, -30, 18], [-44, 60, 14], [-40, 130, 10]], B)), 0.5, 20, 0.1);
}

export function male(b: Fellblatt, g: G1): void {
  const { h, brust: B, kopf: K, becken: P } = g, zwei = h.zwei > 0.5, vorn = h.kvorn > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), zeug = () => chepesch(b, waffe(h), h.kwi);
  const faust = (o: P2, w: number, lk: number, greift: boolean) => hand(b, o, w, haut(8, o, lk), lk, { greift, kralle: 16 });
  if (!vorn) zeug();
  arm(b, g.armF, haut, 0.62, 3);
  if (!zwei) faust(g.armF.hand, wF, 0.66, false);
  schweif(b, P, h.schw, h.weh);
  bein(b, g.beinF, haut, 0.6, 12);
  bein(b, g.beinN, haut, 1, 16);
  rumpf(b, g);
  schurz(b, P, { breit: 92, lang: 196, schw: h.schw });
  b.form(glied([[...B(-6, -110), 52], [...B(34, -150), 46], [...K(-20, 50), 46]]), { f: haut(12, B(0, 0), 0.8), rund: 30, ao: 0.5, lk: 0.85, win: 0.8 });
  kopf(b, K, h.maul, h.ohr, h.schw);
  kragen(b, B, [16, -146], 1.2, 1);
  if (vorn) zeug();
  if (zwei && vorn) faust(g.armF.hand, wF, 0.8, true);
  arm(b, g.armN, haut, 1, 4);
  faust(g.armN.hand, wN, 1, h.keule > 0.5);
}

/** Buschiger Schakalschwanz mit Goldring; er fliegt nach. */
function schweif(b: Fellblatt, P: Abb, schw: number, weh: number): void {
  const [x, y] = P(-62, -4), w = ((44 - schw * 1.1 + weh * 0.7) * Math.PI) / 180, l = 270, q = (t: number): P2 => [x - Math.sin(w * (1.15 - 0.55 * t)) * l * t, Math.min(-14, y + Math.cos(w * (1.15 - 0.55 * t)) * l * t)];
  const weg = [0, 0.2, 0.45, 0.72, 0.9, 1].map((t, i) => [...q(t), [15, 17, 27, 32, 19, 3][i]] as Gl);
  b.form(glied(weg), { f: haut(41, [x, y], 0.8), rund: 22, lk: 0.85, ao: 0.4, win: 2.2 });
  for (let i = 0; i < 9; i++) {
    const t = 0.3 + i * 0.07, [a, c] = q(t), [e, d] = q(t + 0.2), v = (i % 3) * 12 - 12;
    b.haar([[a, c + v, 7], [e, Math.min(-8, d + v * 1.1), 0.8]], i % 2 ? FELL : FELL_D, mix3(FELL, FELL_H, 0.4), { lk: 0.85 });
  }
  reif(b, q(0.1), q(0.3), 0.3, 19, 0.85, 9, KARNEOL);
}
