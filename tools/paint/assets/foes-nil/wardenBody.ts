// Grabwächter: altes Skelett im Dienst des Pharaos, mit gestreiftem Königskopftuch, Goldkragen, Leinenschurz, Keule und hohem Schild.
import { glied, hex, klemme, kurve, mix, mix3, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { waffe } from '../foes/skeleton';
import type { Knochengerippe } from '../foes-cave/skeletonBody';
import { arm, bein, BLEICH, gebein, GRAU, hand, TIEF, wirbel } from '../foes-cave/skeletonBones';
import { kopf as schaedel } from '../foes-cave/skeletonHead';
import { reif as bindenreif, wickel } from '../foes-worlds/mummyWrap';
import { kragen, nemes, schurz, stirnreif } from './gear';
import { GOLD, gold, HOHL, KARNEOL, LAPIS, TUERKIS } from './tones';
import { keule, schild } from './wardenGear';

/** Wirbel vom Becken bis zum Schädel. */
function wirbelsaeule(b: Fellblatt, g: Knochengerippe): void {
  const stuetz: P2[] = [g.becken(-14, -20), g.becken(-34, -76), g.brust(-52, 92), g.brust(-66, 10), g.brust(-52, -84), g.brust(-14, -132), g.kopf(-44, 34)];
  const kette = kurve(stuetz.map(([x, y]) => [x, y]), false, 3).map(([x, y]): P2 => [x, y]), n = kette.length - 1;
  for (let i = 0; i <= n; i++) wirbel(b, kreuz(kette[i], (strecke(kette[Math.max(0, i - 1)], kette[Math.min(n, i + 1)]) * 180) / Math.PI + 90), mix(1.35, 0.96, i / n), 0.95);
}

/** Brustkorb: dunkle Höhle mit fernen Rippen, davor die nahen Bögen. */
function brustkorb(b: Fellblatt, B: Abb): void {
  b.form(kurve(F([[-62, -112], [10, -122], [72, -98], [96, -36], [92, 36], [56, 84], [0, 92], [-54, 80], [-78, 10], [-80, -60]], B)), { f: HOHL, rund: 40, lk: 0.3, ao: 0.3 });
  for (let i = 0; i < 4; i++) {
    const y = -58 + i * 38;
    b.feinform(glied(G([[-40, y + 2, 7], [20, y - 14, 8], [78, y + 4, 7]], B)), { f: mix3(GRAU, TIEF, 0.4), rund: 7, lk: 0.45, ao: 0.2, aoR: 5 }, 0.5);
  }
  const f = gebein(B(0, 0), 40);
  b.feinform(glied(G([[80, -98, 13], [90, -40, 12], [84, 26, 11], [74, 54, 6]], B)), { f, rund: 11, ao: 0.5, aoR: 7 });
  for (let i = 5; i >= 1; i--) {
    const y = -104 + i * 34, eng = i > 3 ? (i - 3) * 16 : 0, linie: Gl[] = [[-66, y - 4, 10], [-88 + eng * 0.4, y + 18, 11], [-56 + eng * 0.3, y + 42, 12], [2, y + 47, 12], [50 - eng, y + 32, 11], [84 - eng * 1.5, y + 6, 9]];
    if (i > 4) linie.length = 4;
    b.feinform(glied(G(linie, B), 7), { f, rund: 10, lk: 1 - i * 0.03, ao: 0.6, aoR: 8, win: 0.2, glanz: 0.12 }, 0.7);
  }
}

/** Schlüsselbeine und Becken. */
function guertel(b: Fellblatt, g: Knochengerippe): void {
  const { brust: B, becken: P } = g;
  b.feinform(kurve(F([[-70, -40], [-30, -46], [6, -24], [44, -48], [80, -40], [78, -2], [52, 34], [16, 50], [-22, 48], [-58, 26], [-76, -6]], P)), { f: gebein(P(0, 0), 36), rund: 26, ao: 0.5 });
  b.feinform(glied([[...B(66, -98), 9], [...zwischen(B(66, -98), g.armF.schulter, 0.6), 8], [...g.armF.schulter, 11]]), { f: mix3(BLEICH, GRAU, 0.3), rund: 8, lk: 0.7, ao: 0.4, aoR: 6 });
  b.feinform(glied([[...B(60, -100), 10], [...B(4, -106), 9], [...g.armN.schulter, 12]]), { f: gebein(B(0, 0), 26), rund: 9, ao: 0.5, aoR: 7 });
}

/** Goldschmuck am Glied und darunter ein Rest Leinenbinde. */
function schmuck(b: Fellblatt, a: P2, c: P2, lk: number, seed: number, v: number): void {
  wickel(b, { a, b: c, breit: () => v, n: 3, seed, lk, von: 0.34, bis: 0.66 });
  bindenreif(b, a, c, 0.3, v + 3, lk);
  bindenreif(b, a, c, 0.72, v + 2, lk);
}

/** Skarabäus mit Flügeln als Brustschmuck. */
function pektoral(b: Fellblatt, B: Abb): void {
  const K: Abb = (x, y) => B(30 + x, 6 + y);
  for (const s of [-1, 1]) b.form(kurve(F([[0, 4], [s * 34, -18], [s * 74, -30, 1], [s * 66, -4], [s * 34, 14], [0, 18]], K)), { f: s < 0 ? LAPIS : TUERKIS, rund: 9, ao: 0.6, aoR: 8, glanz: 0.7 });
  for (const s of [-1, 1]) b.haar(G([[0, -2, 4], [s * 36, -22, 5], [s * 74, -32, 3]], K), GOLD, GOLD, { nk: 0.6, glanz: 0.7 });
  b.form(glied(G([[0, -10, 15], [0, 14, 18]], K)), { f: gold(41, K(0, 0)), rund: 15, ao: 0.6, aoR: 7, glanz: 0.9 });
  b.form(glied(G([[0, -32, 11], [0, -30, 11]], K)), { f: KARNEOL, rund: 9, ao: 0.5, aoR: 5, glanz: 1 });
}

/** Schild am fernen Arm. Fällt das Skelett auseinander, kippt er zu Boden. */
function schildlage(g: Knochengerippe): { m: P2; w: number; schmal: number } {
  const { h } = g, [x, y] = g.armF.hand, liegt = h.keule > 0.5 ? 0 : klemme((y + 420) / 330);
  return { m: [x + 26 + 50 * liegt, Math.min(y + 10, mix(-236, -76, liegt))], w: mix(h.bw * 0.35 - 4, 84, liegt), schmal: mix(1.06, 0.66, liegt) };
}

export function male(b: Fellblatt, g: Knochengerippe): void {
  const { h, brust: B, becken: P } = g, haelt = h.keule > 0.5, vorn = h.kvorn > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), zeug = () => keule(b, waffe(h), h.kwi), s = schildlage(g), vorm = s.m[0] > B(40, 0)[0] || !haelt;
  if (!vorm) schild(b, s.m, s.w, s.schmal, 0.85);
  arm(b, g.armF, 0.7, 3);
  schmuck(b, g.armF.ellbogen, g.armF.hand, 0.7, 21, 19);
  hand(b, g.armF.hand, wF, 0.74, true);
  bein(b, g.beinF, 0.68, 12);
  schmuck(b, g.beinF.knie, g.beinF.knoechel, 0.65, 22, 25);
  if (vorm) schild(b, s.m, s.w, s.schmal, 0.95);
  if (!vorn) zeug();
  brustkorb(b, B);
  wirbelsaeule(b, g);
  bein(b, g.beinN, 1, 16);
  schmuck(b, g.beinN.knie, g.beinN.knoechel, 1, 23, 28);
  guertel(b, g);
  schurz(b, P, { breit: 88, lang: 188, schw: h.schw });
  pektoral(b, B);
  kragen(b, B, [2, -138], 1.02, 1);
  const K: Abb = (x, y) => g.kopf(x * 1.1 - 6, y * 1.1 - 12);
  schaedel(b, g.kopf, h.maul);
  nemes(b, K, h.schw);
  stirnreif(b, K);
  arm(b, g.armN, 1, 4);
  schmuck(b, g.armN.ellbogen, g.armN.hand, 1, 24, 20);
  b.form(glied([[...g.armN.schulter, 32], [...zwischen(g.armN.schulter, g.armN.ellbogen, 0.2), 30]]), { f: gold(42, g.armN.schulter), rund: 24, ao: 0.6, aoR: 10, glanz: 0.8, win: 1.2 });
  b.strich([[...zwischen(g.armN.schulter, g.armN.ellbogen, 0.02), 9], [...zwischen(g.armN.schulter, g.armN.ellbogen, 0.06), 9]], hex('#2f5fb0'), { nur: true, glanz: 0.9 });
  if (vorn) zeug();
  hand(b, g.armN.hand, wN, 1, haelt);
}
