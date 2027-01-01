// Leib des Grünen Ritters: voller Plattenharnisch aus grünem Stahl mit Goldrändern, den Efeu und Moos zurückerobert haben.
import { glied, kurve, mix, zufall, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { waffe, type Arm, type Bein, type Gerippe, type Waffenhaltung } from '../foes/skeleton';
import { moos } from '../foes-worlds/bogHead';
import { axt, blatt, GRUEN, GRUEN_D, laubton, laubumhang, panzer, ranke } from './knightGear';
import { kopf } from './knightHead';
import { hand, type Handart } from './people';
import { GOLD, LEDER, LEDER_D } from './tones';

export type Rittergerippe = Gerippe<Waffenhaltung>;
const FAUST: Handart = { haut: [GRUEN, GRUEN_D], gross: 1.66, lang: 0.8 };
const saum = (b: Fellblatt, p: [number, number][], A: Abb, d: number, lk: number) => b.strich(G(p.map(([x, y]) => [x, y, d]), A), GOLD, { lk, glanz: 0.9, ao: 0.5, aoR: 6 });

/** Spitzer Eisenschuh aus Schienen. */
function schuh(b: Fellblatt, l: Bein, lk: number): void {
  const A = kreuz(l.knoechel, l.dreh), f = panzer(l.knoechel, 24);
  b.form(kurve(F([[-50, -44], [34, -50], [70, -8], [116, 14], [168, 44, 1], [150, 57], [-52, 57], [-66, 24]], A)), { f, rund: 28, lk, ao: 0.5, win: 0.4, glanz: 0.5 });
  for (const x of [34, 66, 98]) b.strich(G([[x - 16, -30 + x * 0.42, 4], [x + 8, 10 + x * 0.2, 5], [x + 4, 54, 4]], A), GRUEN_D, { lk, a: 0.75 });
}
function panzerbein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, q = (t: number, v: number) => neben(k, a, t, v), w1 = strecke(h, k), w2 = strecke(k, a);
  schuh(b, l, lk);
  b.form(glied([[...h, 92], [...zwischen(h, k, 0.5), 84], [...k, 62]]), { f: panzer(h), rund: 48, lk, ao: 0.5, win: w1, glanz: 0.5 });
  b.form(kurve([[...q(0, -58)], [...q(0, 54)], [...q(0.35, 62)], [...q(0.92, 40), 1], [...q(0.96, -42), 1], [...q(0.4, -60)]] as Pt[]), { f: panzer(k), rund: 42, lk, ao: 0.6, win: w2, glanz: 0.6 });
  b.wulst(glied([[...q(0.12, -14), 9], [...q(0.86, -10), 7]]), 0.9, 12, 0.14);
  b.strich([[...q(0.9, 42), 6], [...q(0.95, 0), 7], [...q(0.92, -42), 6]], GOLD, { lk, glanz: 0.9, ao: 0.4, aoR: 5 });
  // Kniebuckel mit Flügel
  const K = kreuz(k, (strecke(h, a) * 180) / Math.PI - 90);
  b.form(kurve(F([[-56, -40], [0, -58], [52, -36], [74, 4, 1], [46, 42], [-6, 54], [-58, 34]], K)), { f: panzer(k, 24), rund: 36, lk, ao: 0.7, glanz: 0.8 });
  saum(b, [[-52, 30], [-4, 46], [44, 34], [66, 2]], K, 6, lk);
  ranke(b, [q(0.1, 46), q(0.38, -10), q(0.62, -46), q(0.9, 0)], 6, 46, seed, lk);
  moos(b, zufall(seed + 1), (u, v) => q(0.94 + 0.16 * v, mix(-56, 50, u)), 16, 14, lk);
}

