// Arme und Beine der Goblins und Häuptlinge: dicke Muskeln unter Fell, Krallenfüße, Fäuste. Dicke, Haut und Rüstzeug macht die Gliedart.
import { glied, hex, kurve, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import { F, G, kreuz, lot, neben, strecke, zwischen, type Abb, type P2 } from './rig';
import { pelz, zottel } from './shag';
import type { Arm, Bein } from './skeleton';
import { EISEN, FELL, FELL_D, HAUT, HAUT_D, KRALLE, LEDER, stoff, ZOTTEL, ZOTTEL_D } from './tones';

export interface Gliedart {
  haut: [RGB, RGB]; hell: RGB; haar: [RGB, RGB]; dick: number; kralle: RGB;
  /** Größe der Füße (1 = Goblin). */
  fuss?: number;
  /** Wickel am Schienbein und Schiene am Unterarm mit Reif; fehlt etwas, bleibt das Glied nackt. */
  wickel?: [RGB, RGB]; besatz?: [RGB, RGB]; schiene?: [RGB, RGB]; reif?: RGB;
}
export const GOBLIN: Gliedart = {
  haut: [HAUT, HAUT_D], hell: hex('#9a8b94'), haar: [ZOTTEL_D, ZOTTEL], dick: 1, kralle: KRALLE,
  wickel: [hex('#5d4636'), hex('#2b1f1c')], besatz: [FELL_D, FELL], schiene: [LEDER, hex('#2b1f1c')], reif: EISEN,
};

function fuss(b: Fellblatt, l: Bein, o: Gliedart, lk: number, seed: number): void {
  const d = l.dreh, g = o.fuss ?? 1, gross = (m: Abb): Abb => (x, y) => m(x * g, y * g), A = gross(kreuz(l.knoechel, d)), Z = gross(kreuz(A(62, 34), d > 0 ? Math.max(0, d - 34) : d)), f = stoff(o.haut[0], o.haut[1], 40, seed, l.knoechel);
  for (const [zx, zy, s] of [[44, 4, 0.85], [58, 8, 1], [38, 12, 1.05]]) {
    b.form(glied(G([[-20, -4 + zy * 0.3, 26 * s * g], [zx * 0.6, -4 + zy, 23 * s * g], [zx, zy, 18 * s * g]], Z)), { f, rund: 14, lk, ao: 0.3, win: 0.2 });
    b.form(kurve(F([[zx + 2, -10 + zy], [zx + 26, -4 + zy], [zx + 40 * s, 20, 1], [zx + 18, 18], [zx - 2, 12 + zy]], Z)), { f: o.kralle, rund: 8, lk: lk * 0.95, ao: 0.2 });
  }
  b.form(kurve(F([[-46, -34], [10, -50], [46, -26], [84, 8], [86, 40], [40, 56], [-48, 57], [-66, 34], [-62, -4]], A)), { f, rund: 26 * g, lk, ao: 0.35, win: 0.5 });
}

/** Wickel aus Leder und Fell am Schienbein. */
function wickel(b: Fellblatt, l: Bein, o: Gliedart, lk: number, seed: number): void {
  if (!o.wickel || !o.besatz) return;
  const { knie: k, knoechel: a } = l, [bh, bd] = o.besatz, w = strecke(k, a), r = zufall(seed * 7 + 1), q = (t: number, v: number) => neben(k, a, t, v * o.dick);
  b.form(glied([[...q(0.42, 6), 74 * o.dick], [...q(0.66, 2), 66 * o.dick], [...q(0.92, 0), 56 * o.dick]]), { f: stoff(o.wickel[0], o.wickel[1], 26, seed + 3, k), rund: 26, lk, ao: 0.3, win: w + 1.4 });
  for (let i = 0; i < 3; i++) {
    const t = 0.5 + i * 0.16, u = i % 2 ? 0.07 : -0.05;
    b.strich([[...q(t - u, 70 - i * 7), 9], [...q(t + 0.02, 0), 10], [...q(t + u, -68 + i * 7), 9]], mix3(o.wickel[1], LEDER, 0.5), { lk, ao: 0.3, aoR: 7 });
  }
  for (let i = 0; i < 9; i++) {
    const v = -74 + (148 * (i + r() * 0.8)) / 9;
    zottel(b, { ort: q(0.44 + r() * 0.05, v), w: lot(k, a) + (r() - 0.5) * 34 - v * 0.14, l: 46 + r() * 30, b: 13, f: mix3(bh, bd, 0.25 + r() * 0.7), lk });
  }
}

export function bein(b: Fellblatt, l: Bein, o: Gliedart, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, d = o.dick, m = zwischen(h, k, 0.45), w = zwischen(k, a, 0.38), w1 = strecke(h, k), w2 = strecke(k, a), f = stoff(o.haut[0], o.haut[1], 60, seed, k);
  fuss(b, l, o, lk, seed);
  b.form(glied([[...h, 118 * d], [...m, 110 * d], [...k, 82 * d], [w[0] - 14, w[1], 76 * d], [...a, 48 * (o.fuss ?? 1)]]), { f, rund: 48 * d, lk, ao: 0.4, win: (_x, y) => (y < k[1] ? w1 : w2) });
  b.wulst(glied([[m[0] + 20, m[1] - 30, 30], [k[0] - 6, k[1] - 34, 24]]), 0.7, 22, 0.1).wulst(glied([[k[0] + 16, k[1] - 6, 20], [k[0] + 18, k[1] + 22, 16]]), 0.8, 14, 0.16);
  pelz(b, { n: 18, seed: seed + 60, ort: (u, v) => neben(h, k, 0.35 + u * 0.7, (v - 0.5) * 150 * d), w: lot(h, k), l: 52, b: 10, lk, dunkel: o.haar, hell: [o.haut[0], o.hell], anteil: 0.45 });
  wickel(b, l, o, lk, seed);
}

/** Faust um einen Griff oder leere Klaue; w = Richtung des Unterarms im Bogenmaß. */
export function faust(b: Fellblatt, h: P2, w: number, o: Gliedart, lk: number, greift: boolean): void {
  const K = kreuz(h, (w * 180) / Math.PI), A: Abb = (x, y) => K(x * o.dick, y * o.dick), f = stoff(mix3(o.haut[0], hex('#8d7c7e'), 0.25), o.haut[1], 36, 8, h);
  b.form(kurve(F([[-34, -44], [10, -60], [52, -46], [70, -4], [56, 44], [10, 60], [-34, 44]], A)), { f, rund: 28, lk, ao: 0.4, win: w + 1.5 });
  for (let i = 0; i < 4; i++) {
    const v = -38 + i * 25;
    b.form(glied(G([[10, v, 13 * o.dick], [46, v + 1, 15 * o.dick], [66, v + 4, 13 * o.dick], [58, v + 8, 9 * o.dick]], A)), { f, rund: 9, lk, ao: 0.42, aoR: 8, win: w });
    b.haar([[...A(70, v + 5), 8], [...A(greift ? 60 : 92, v + 12), 1.5]], o.kralle, o.kralle, { lk });
  }
  b.form(glied(G([[-4, -46, 18 * o.dick], [30, -34, 17 * o.dick], [50, -14, 11 * o.dick]], A)), { f, rund: 12, lk, ao: 0.4, win: w + 0.5 });
}

/** Armschiene: Lederwickel mit Reif. */
function schiene(b: Fellblatt, a: Arm, o: Gliedart, lk: number, seed: number): void {
  if (!o.schiene) return;
  const w = strecke(a.ellbogen, a.hand), q = (t: number, v: number) => neben(a.ellbogen, a.hand, t, v * o.dick);
  const ring = (t: number, v: number, dick: number): Gl[] => [[...q(t, v), dick], [...q(t + 0.02, 0), dick * 1.15], [...q(t, -v), dick]];
  b.form(glied([[...q(0.42, 0), 80 * o.dick], [...q(0.62, 0), 72 * o.dick], [...q(0.84, 0), 58 * o.dick]]), { f: stoff(o.schiene[0], o.schiene[1], 24, seed + 9, a.ellbogen), rund: 30, lk, ao: 0.3, win: w + 1.5 });
  b.strich(ring(0.44, 80, 8), o.schiene[1], { lk });
  b.strich(ring(0.72, 68, 11), o.reif ?? EISEN, { lk, glanz: 0.9, ao: 0.4, aoR: 8 });
}

export type Armteil = 'alles' | 'arm' | 'faust';
/** Arm von der Schulter bis zur Faust; `teil` trennt beides, wenn der Waffengriff dazwischen liegt. */
export function arm(b: Fellblatt, a: Arm, o: Gliedart, lk: number, seed: number, teil: Armteil = 'alles', greift = true): void {
  const { schulter: s, ellbogen: e, hand: h } = a, d = o.dick, w1 = strecke(s, e), w2 = strecke(e, h), f = stoff(o.haut[0], o.haut[1], 64, seed, e);
  if (teil !== 'faust') {
    b.form(glied([[...s, 104 * d], [...zwischen(s, e, 0.42), 94 * d], [...e, 62 * d], [...zwischen(e, h, 0.15), 68 * d]]), { f, rund: 46, lk, ao: 0.5, win: w1 });
    b.wulst(glied([[...zwischen(s, e, 0.1), 40], [...zwischen(s, e, 0.5), 34]]), 0.75, 26, 0.14);
    b.form(glied([[...e, 62 * d], [...zwischen(e, h, 0.36), 80 * d], [...zwischen(e, h, 0.72), 62 * d], [...h, 50]]), { f, rund: 38, lk, ao: 0.35, win: w2 });
    b.wulst(glied([[...zwischen(e, h, 0.1), 20], [...zwischen(e, h, 0.55), 16]]), 0.7, 16, 0.12);
    pelz(b, { n: 34, seed: seed + 70, ort: (u, v) => neben(s, e, u * 0.95 - 0.1, (v - 0.5) * 168 * d * (1 - u * 0.25)), w: lot(s, e), l: 56, b: 10, lk, dunkel: o.haar, hell: [o.haut[0], o.hell] });
    schiene(b, a, o, lk, seed);
    schulterzotteln(b, a, o, lk, seed);
  }
  if (teil !== 'arm') faust(b, h, w2, o, lk, greift);
}

function schulterzotteln(b: Fellblatt, a: Arm, o: Gliedart, lk: number, seed: number): void {
  const r = zufall(seed + 40), [sx, sy] = a.schulter, w = strecke(a.schulter, a.ellbogen) + Math.PI / 2;
  for (let i = 0; i < 9; i++) {
    const v = -96 + i * 22 + r() * 10, ort: P2 = [sx - Math.cos(w) * v * 0.9 * o.dick, sy - 78 - Math.sin(w) * v * 0.5 + Math.abs(v) * 0.42];
    zottel(b, { ort, w: -v * 0.55 + (r() - 0.5) * 26, l: 60 + r() * 44, b: 14, f: mix3(o.haar[0], o.haar[1], r() * 0.7), lk });
  }
}
