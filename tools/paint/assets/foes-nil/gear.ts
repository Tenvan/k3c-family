// Was die Wächter vom Nil gemeinsam haben: Haut über Muskeln, Hände, Halskragen, Faltenschurz, Goldreife und das Königskopftuch.
import { glied, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import type { Farbe } from '../foes/tones';
import { GOLD, GOLD_D, GOLD_H, gold, KARNEOL, LAPIS, LAPIS_D, leinen, TUERKIS, zeile } from './tones';

/** Haut eines Glieds: Farbe je Ansatzpunkt und Lichtstufe. */
export type Haut = (seed: number, o: P2, lk: number) => Farbe;

/** Goldreif um das Glied a → c an der Lage t, halbe Breite v, mit farbigem Stein. */
export function reif(b: Fellblatt, a: P2, c: P2, t: number, v: number, lk: number, d = 11, stein: RGB = LAPIS): void {
  const bogen = (q: number, u: number): P2 => neben(a, c, t + (q * d) / Math.max(1, Math.hypot(c[0] - a[0], c[1] - a[1])), v * u);
  b.form(glied([[...bogen(0, 1), d * 0.85], [...bogen(0.5, 0), d * 1.15], [...bogen(0, -1), d * 0.85]]), { f: gold(61, a), rund: d, lk, ao: 0.55, aoR: 8, glanz: 0.6, win: strecke(a, c) + 1.57 });
  b.form(glied([[...bogen(0.5, -0.35), d * 0.55], [...bogen(0.5, 0.25), d * 0.55]]), { f: stein, rund: d * 0.5, lk, ao: 0.4, aoR: 4, glanz: 0.7 });
}

/** Nackter Arm: Schulter, Bizeps, Unterarm; `k` macht ihn dicker. Oberarm und Handgelenk tragen Gold. */
export function arm(b: Fellblatt, a: Arm, haut: Haut, lk: number, seed: number, k = 1): void {
  const { schulter: s, ellbogen: e, hand: h } = a, o = strecke(s, e), n = strecke(e, h);
  b.form(glied([[...e, 31 * k], [...neben(e, h, 0.28, -5), 37 * k], [...zwischen(e, h, 0.7), 27 * k], [...h, 20 * k]]), { f: haut(seed, e, lk), rund: 24 * k, lk, ao: 0.4, win: n });
  b.form(glied([[...neben(s, e, -0.02, 0), 50 * k], [...neben(s, e, 0.3, 2), 47 * k], [...neben(s, e, 0.55, 5), 42 * k], [...e, 32 * k]]), { f: haut(seed + 1, s, lk), rund: 30 * k, lk, ao: 0.5, win: o });
  b.wulst(glied([[...neben(s, e, 0.2, 6 * k), 12 * k], [...neben(s, e, 0.5, 9 * k), 15 * k], [...neben(s, e, 0.78, 5 * k), 8 * k]]), 0.6, 14, 0.12);
  reif(b, s, e, 0.56, 42 * k, lk, 11 * k);
  b.form(glied([[...zwischen(e, h, 0.62), 31 * k], [...zwischen(e, h, 0.92), 25 * k]]), { f: gold(seed + 7, h), rund: 20 * k, lk, ao: 0.5, aoR: 8, glanz: 0.5, win: n + 1.57 });
  for (const [i, t] of [0.66, 0.77, 0.88].entries()) b.strich([[...neben(e, h, t, 30 * k), 4], [...neben(e, h, t + 0.02, 0), 5], [...neben(e, h, t, -30 * k), 4]], i === 1 ? KARNEOL : LAPIS, { lk, nur: true, ao: 0.2, aoR: 4 });
}

/** Hand: greift um einen Schaft oder zeigt Finger; `kralle` = Länge der Krallen. */
export function hand(b: Fellblatt, h: P2, w: number, f: Farbe, lk: number, o: { greift: boolean; k?: number; kralle?: number; nagel?: RGB }): void {
  const A = kreuz(h, (w * 180) / Math.PI), k = o.k ?? 1, M = (p: Gl[]): Gl[] => p.map(([x, y, q]) => [x * k, y * k, q * k]);
  b.form(kurve(F(([[-28, -22], [8, -29], [34, -23], [40, 2], [32, 25], [4, 28], [-28, 20]] as Pt[]).map(([x, y]) => [x * k, y * k]), A)), { f, rund: 16 * k, lk, ao: 0.45, win: w + 1.4 });
  for (let i = 0; i < 4; i++) {
    const v = -19 + i * 13, sp = o.greift ? 0 : (i - 1.5) * 7;
    const p: Gl[] = o.greift ? [[14, v, 8.5], [42, v - 2, 9], [48, v + 8, 7], [34, v + 13, 6]] : [[18, v, 9], [48, v + sp, 8.5], [70, v + sp * 1.7 + 8, 6]];
    b.form(glied(G(M(p), A)), { f, rund: 7 * k, lk, ao: 0.45, aoR: 5, win: w });
    if (o.kralle) b.haar(G(M(o.greift ? [[38, v + 12, 5], [22, v + 20, 1]] : [[68, v + sp * 1.7 + 7, 6], [70 + o.kralle, v + sp * 2 + 22, 0.8]]), A), o.nagel ?? GOLD_H, GOLD_D, { lk, glanz: 0.5 });
  }
}

export type Fuss = (b: Fellblatt, l: Bein, f: Farbe, lk: number) => void;
/** Nacktes Bein mit Waden, goldene Schiene vorn; `fuss` malt den Fuß, sonst eine Sandale. */
export function bein(b: Fellblatt, l: Bein, haut: Haut, lk: number, seed: number, { k = 1, schiene = true, fuss = sandale as Fuss } = {}): void {
  const { huefte: h, knie: kn, knoechel: a } = l, o = strecke(h, kn), n = strecke(kn, a), q = (t: number, v: number) => neben(kn, a, t, v * k);
  fuss(b, l, haut(seed, a, lk), lk);
  b.form(glied([[...q(0, 0), 40 * k], [...q(0.26, 6), 46 * k], [...q(0.62, 2), 33 * k], [...a, 24 * k]]), { f: haut(seed, kn, lk), rund: 28 * k, lk, ao: 0.4, win: n });
  b.form(glied([[...h, 70 * k], [...zwischen(h, kn, 0.45), 62 * k], [...zwischen(h, kn, 0.85), 46 * k], [...q(0.03, 0), 41 * k]]), { f: haut(seed + 1, h, lk), rund: 34 * k, lk, ao: 0.45, win: o });
  b.wulst(glied([[...neben(h, kn, 0.3, -14 * k), 16], [...neben(h, kn, 0.6, -14 * k), 18], [...neben(h, kn, 0.86, -8 * k), 9]]), 0.6, 16, 0.12);
  if (!schiene) return;
  b.form(kurve([q(-0.08, -44), q(0.25, -46), q(0.65, -36), q(0.95, -32), q(0.95, 4), q(0.6, 10), q(0.2, 12), q(-0.06, 10)]), { f: gold(seed + 3, kn), rund: 20 * k, lk, ao: 0.5, win: n, glanz: 0.5 });
  b.strich([[...q(0.08, -18), 6], [...q(0.5, -16), 6], [...q(0.82, -12), 4]], LAPIS, { lk, nur: true, ao: 0.3, aoR: 5 });
}

function sandale(b: Fellblatt, l: Bein, f: Farbe, lk: number): void {
  const A = kreuz(l.knoechel, l.dreh);
  b.form(kurve(F([[-34, -26], [14, -34], [54, 0], [98, 20], [104, 38], [30, 42], [-40, 42], [-52, 18], [-44, -8]], A)), { f, rund: 18, lk, ao: 0.35, win: 0.4 });
  b.form(kurve(F([[-54, 33], [30, 34], [106, 32], [110, 46], [-48, 46]], A)), { f: mix3(GOLD, GOLD_D, 0.35), rund: 6, lk, ao: 0.3, glanz: 0.4 });
  for (const [x, y, u, v] of [[36, -12, 66, 30], [-36, 4, 20, -14]]) b.strich(G([[x, y, 6], [u, v, 7]], A), GOLD, { lk, ao: 0.35, aoR: 5, nur: true, glanz: 0.5 });
}

/** Breiter Halskragen: Ringe aus Gold, Lapis, Türkis, Karneol, am Rand Tropfen. `s` Größe, B = Brustkreuz, (mx, my) Mitte am Hals. */
export function kragen(b: Fellblatt, B: Abb, [mx, my]: P2, s = 1, breit = 1): void {
  const K = (x: number, y: number): P2 => B(mx + x * s * breit, my + y * s);
  const ring = (r: number, d: number, f: RGB | Farbe) => b.form(glied(G([[-112 * r, -2 + 30 * r, d * 0.8 * s], [-62 * r, -2 + 86 * r, d * s], [2, 108 * r, d * s], [66 * r, -2 + 86 * r, d * s], [112 * r, -2 + 26 * r, d * 0.75 * s]], K)), { f, rund: d * 0.85 * s, ao: 0.5, aoR: 8, glanz: 0.6, win: 0.2 });
  for (const t of zeile(-0.92, 0.92, 9)) b.form(glied(G([[106 * t, 112 - 86 * t * t, 8 * s], [110 * t, 126 - 90 * t * t, 7 * s]], K)), { f: Math.round(t * 8) % 2 ? TUERKIS : KARNEOL, rund: 7 * s, ao: 0.4, aoR: 5, glanz: 0.7 });
  ring(1, 16, gold(51, B(0, 0)));
  ring(0.79, 13, LAPIS);
  ring(0.6, 12, gold(52, B(0, 0)));
  ring(0.42, 11, TUERKIS);
  ring(0.22, 15, gold(53, B(0, 0)));
}

export interface Schurz { breit: number; lang: number; schw: number; stoff?: Farbe; saum?: RGB; seed?: number }
/** Faltenschurz aus Leinen mit Goldgürtel, vorn die steife Bahn aus Gold, Lapis und Karneol. */
export function schurz(b: Fellblatt, P: Abb, o: Schurz): void {
  const w = (-o.schw * Math.PI) / 180, B = o.breit, L = o.lang, s = B / 88, f = o.stoff ?? leinen(o.seed ?? 71, P(0, 0));
  const H = (x: number, l: number): P2 => {
    const [a, c] = P(x * s, 0), q = l * L;
    return [a + Math.sin(w * (0.6 + l * 0.6)) * q + x * s * 0.2 * l, Math.min(-10, c + Math.cos(w) * q)];
  };
  b.form(kurve([P(-88 * s, -8), H(-98, 0.45), H(-100, 0.94), H(-50, 1.02), H(10, 0.98), H(70, 1.03), H(98, 0.9), H(94, 0.4), P(86 * s, -8)]), { f, rund: 34 * s, ao: 0.6, win: 1.6 });
  for (const x of zeile(-80, 82, 8)) b.wulst(glied([[...H(x, 0.1), 4], [...H(x * 1.04, 0.55), 6 * s], [...H(x * 1.08, 0.97), 5 * s]]), -1, 8, -0.3);
  b.haar([-98, -48, 8, 68, 97].map((x, i) => [...H(x, [0.87, 0.95, 0.91, 0.96, 0.84][i]), 7 * s] as Gl), o.saum ?? LAPIS, o.saum ?? LAPIS, { nk: 0.5, deck: 0.9 });
  b.form(kurve([P(14 * s, 6), H(4, 0.5), H(-4, 1.1), H(38, 1.2), H(82, 1.08), H(74, 0.5), P(66 * s, 4)]), { f: gold(72, P(0, 0)), rund: 15 * s, ao: 0.6, win: 1.6, glanz: 0.4 });
  for (const [i, l] of [0.22, 0.42, 0.62, 0.82, 1.0].entries()) b.strich([[...H(14, l), 7 * s], [...H(40, l + 0.04), 9 * s], [...H(68, l), 7 * s]], [LAPIS, KARNEOL, TUERKIS][i % 3], { ao: 0.3, aoR: 4, nur: true });
  b.form(glied(G([[-90 * s, -6, 17 * s], [-10 * s, 12, 19 * s], [88 * s, -8, 17 * s]], P)), { f: gold(74, P(0, 0)), rund: 14, ao: 0.6, aoR: 9, glanz: 0.6 });
  for (const x of zeile(-70, 74, 5)) b.form(glied(G([[x * s - 3, 6 - Math.abs(x) * 0.12, 8 * s], [x * s + 3, 6 - Math.abs(x) * 0.12, 8 * s]], P)), { f: x > 30 && x < 50 ? KARNEOL : LAPIS, rund: 6, ao: 0.4, aoR: 5, glanz: 0.7 });
}

/** Königskopftuch um den Kopf K (x zur Nase): Streifen fächern von der Stirn in den Nacken, vorn fällt eine Bahn auf die Schulter. */
export function nemes(b: Fellblatt, K: Abb, schw: number, streifen: RGB = LAPIS, grund?: Farbe): void {
  const S = (x: number, y: number): P2 => K(x - Math.max(0, y) * 0.004 * schw, y), f = grund ?? gold(21, K(0, 0));
  b.form(kurve([S(100, -74), S(66, -126), S(-12, -152), S(-92, -130), S(-138, -56), S(-172, 40), S(-186, 124), S(-128, 150), S(-84, 142), S(-52, 166), S(-8, 150), S(-14, 60), S(-32, -10), S(-4, -56)] as Pt[]), { f, rund: 48, ao: 0.7, win: 1.6, glanz: 0.2 });
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    b.strich([[...S(mix(80, -28, t), mix(-116, -38, t)), 3], [...S(mix(-10, -66, t), mix(-142, -6, t)), 4.2], [...S(mix(-108, -84, t), mix(-96, 62, t)), 5.5], [...S(mix(-172, -36, t), mix(58, 150, t)), 5.5]], mix3(streifen, LAPIS_D, 0.35 * t), { nur: true, ao: 0.3, aoR: 5 });
  }
  b.wulst(glied([[...S(-34, -60), 10], [...S(-64, 30), 13], [...S(-62, 132), 8]]), -0.9, 14, -0.2);
}

/** Stirnreif mit aufgerichteter Kobra. */
export function stirnreif(b: Fellblatt, K: Abb, kobra = true): void {
  b.form(glied(G([[-116, -58, 11], [-30, -88, 14], [60, -94, 14], [108, -74, 11]], K)), { f: GOLD, rund: 12, ao: 0.6, aoR: 9, glanz: 0.6 });
  b.haar(G([[-120, -62, 3], [-30, -97, 5], [60, -103, 4]], K), GOLD_H, GOLD_H, { nk: 0.5, glanz: 0.6, deck: 0.8 });
  if (!kobra) return;
  b.form(glied(G([[88, -86, 12], [106, -116, 15], [98, -148, 12], [122, -164, 9], [140, -154, 4]], K)), { f: gold(23, K(92, -90)), rund: 12, ao: 0.4, aoR: 7, glanz: 0.6 });
  b.form(glied(G([[104, -116, 7], [102, -126, 7]], K)), { f: KARNEOL, rund: 5, ao: 0.3, aoR: 4, glanz: 0.6 });
}