/** Armschienen; das Schulterstück malt `schulter` später darüber. */
function panzerarm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, q = (t: number, v: number) => neben(e, h, t, v);
  b.form(glied([[...s, 70], [...zwischen(s, e, 0.5), 62], [...e, 50]]), { f: panzer(s), rund: 40, lk, ao: 0.5, win: strecke(s, e), glanz: 0.5 });
  b.form(glied([[...e, 46], [...q(0.3, 0), 54], [...q(0.72, 0), 45], [...q(0.9, 0), 50]]), { f: panzer(e), rund: 36, lk, ao: 0.5, win: strecke(e, h), glanz: 0.6 });
  for (const t of [0.24, 0.84]) b.strich([[...q(t, 48), 6], [...q(t + 0.03, 0), 7], [...q(t, -48), 6]], GOLD, { lk, glanz: 0.9, ao: 0.4, aoR: 5 });
  b.form(glied([[...e, 44], [...q(0.05, -12), 36]]), { f: panzer(e, 22), rund: 34, lk, ao: 0.7, glanz: 0.8 });
  ranke(b, [zwischen(s, e, 0.5), e, q(0.5, 20), q(0.8, -30)], 6, 42, seed, lk);
}
/** Dreilagiges Schulterstück mit Moos und Eichenlaub. */
function schulter(b: Fellblatt, s: P2, w: number, lk: number, seed: number): void {
  const S = kreuz(s, w), f = panzer(s, 34), r = zufall(seed);
  for (const [y, g] of [[62, 0.84], [32, 0.95], [0, 1.06]]) {
    b.form(kurve(F([[-96 * g, 6 + y], [-82 * g, -52 + y], [-30, -88 + y], [34, -86 + y], [84 * g, -46 + y], [98 * g, 12 + y], [44, 34 + y], [-40, 36 + y]], S)), { f, rund: 46, lk, ao: 0.7, aoR: 12, glanz: 0.7, win: 0.2 });
    saum(b, [[-94 * g, 8 + y], [-40, 33 + y], [44, 31 + y], [95 * g, 12 + y]], S, 7, lk);
  }
  moos(b, r, (u, v) => S(mix(-80, 66, u), mix(-90, -44, v) + 36 * (u - 0.5) ** 2 * 4), 34, 17, lk);
  for (let i = 0; i < 6; i++) blatt(b, S(mix(-70, 60, i / 5), -66 - 14 * Math.sin((Math.PI * i) / 5)), -2.3 + i * 0.3 + (r() - 0.5) * 0.6, 62, laubton(0.45 + 0.55 * r(), 0.5), lk, true);
}

/** Brustplatte mit Grat und goldenem Eichenblatt, darunter Bauchreifen. */
function rumpf(b: Fellblatt, g: Rittergerippe): void {
  const { brust: B, becken: P } = g, f = panzer(B(0, 0), 46);
  b.form(kurve([...F([[-120, 40], [110, 40], [124, 120]], B), ...F([[118, -30], [0, 10], [-116, -30]], P), ...F([[-128, 110]], B)] as Pt[]), { f, rund: 60, ao: 0.5, lk: 0.9 });
  for (const t of [0.25, 0.55, 0.85]) b.strich([-126, -50, 30, 122].map((x, i) => [...zwischen(B(x, 100), P(x, -20), t).map((v, c) => v + (c && (i === 1 || i === 2) ? 12 : 0)), 5] as [number, number, number]), GRUEN_D, { a: 0.8 });
  b.form(kurve(F([[-150, -84], [-90, -134], [0, -150], [92, -132], [146, -78], [158, 0], [128, 72], [62, 112, 1], [-20, 106], [-112, 84], [-152, 10]], B)), { f, rund: 84, ao: 0.6, win: 1.3, glanz: 0.55 });
  b.wulst(glied(G([[70, -128, 16], [92, -20, 18], [66, 90, 12]], B)), 0.8, 20, 0.12);
  saum(b, [[-112, 80], [-20, 102], [62, 108], [126, 68]], B, 8, 1);
  saum(b, [[-80, -136], [0, -140], [84, -126]], B, 9, 1);
  blatt(b, B(34, 74), -1.5 + (g.h.bw * Math.PI) / 180, 150, GOLD, 1, true);
  ranke(b, [B(-140, -60), B(-70, -20), B(-20, 40), B(60, 60), B(120, 20)], 10, 54, 181);
  ranke(b, [B(-120, 70), P(-60, -60), P(20, -26), P(100, -50)], 8, 48, 182);
}

