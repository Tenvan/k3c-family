// Römischer Späher: Schienenpanzer über roter Tunika, kurzer Reitermantel, Bronzeschienen und Köcher. Haltung und Bogen teilt er mit dem Goblin-Schützen.
import { glatt, glied, hex, klemme, kurve, mix, mix3, zufall } from '../../core';
import type { Schuetzengerippe } from '../foes/archerBody';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import { stoff } from '../foes/tones';
import { bogen, pfeil } from './scoutBow';
import { kopf } from './scoutHead';
import { blech, BLASS, BLASS_D, BRONZE, LEDER, LEDER_D, ROT, ROT_D, ROT_H, STAHL, STAHL_D, tuch } from './tones';

const HOSE = hex('#8a6a48');
const HOSE_D = hex('#46301f');
/** Heller Grat an der Unterkante der Schienen. */
const NIET = hex('#c9ced6');
const haut = (seed: number, o: P2) => stoff(BLASS, BLASS_D, 34, seed, o);

/** Marschsandale: Sohle, Riemen, blasse Zehen. */
function fuss(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const A = kreuz(l.knoechel, l.dreh);
  b.form(kurve(F([[-30, -30], [16, -34], [54, 0], [96, 18], [98, 36], [30, 40], [-38, 40], [-50, 18], [-42, -8]], A)), { f: haut(seed, l.knoechel), rund: 17, lk, ao: 0.35, win: 0.4 });
  b.form(kurve(F([[-52, 30], [30, 32], [100, 30], [104, 46], [-46, 46]], A)), { f: LEDER_D, rund: 6, lk, ao: 0.3 });
  for (const [x, y, u, v] of [[-30, -22, -6, 34], [10, -30, 30, 34], [44, -4, 62, 34], [-42, 4, 20, -10]]) b.strich(G([[x, y, 8], [u, v, 8]], A), mix3(LEDER, LEDER_D, 0.2), { lk, ao: 0.35, aoR: 5, nur: true });
}

function bein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, o = strecke(h, k), n = strecke(k, a), q = (t: number, v: number) => neben(k, a, t, v);
  fuss(b, l, lk, seed);
  b.form(glied([[...q(0, 0), 44], [...q(0.3, 4), 47], [...q(0.7, 0), 34], [...a, 27]]), { f: haut(seed, k), rund: 28, lk, ao: 0.35, win: n });
  // Beinschiene aus Bronze, vorn auf dem Schienbein
  b.form(kurve([q(-0.06, -48), q(0.3, -50), q(0.7, -40), q(0.94, -36), q(0.94, 2), q(0.6, 12), q(0.2, 16), q(-0.06, 8)]), { f: blech(hex('#d09a52'), hex('#80552a'), seed, k), rund: 20, lk, ao: 0.45, win: n, glanz: 0.4 });
  b.wulst(glied([[...q(0.05, -28), 9], [...q(0.45, -26), 10], [...q(0.85, -20), 8]]), 0.9, 10, 0.14);
  for (const t of [0.24, 0.72]) b.strich([[...q(t, 48 - t * 14), 7], [...q(t + 0.02, 4), 8]], LEDER_D, { lk, ao: 0.3, aoR: 5, nur: true });
  // Kniehose
  b.form(glied([[...h, 74], [...zwischen(h, k, 0.5), 68], [...zwischen(h, k, 0.86), 55], [...q(0.02, 0), 50]]), { f: tuch(HOSE, HOSE_D, seed + 2, k), rund: 32, lk, ao: 0.45, win: o });
  b.strich([[...q(0.02, 48), 8], [...q(0.04, 0), 9], [...q(0.02, -48), 8]], ROT_D, { lk, ao: 0.3, aoR: 6 });
  for (let i = 0; i < 3; i++) b.wulst(glied([[...neben(h, k, 0.42 + i * 0.17, 34), 7], [...neben(h, k, 0.5 + i * 0.17, -30), 6]]), -0.6, 9, -0.12);
}

