// Goblin-Bogenschütze: hagerer Leib, Umhang aus Wolfsfell, Köcher, gewickelte Beine. Einheiten: stehend rund 1000 hoch.
import { glatt, glied, hex, klemme, kurve, mix, mix3, zufall } from '../../core';
import { kopf, ohr } from './archerHead';
import { bogen, pfeil } from './archerBow';
import type { Fellblatt } from './fur';
import { F, G, kreuz, lot, neben, strecke, zwischen, type Abb, type P2 } from './rig';
import { zottel } from './shag';
import type { Arm, Bein, Gerippe, Haltung, Mass } from './skeleton';
import { HAUT, HAUT_D, HOLZ, KRALLE, LEDER, LEDER_D, PELZ, PELZ_D, pelzton, stoff } from './tones';

/** Ferne Hand am Bogen, nahe Hand an der Sehne. */
export interface Schuetzenhaltung extends Haltung {
  /** Bogenwinkel (0 zielt waagerecht, + nach unten), Auszug, Schwingung der Sehne, 0 = Bogen liegt bei lx/ly. */
  bo: number; zug: number; sehne: number; bogen: number; lx: number; ly: number;
  /** 1 = nahe Hand an der Sehne, 1 = Pfeil in der Hand, Winkel des Pfeils in der freien Hand, Kapuzenzipfel (+ hängt tiefer). */
  nock: number; pfeil: number; pw2: number; zipf: number;
}
export type Schuetzengerippe = Gerippe<Schuetzenhaltung> & { bogenkreuz: Abb; fest: boolean };
export const MASS: Mass = { bein: [246, 238], arm: [226, 218], rumpf: 238, schulterN: [-44, -66], schulterF: [64, -62], huefteN: [-30, 20], huefteF: [34, 16], knoechel: 46, ballen: 84, ferse: 40 };

const TUCH = hex('#5e4f4c');
const TUCH_D = hex('#251e20');
const RIEMEN = hex('#7a5842');
const HELL = hex('#8f8189');

function fuss(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const A = kreuz(l.knoechel, l.dreh), Z = kreuz(A(66, 28), l.dreh > 0 ? Math.max(0, l.dreh - 36) : l.dreh), f = stoff(HAUT, HAUT_D, 36, seed, l.knoechel);
  for (const [zy, s] of [[2, 0.9], [8, 1.1], [12, 1]]) {
    b.form(glied(G([[-22, zy * 0.4, 17], [22 * s, zy, 14], [44 * s, zy + 2, 10]], Z)), { f, rund: 9, lk, ao: 0.3 });
    b.form(kurve(F([[42 * s, zy - 7], [66 * s, zy], [82 * s, 18, 1], [58 * s, 15], [40 * s, zy + 9]], Z)), { f: KRALLE, rund: 6, lk, ao: 0.2 });
  }
  b.form(kurve(F([[-30, -26], [10, -38], [48, -14], [84, 14], [80, 38], [30, 46], [-34, 46], [-48, 26], [-42, -4]], A)), { f, rund: 18, lk, ao: 0.35, win: 0.4 });
}

/** Schlankes Bein mit kreuzweise gewickelten Bändern. */
function bein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, o = strecke(h, k), n = strecke(k, a), w = zwischen(k, a, 0.3), r = zufall(seed * 3 + 1);
  fuss(b, l, lk, seed);
  b.form(glied([[...h, 72], [...zwischen(h, k, 0.42), 66], [...k, 47], [w[0] - 9, w[1], 49], [...zwischen(k, a, 0.7), 35], [...a, 28]]), { f: stoff(TUCH, TUCH_D, 46, seed, k), rund: 32, lk, ao: 0.4, win: (_x, y) => (y < k[1] ? o : n) });
  b.wulst(glied([[k[0] + 10, k[1] - 6, 14], [k[0] + 12, k[1] + 18, 12]]), 0.8, 11, 0.2);
  for (let i = 0; i < 6; i++) {
    const t = 0.1 + i * 0.145, v = mix(50, 31, t), u = i % 2 ? 0.07 : -0.06;
    b.strich([[...neben(k, a, t - u, v), 8], [...neben(k, a, t + 0.01, 0), 10], [...neben(k, a, t + u, -v), 8]], mix3(RIEMEN, hex('#a8866a'), r() * 0.5), { lk, ao: 0.35, aoR: 6 });
  }
  for (let i = 0; i < 2; i++) {
    const t = 0.5 + i * 0.2, v = 62 - i * 8;
    b.strich([[...neben(h, k, t - 0.03, v), 9], [...neben(h, k, t, 0), 10], [...neben(h, k, t + 0.04, -v), 9]], RIEMEN, { lk, ao: 0.3, aoR: 6 });
  }
  for (let i = 0; i < 12; i++) zottel(b, { ort: neben(h, k, 0.1 + r() * 0.8, (r() - 0.5) * 100), w: lot(h, k) + (r() - 0.5) * 40, l: 44 + r() * 26, b: 8, f: mix3(TUCH_D, hex('#857180'), r() * 0.8), lk, deck: 0.7 });
}