/** Schurz aus Bauchreifen und Beintaschen, davor Laub; Gürtel mit Goldschnalle. */
function schurz(b: Fellblatt, g: Rittergerippe): void {
  const { becken: P, h } = g, w = (-h.schw * 0.8 * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, 0);
    return [a + Math.sin(w) * l + x * l * 0.0013, Math.min(-16, c + Math.cos(w) * l)];
  }, r = zufall(85);
  for (let q = 3; q >= 0; q--) for (let i = 0; i < 6; i++) {
    const k = r();
    blatt(b, H(mix(-122, 118, (i + (q % 2) * 0.5) / 5.5), 24 + q * 34), 1.57 - w + (k - 0.5) * 0.5, 84, laubton(0.3 + 0.6 * k, 0.12 * q), 0.92, true);
  }
  for (const [x, d] of [[-84, 62], [80, 58]]) {
    const A = (u: number, v: number): P2 => H(x + u, v);
    b.form(kurve(F([[-d, 0], [d, 0], [d * 1.04, 70], [d * 0.6, 128], [0, 146, 1], [-d * 0.6, 128], [-d * 1.04, 70]], A)), { f: panzer(P(x, 0), 30), rund: 36, ao: 0.7, aoR: 14, glanz: 0.6, win: 1.5 });
    saum(b, [[-d, 66], [-d * 0.6, 122], [0, 140], [d * 0.6, 122], [d, 66]], A, 7, 1);
  }
  b.form(glied(G([[-132, -18, 26], [0, 4, 28], [132, -18, 26]], P)), { f: LEDER, rund: 20, ao: 0.6, aoR: 12 });
  b.strich(G([[-132, -4, 4], [0, 18, 4], [132, -4, 4]], P), LEDER_D, {});
  b.form(glied(G([[36, 0, 36], [42, 0, 36]], P)), { f: GOLD, rund: 24, ao: 0.6, aoR: 10, glanz: 1.1 });
  blatt(b, P(40, 26), -1.57, 54, GRUEN_D, 1);
}

export function male(b: Fellblatt, g: Rittergerippe): void {
  const { h, brust: B } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, wN = strecke(g.armN.ellbogen, g.armN.hand), wF = strecke(g.armF.ellbogen, g.armF.hand), waffen = () => axt(b, waffe(h), h.kwi, h.roll ?? 1);
  if (!haelt) waffen();
  laubumhang(b, B, -h.weh * 0.8 - 8 - Math.max(0, h.bw) * 0.5, Math.min(560, -B(0, -100)[1] * 0.78));
  if (!zwei) {
    panzerarm(b, g.armF, 0.62, 91);
    hand(b, g.armF.hand, wF, FAUST, 0.66, true);
  }
  panzerbein(b, g.beinF, 0.62, 93);
  // Auf der Schulter liegt die Axt hinter dem Kopf
  if (haelt) waffen();
  if (zwei) {
    panzerarm(b, g.armF, 0.66, 91);
    hand(b, g.armF.hand, wF, FAUST, 0.8, true);
  }
  schulter(b, g.armF.schulter, h.bw + 10, 0.66, 95);
  rumpf(b, g);
  panzerbein(b, g.beinN, 1, 97);
  schurz(b, g);
  kopf(b, g.kopf, h.weh * 0.6 + h.kw);
  panzerarm(b, g.armN, 1, 99);
  schulter(b, g.armN.schulter, h.bw - 8, 1, 101);
  hand(b, g.armN.hand, wN, FAUST, 1, haelt);
}