function hand(b: Fellblatt, h: P2, w: number, lk: number, zieht: boolean): void {
  const A = kreuz(h, (w * 180) / Math.PI), f = haut(8, h);
  b.form(kurve(F([[-28, -22], [8, -29], [32, -22], [38, 2], [30, 24], [4, 27], [-28, 20]], A)), { f, rund: 15, lk, ao: 0.4, win: w + 1.4 });
  for (let i = 0; i < 3; i++) {
    const v = -16 + i * 15;
    b.form(glied(G(zieht ? [[14, v, 9], [40, v - 2, 9], [46, v + 8, 7], [34, v + 12, 6]] : [[4, v, 9], [30, v, 10], [38, v + 3, 8], [26, v + 6, 6]], A)), { f, rund: 6, lk, ao: 0.4, aoR: 5, win: w });
  }
}

/** Arm mit Tunikaärmel, Lederstulpe und Schulterschienen. */
function arm(b: Fellblatt, a: Arm, lk: number, seed: number, schienen: boolean): void {
  const { schulter: s, ellbogen: e, hand: h } = a, n = strecke(e, h), o = strecke(s, e), q = (t: number, v: number) => neben(e, h, t, v);
  b.form(glied([[...zwischen(s, e, 0.3), 46], [...zwischen(s, e, 0.7), 44], [...e, 36], [...q(0.3, 0), 40], [...q(0.75, 0), 30], [...h, 24]]), { f: haut(seed, e), rund: 24, lk, ao: 0.4, win: (x, y) => (Math.hypot(x - h[0], y - h[1]) < Math.hypot(x - s[0], y - s[1]) ? n : o) });
  b.form(glied([[...q(0.2, 0), 43], [...q(0.5, 0), 39], [...q(0.9, 0), 29]]), { f: stoff(LEDER, LEDER_D, 20, seed + 9, e), rund: 20, lk, ao: 0.35, win: n + 1.5 });
  for (const t of [0.24, 0.52, 0.84]) b.strich([[...q(t, 42 - t * 14), 6], [...q(t + 0.02, 0), 7], [...q(t, t * 14 - 42), 6]], BRONZE, { lk, ao: 0.3, aoR: 5, glanz: 0.3 });
  b.form(glied([[...s, 62], [...zwischen(s, e, 0.4), 58], [...zwischen(s, e, 0.68), 56]]), { f: tuch(ROT, ROT_D, seed + 3, e), rund: 28, lk, ao: 0.45, win: o });
  if (!schienen) return;
  for (let i = 3; i >= 0; i--) {
    const t = -0.02 + i * 0.13, v = 66 - i * 3;
    b.form(glied([[...neben(s, e, t + 0.03, v), 13], [...neben(s, e, t - 0.05, v * 0.45), 19], [...neben(s, e, t - 0.05, -v * 0.45), 19], [...neben(s, e, t + 0.03, -v), 13]]), { f: blech(STAHL, STAHL_D, seed + i, s), rund: 13, lk, ao: 0.55, aoR: 9, win: o + 1.57, glanz: 0.4 });
    b.haar([[...neben(s, e, t + 0.09, v * 0.9), 3], [...neben(s, e, t + 0.03, v * 0.4), 4], [...neben(s, e, t + 0.03, -v * 0.4), 4], [...neben(s, e, t + 0.09, -v * 0.9), 3]], NIET, NIET, { nk: 0.6, lk, glanz: 0.3 });
  }
  b.form(glied([[...neben(s, e, 0.02, -4), 11], [...neben(s, e, 0.05, 2), 11]]), { f: BRONZE, rund: 8, lk, ao: 0.4, aoR: 6, glanz: 0.5 });
}