function hand(b: Fellblatt, h: P2, w: number, lk: number, zieht: boolean): void {
  const A = kreuz(h, (w * 180) / Math.PI), f = stoff(mix3(HAUT, HELL, 0.35), HAUT_D, 28, 8, h);
  b.form(kurve(F([[-28, -24], [8, -32], [34, -24], [42, 2], [32, 26], [4, 30], [-28, 22]], A)), { f, rund: 16, lk, ao: 0.4, win: w + 1.4 });
  for (let i = 0; i < (zieht ? 3 : 4); i++) {
    const v = zieht ? -16 + i * 15 : -24 + i * 16;
    b.form(glied(G(zieht ? [[14, v, 9], [44, v - 2, 9], [52, v + 8, 7], [38, v + 12, 6]] : [[2, v, 9], [32, v, 10], [42, v + 3, 8], [28, v + 6, 6]], A)), { f, rund: 6, lk, ao: 0.4, aoR: 5, win: w });
  }
}

function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, f = stoff(HAUT, HAUT_D, 44, seed, e), n = strecke(e, h), o = strecke(s, e), r = zufall(seed + 5), q = (t: number, v: number) => neben(e, h, t, v);
  b.form(glied([[...s, 58], [...zwischen(s, e, 0.45), 53], [...e, 37]]), { f, rund: 28, lk, ao: 0.5, win: o });
  for (let i = 0; i < 14; i++) zottel(b, { ort: neben(s, e, r(), (r() - 0.5) * 84), w: lot(s, e) + (r() - 0.5) * 40, l: 44 + r() * 22, b: 8, f: r() < 0.5 ? mix3(HAUT, HELL, r() * 0.7) : HAUT_D, lk, deck: 0.7 });
  b.form(glied([[...e, 37], [...q(0.3, 0), 43], [...q(0.72, 0), 33], [...h, 27]]), { f, rund: 24, lk, ao: 0.35, win: n });
  b.form(glied([[...q(0.3, 0), 45], [...q(0.55, 0), 40], [...q(0.86, 0), 31]]), { f: stoff(LEDER, LEDER_D, 20, seed + 9, e), rund: 20, lk, ao: 0.3, win: n + 1.5 });
  for (let i = 0; i < 4; i++) {
    const t = 0.34 + i * 0.15, v = 43 - i * 3.6;
    b.strich([[...q(t - 0.05, v), 5], [...q(t, 0), 6], [...q(t + 0.05, -v), 5]], hex('#a8866a'), { lk, ao: 0.3, aoR: 5 });
  }
}

/** Zottelumhang vom Nacken bis zur Kniekehle. */
function umhang(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B, h } = g, r = zufall(6), t0 = B(20, -128), t1 = B(-92, -96), t2 = B(-104, 40), L = 470;
  const H = (u: number, v: number): P2 => {
    const a = zwischen(t1, t0, u), w = ((-h.schw * (0.5 + 0.7 * v) - h.weh * 0.5 * v) * Math.PI) / 180, l = L * v * (1 - 0.16 * u);
    return [a[0] + Math.sin(w) * l - 66 * v ** 0.6 * (1 - u), Math.min(-12 - 20 * u, a[1] + Math.cos(w) * l)];
  };
  b.form(kurve([t0, t1, t2, H(0, 0.5), H(0, 0.8), H(0.05, 1), H(0.4, 0.94), H(0.75, 0.96), H(1, 0.84), H(1, 0.4)]), { f: stoff(PELZ, PELZ_D, 60, 61, B(0, 0)), rund: 54, ao: 0.4, lk: 0.8, win: 1.7 });
  for (let q = 0; q < 5; q++) for (let i = 0; i < 11; i++) {
    zottel(b, { ort: H((i + r()) / 11, 0.16 + q * 0.185 + r() * 0.08), w: -h.schw - h.weh * 0.6 + (r() - 0.5) * 24, l: 90 + r() * 70, b: 17, f: pelzton(r, 0.45), lk: 0.78 + 0.05 * q, bieg: -h.weh * 0.4 });
  }
}