/** Kurzer roter Reitermantel, vor der Brust gefibelt; der Saum fliegt nach. */
function mantel(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B, h } = g, t0 = B(30, -120), t1 = B(-88, -88), L = 420;
  const H = (u: number, v: number): P2 => {
    const a = zwischen(t1, t0, u), m = zwischen(t1, t0, 0.5), w = (Math.max(-74, -h.schw * (0.5 + 0.75 * v) - h.weh * 0.6 * v - 6) * Math.PI) / 180, l = L * v * (1 - 0.2 * u), q = (u - 0.5) * 170;
    // Die Breite steht quer zum Fall: Weht der Mantel waagerecht, klappt er nicht zum Strich zusammen
    const o: P2 = zwischen(a, [m[0] + Math.cos(w) * q, m[1] - Math.sin(w) * q], glatt(0, 0.5, v));
    return [o[0] + Math.sin(w) * l - 56 * v ** 0.6 * (1 - u), Math.min(-14 - 16 * u, o[1] + Math.cos(w) * l)];
  };
  b.form(kurve([t0, t1, H(-0.06, 0.2), H(0, 0.6), H(0.02, 0.98), H(0.2, 1.03), H(0.42, 0.96), H(0.66, 1.02), H(1, 0.92), H(1, 0.4)]), { f: tuch(ROT, ROT_D, 61, B(0, 0)), rund: 50, ao: 0.4, lk: 0.86, win: 1.7 });
  for (let i = 0; i < 4; i++) {
    const u = 0.12 + i * 0.24, falte = [0.22, 0.5, 0.78, 0.98].map((v, k) => [...H(u + 0.03 * Math.sin(v * 5 + i), v), 9 + k * 3] as [number, number, number]);
    b.wulst(glied(falte), i % 2 ? -1 : 1, 22, i % 2 ? -0.22 : 0.16);
  }
  b.haar([0, 0.2, 0.42, 0.66, 1].map((u, i) => [...H(u, [0.955, 1.0, 0.935, 0.99, 0.9][i]), 7]), hex('#d9b35a'), hex('#b98442'), { lk: 0.9 });
}

/** Köcher aus Leder mit Bronzebändern; liegt der Späher, liegt er flach. */
function koecher(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, brust: B } = g, r = zufall(9), ko = B(-92, 14), Q = kreuz([ko[0], Math.min(ko[1], -46)], mix(h.bw - 34, -93, glatt(-40, -85, h.bw)));
  for (let i = 0; i < 5; i++) {
    const x = -24 + i * 12, l = 50 + r() * 26;
    b.strich(G([[x * 0.8, -110, 4], [x * 1.3, -130 - l, 4]], Q), LEDER);
    b.form(kurve(F([[x * 1.25 - 11, -118 - l * 0.6, 1], [x * 1.3 - 12, -148 - l], [x * 1.3, -160 - l, 1], [x * 1.3 + 11, -146 - l], [x * 1.25 + 10, -116 - l * 0.6, 1]], Q)), { f: i % 2 ? hex('#d8cbb0') : ROT, rund: 6, ao: 0.5, aoR: 7 });
  }
  b.form(kurve(F([[-40, -126, 1], [36, -126, 1], [32, 60], [18, 126], [-20, 126], [-34, 60]], Q)), { f: stoff(LEDER, LEDER_D, 28, 71, B(0, 0)), rund: 24, ao: 0.5, win: 1.4 });
  for (const y of [-114, -40, 60]) b.strich(G([[-40, y, 8], [0, y + 6, 9], [36, y, 8]], Q), BRONZE, { ao: 0.4, aoR: 6, glanz: 0.35 });
}

/** Schienenpanzer: umlaufende Reifen, Brustplatte, Lederkante. */
function rumpf(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B, becken: P } = g, f = blech(STAHL, STAHL_D, 11, B(0, 0));
  b.form(kurve([...F([[30, -112], [88, -92], [108, -24], [92, 70]], B), ...F([[78, -90], [80, -14], [60, 40], [-52, 42], [-78, -8], [-72, -86]], P), ...F([[-90, 60], [-96, -20], [-72, -96]], B)]), { f: LEDER_D, rund: 54, ao: 0.5, win: 1.3 });
  for (let i = 0; i < 5; i++) {
    const v = 168 - i * 38, u = i / 4, x0 = mix(-82, -96, u), x1 = mix(86, 106, u);
    b.form(glied(G([[x0, v - 8, 20], [x0 * 0.4, v + 7, 23], [x1 * 0.45, v + 7, 23], [x1, v - 8, 20]], B)), { f, rund: 17, ao: 0.6, aoR: 10, win: 0.05 + (g.h.bw * Math.PI) / 180, glanz: 0.35 });
    b.haar(G([[x0 + 8, v + 9, 3], [x0 * 0.4, v + 23, 4], [x1 * 0.45, v + 23, 4], [x1 - 6, v + 9, 3]], B), NIET, NIET, { nk: 0.6, glanz: 0.3 });
  }
  b.form(kurve(F([[-60, -108], [40, -116], [90, -92], [106, -24], [60, 4], [-40, 2], [-92, -24], [-84, -84]], B)), { f, rund: 36, ao: 0.6, win: 1.2, glanz: 0.4 });
  b.wulst(glied(G([[34, -62, 20], [84, -54, 16]], B)), 0.6, 18, 0.12);
  for (const [x, y] of [[36, -20], [86, -28]]) b.form(glied(G([[x, y, 10], [x + 5, y, 10]], B)), { f: BRONZE, rund: 8, ao: 0.4, aoR: 6, glanz: 0.5 });
}