/** Köcher mit Pfeilen; liegt der Schütze, liegt auch der Köcher flach. */
function koecher(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, brust: B } = g, r = zufall(9), ko = B(-100, 34), Q = kreuz([ko[0], Math.min(ko[1], -46)], mix(h.bw - 40, -93, glatt(-40, -85, h.bw)));
  for (let i = 0; i < 6; i++) {
    const x = -26 + i * 10, l = 60 + r() * 34;
    b.strich(G([[x * 0.8, -110, 4], [x * 1.3, -130 - l, 4]], Q), HOLZ);
    b.form(kurve(F([[x * 1.25 - 12, -120 - l * 0.6, 1], [x * 1.3 - 13, -150 - l], [x * 1.3, -162 - l, 1], [x * 1.3 + 12, -148 - l], [x * 1.25 + 11, -118 - l * 0.6, 1]], Q)), { f: i % 2 ? hex('#8a6d7c') : hex('#3d3040'), rund: 6, ao: 0.5, aoR: 7 });
  }
  b.form(kurve(F([[-44, -126, 1], [40, -126, 1], [34, 60], [22, 130], [-22, 130], [-36, 60]], Q)), { f: stoff(LEDER, LEDER_D, 28, 71, B(0, 0)), rund: 24, ao: 0.5, win: 1.4 });
  for (const y of [-112, 20]) b.strich(G([[-42, y, 9], [0, y + 6, 10], [38, y, 9]], Q), RIEMEN, { ao: 0.4, aoR: 6 });
}

/** Schmaler Brustkorb mit Rippen. */
function rumpf(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B, becken: P } = g;
  b.form(kurve([...F([[30, -118], [92, -92], [112, -20], [96, 70]], B), ...F([[74, -96], [82, -10], [60, 44], [-50, 46], [-78, -6], [-70, -90]], P), ...F([[-96, 60], [-104, -20], [-78, -98]], B)]), { f: stoff(HAUT, HAUT_D, 60, 11, B(0, 0)), rund: 58, ao: 0.5, win: 1.3 });
  for (let i = 0; i < 4; i++) b.wulst(glied(G([[10, -14 + i * 26, 5], [60, -4 + i * 26, 6], [98, -18 + i * 26, 5]], B)), -0.7, 7, -0.24);
  b.wulst(glied(G([[40, -58, 18], [90, -50, 16]], B)), 0.5, 18, 0.1);
}

/** Lendenzotteln, Gürtel und Köcherriemen. */
function lenden(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B, becken: P, h } = g, r = zufall(14);
  for (let q = 0; q < 2; q++) for (let i = 0; i < 9; i++) {
    const x = mix(-82, 86, (i + r()) / 9);
    zottel(b, { ort: P(x, -6 + q * 20), w: -h.schw * 0.8 + (r() - 0.5) * 18 + x * 0.05, l: 130 + r() * 80 - q * 30, b: 17, f: q ? pelzton(r, 0.4) : mix3(TUCH_D, TUCH, r()), lk: 0.95, bieg: -h.weh * 0.3 });
  }
  b.form(glied(G([[-82, -22, 17], [0, -8, 18], [86, -24, 17]], P)), { f: LEDER, rund: 11, ao: 0.6, aoR: 9 });
  b.form(glied(G([[34, -10, 15], [38, -8, 14]], P)), { f: hex('#d5c5aa'), rund: 9, ao: 0.5, aoR: 7 });
  b.strich(G([[-84, -92, 11], [10, 0, 12], [96, 84, 11]], B), LEDER, { ao: 0.5, aoR: 8, nur: true });
}

export function male(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, brust: B, kopf: K } = g, r = zufall(7), an = h.bogen > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand);
  ohr(b, K, true, h.ohr);
  umhang(b, g);
  koecher(b, g);
  bein(b, g.beinF, 0.58, 12);
  bogen(b, g.bogenkreuz, g.fest ? h.zug : 0, h.bo);
  arm(b, g.armF, 0.66, 3);
  hand(b, g.armF.hand, wF, an ? 0.8 : 0.75, false);
  rumpf(b, g);
  bein(b, g.beinN, 1, 16);
  lenden(b, g);
  for (let i = 0; i < 40; i++) {
    const u = r();
    zottel(b, { ort: B(mix(-104, 104, u), mix(-128, -58, r())), w: mix(-46, 40, u) - h.bw + (r() - 0.5) * 30 - h.weh * 0.3, l: 70 + r() * 50, b: 14, f: pelzton(r, 0.55), lk: 0.95 });
  }
  kopf(b, K, h.maul, h.zipf);
  ohr(b, K, false, h.ohr);
  if (h.pfeil > 0.5) pfeil(b, kreuz(g.armN.hand, h.nock > 0.5 ? h.bo : h.pw2));
  arm(b, g.armN, 1, 4);
  hand(b, g.armN.hand, wN, 1, klemme(h.nock) > 0.2);
}