/** Tunikasaum, Lederstreifen und Gürtel mit Bronzescheiben. */
function schurz(b: Fellblatt, g: Schuetzengerippe): void {
  const { becken: P, h } = g, w = ((-h.schw * 0.7) * Math.PI) / 180, r = zufall(14);
  const H = (x: number, l: number): P2 => {
    const [a, c] = P(x, -4);
    return [a + Math.sin(w) * l + x * 0.16 * (l / 190), Math.min(-10, c + Math.cos(w) * l + h.weh * 0.05 * x * (l / 190))];
  };
  b.form(kurve([P(-82, -30), H(-92, 100), H(-98, 178), H(-60, 196), H(-20, 180), H(24, 198), H(66, 182), H(100, 186), H(94, 90), P(86, -30)]), { f: tuch(ROT, ROT_D, 24, P(0, 0)), rund: 30, ao: 0.5, win: 1.6 });
  for (const x of [-58, -6, 46]) b.wulst(glied([[...H(x, 60), 8], [...H(x + 4, 184), 13]]), -1, 14, -0.2);
  for (let i = 0; i < 6; i++) {
    const x = -80 + i * 32, l = 112 + r() * 14;
    b.form(glied([[...H(x, 6), 15], [...H(x, l * 0.6), 15], [...H(x, l), 14]]), { f: stoff(LEDER, LEDER_D, 20, 30 + i, P(0, 0)), rund: 9, ao: 0.6, aoR: 9, win: 1.5 });
    b.form(glied([[...H(x, l - 8), 9], [...H(x, l - 2), 9]]), { f: BRONZE, rund: 7, ao: 0.4, aoR: 5, glanz: 0.5 });
  }
  b.form(glied(G([[-84, -26, 17], [0, -12, 19], [88, -28, 17]], P)), { f: LEDER, rund: 11, ao: 0.6, aoR: 9 });
  for (const x of [-56, -14, 28, 66]) b.form(glied(G([[x, -17 - Math.abs(x) * 0.08, 11], [x + 4, -17 - Math.abs(x) * 0.08, 11]], P)), { f: BRONZE, rund: 8, ao: 0.4, aoR: 6, glanz: 0.5 });
}

/** Halstuch und die Fibel des Mantels. */
function halstuch(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B } = g;
  b.form(kurve(F([[-90, -92], [-40, -126], [40, -134], [84, -108], [70, -74], [10, -62], [-56, -64]], B)), { f: tuch(mix3(ROT, ROT_H, 0.4), ROT_D, 44, B(0, 0)), rund: 22, ao: 0.6, win: 0.1 });
  b.wulst(glied(G([[-70, -88, 8], [-4, -92, 9], [66, -102, 7]], B)), -0.9, 9, -0.18);
  b.form(glied(G([[54, -76, 15], [60, -74, 14]], B)), { f: hex('#d9a23c'), rund: 11, ao: 0.5, aoR: 7, glanz: 0.6 });
}

export function male(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, kopf: K } = g, an = h.bogen > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand);
  mantel(b, g);
  koecher(b, g);
  bein(b, g.beinF, 0.58, 12);
  bogen(b, g.bogenkreuz, g.fest ? h.zug : 0, h.bo);
  arm(b, g.armF, 0.7, 3, false);
  hand(b, g.armF.hand, wF, an ? 0.8 : 0.75, false);
  bein(b, g.beinN, 1, 16);
  rumpf(b, g);
  schurz(b, g);
  halstuch(b, g);
  kopf(b, K, h.maul, -h.zipf * 0.5 + h.weh * 0.6);
  if (h.pfeil > 0.5) pfeil(b, kreuz(g.armN.hand, h.nock > 0.5 ? h.bo : h.pw2));
  arm(b, g.armN, 1, 4, true);
  hand(b, g.armN.hand, wN, 1, klemme(h.nock) > 0.2);
}
