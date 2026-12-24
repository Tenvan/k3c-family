// Haut des Troll-Königs: graugrünes Leder mit Poren, Krusten und Falten. Das Muster hängt im Kreuz des Körperteils und dreht sich mit.
import { fbm, glied, hex, klemme, kurve, mix, mix3, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import type { Farbe } from '../foes/tones';
import { zapfen } from './dripstone';
import { setzeStein } from './rock';

export const HAUT = hex('#a0ab9a');
export const HAUT_D = hex('#4d5e5f');
export const HAUT_H = hex('#cfd0b4');
const ROETE = hex('#a8735f');
export const NAGEL = hex('#cfc6a6');

/** Hautton um den Anker o in Richtung w (Bogenmaß); `rot` 0..1 mischt durchblutete Stellen bei. */
export function haut([ox, oy]: P2, w: number, seed: number, rot = 0): Farbe {
  const c = Math.cos(w), s = Math.sin(w);
  return (x, y): RGB => {
    const u = (x - ox) * c + (y - oy) * s, v = -(x - ox) * s + (y - oy) * c, n = fbm(u / 110 + 40, v / 90 + 40, 3, seed), k = fbm(u / 34 + 70, v / 40 + 70, 3, seed + 2), p = fbm(u / 12 + 90, v / 14 + 90, 2, seed + 3);
    let f = mix3(HAUT_D, HAUT, klemme(n * 1.5 - 0.14));
    f = mix3(f, ROETE, rot * klemme(n * 1.6 - 0.3));
    return mix3(mix3(f, HAUT_H, 0.5 * klemme((k - 0.56) * 4)), HAUT_D, 0.4 * klemme((0.4 - p) * 4));
  };
}

/** Raut die zuletzt gemalte Form auf: Poren und Krusten kippen die Normalen, Vertiefungen werden dunkler. `k` = Stärke. */
export function rauh(b: Fellblatt, [ox, oy]: P2, w: number, seed: number, k = 1): void {
  const m = b.letzte, c = Math.cos(w), s = Math.sin(w), e = 2.4;
  if (!m) return;
  const h = (x: number, y: number) => {
    const u = (x - ox) * c + (y - oy) * s, v = -(x - ox) * s + (y - oy) * c;
    return (fbm(u / 40 + 30, v / 48 + 30, 2, seed) - 0.5) * 22 + (fbm(u / 15 + 60, v / 18 + 60, 2, seed + 1) - 0.5) * 11;
  };
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const a = m.d[y * m.w + x], i = (y + m.y0) * b.w + x + m.x0;
    if (a < 0.2) continue;
    const X = (x + m.x0 + 0.5) / b.S + b.ox, Y = (y + m.y0 + 0.5) / b.S + b.oy, h0 = h(X, Y);
    b.nx[i] = klemme(b.nx[i] - ((h(X + e, Y) - h0) / e) * 0.4 * k * a, -1, 1);
    b.ny[i] = klemme(b.ny[i] - ((h(X, Y + e) - h0) / e) * 0.4 * k * a, -1, 1);
    for (let q = 0; q < 3; q++) b.alb[i * 3 + q] *= 1 + klemme(h0 / 24, -0.25, 0.16) * k * a;
    b.fein[i] = Math.max(b.fein[i], 0.4 * a);
  }
}

/** Nimmt der zuletzt gemalten Form den nassen Glanz: Steile Stellen fangen das Hauptlicht nur noch gedämpft, Leder statt Metall. */
export function matt(b: Fellblatt, k = 0.67): void {
  const m = b.letzte;
  if (m) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const a = m.d[y * m.w + x], i = (y + m.y0) * b.w + x + m.x0, l = Math.hypot(b.nx[i], b.ny[i]);
    if (a < 0.2 || l < 0.01) continue;
    const q = mix(1, (k * Math.tanh(l / k)) / l, a);
    b.nx[i] *= q;
    b.ny[i] *= q;
    b.lk[i] *= mix(1, 0.86, a);
  }
}

/** Hautfalte: dunkle Kehle mit hellem Wulst darüber. */
export function falte(b: Fellblatt, p: Gl[], k = 1): void {
  b.wulst(glied(p), -0.9 * k, 9, -0.4 * k).wulst(glied(p.map(([x, y, w]) => [x - 5, y - 17, w * 1.3])), 0.8 * k, 11, 0.16 * k);
}
/** Warzen, je Ort und Größe. */
export function warzen(b: Fellblatt, A: Abb, l: [number, number, number][], lk = 1): void {
  for (const [x, y, s] of l) b.form(glied(G([[x - s * 0.3, y, s], [x + s * 0.3, y + 1, s * 0.9]], A), 4), { f: mix3(HAUT_H, HAUT, 0.45), rund: s, ao: 0.6, aoR: 7, lk });
}

/** Ein Stück Glied: Form, Hautton entlang der Achse, Aufrauung. */
function stueck(b: Fellblatt, p: Gl[], seed: number, lk: number, rund: number, rot = 0): void {
  const o: P2 = [p[0][0], p[0][1]], e = p[p.length - 1], w = strecke(o, [e[0], e[1]]);
  b.form(glied(p), { f: haut(o, w, seed, rot), rund, lk, ao: 0.52, aoR: 20, win: w + 1.3 });
  rauh(b, o, w, seed + 5);
}

function fuss(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const d = l.dreh, A = kreuz(l.knoechel, d), Z = kreuz(A(80, 26), d > 0 ? Math.max(0, d - 34) : d), f = haut(l.knoechel, (d * Math.PI) / 180, seed);
  b.form(kurve(F([[-70, -40], [10, -66], [74, -40], [112, -2], [116, 40], [60, 61], [-56, 62], [-84, 40], [-84, -4]], A)), { f, rund: 34, lk, ao: 0.4, win: 0.5 });
  rauh(b, l.knoechel, (d * Math.PI) / 180, seed);
  matt(b);
  for (const [x, y, s] of [[34, -14, 0.8], [46, 4, 0.95], [30, 14, 1.1]]) {
    b.form(glied(G([[-14, y, 30 * s], [x * 0.6, y + 2, 30 * s], [x, y + 6, 24 * s]], Z)), { f, rund: 18, lk, ao: 0.5, aoR: 10, win: 0.2 });
    b.form(kurve(F([[x + 2, y - 12 * s], [x + 22 * s, y - 6], [x + 30 * s, y + 14, 1], [x + 8, y + 18]], Z)), { f: NAGEL, rund: 8, lk: lk * 0.95, ao: 0.3, aoR: 6, glanz: 0.3 });
  }
}

export function bein(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, m = zwischen(h, k, 0.45), w = zwischen(k, a, 0.42), q = (t: number, v: number) => neben(k, a, t, v);
  fuss(b, l, lk, seed);
  stueck(b, [[...k, 104], [w[0] - 12, w[1], 100], [...a, 74]], seed + 1, lk, 54);
  falte(b, [[...q(0.62, 76), 6], [...q(0.7, 0), 10], [...q(0.62, -76), 6]], 0.8);
  falte(b, [[...q(0.84, 66), 5], [...q(0.92, 0), 8], [...q(0.84, -66), 5]], 0.7);
  matt(b);
  stueck(b, [[...h, 158], [...m, 148], [...k, 108]], seed, lk, 64);
  b.wulst(glied([[m[0] + 26, m[1] - 30, 40], [k[0], k[1] - 40, 30]]), 0.6, 30, 0.1).wulst(glied([[k[0] + 20, k[1] - 6, 30], [k[0] + 24, k[1] + 24, 22]]), 0.7, 18, 0.16);
  matt(b);
}

/** Armreif aus Leder mit Knochendornen; t = Lage auf dem Unterarm. */
function reif(b: Fellblatt, a: Arm, t: number, lk: number): void {
  const q = (u: number, v: number) => neben(a.ellbogen, a.hand, u, v), w = strecke(a.ellbogen, a.hand);
  b.form(glied([[...q(t - 0.13, 0), 84], [...q(t + 0.13, 0), 76]]), { f: hex('#46302a'), rund: 30, lk, ao: 0.5, aoR: 12, win: w + 1.5 });
  for (const u of [t - 0.13, t + 0.13]) b.strich([[...q(u, 84), 7], [...q(u + 0.02, 0), 8], [...q(u, -84), 7]], hex('#c08e4c'), { lk, glanz: 0.9, ao: 0.4, aoR: 7 });
  for (const v of [-62, -22, 22, 62]) {
    const [x, y] = q(t, v), s = Math.sign(v) * (Math.abs(v) > 40 ? 1 : 0.35), r = [Math.cos(w + Math.PI / 2) * s, Math.sin(w + Math.PI / 2) * s];
    b.haar([[x, y, 13], [x + r[0] * 26, y + r[1] * 26, 9], [x + r[0] * 52, y + r[1] * 52 - 4, 1.5]], hex('#8c7f68'), hex('#e8dcc0'), { lk, glanz: 0.3 });
  }
}

export function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, q = (t: number, v: number) => neben(s, e, t, v);
  stueck(b, [[...s, 134], [...zwischen(s, e, 0.42), 124], [...e, 86], [...zwischen(e, h, 0.12), 90]], seed, lk, 58);
  b.wulst(glied([[...zwischen(s, e, 0.1), 60], [...zwischen(s, e, 0.52), 52]]), 0.75, 34, 0.12);
  falte(b, [[...q(0.86, 80), 5], [...q(0.93, 0), 9], [...q(0.86, -80), 5]], 0.8);
  matt(b);
  stueck(b, [[...e, 88], [...zwischen(e, h, 0.38), 106], [...zwischen(e, h, 0.76), 80], [...h, 64]], seed + 2, lk, 48);
  b.wulst(glied([[...zwischen(e, h, 0.12), 30], [...zwischen(e, h, 0.5), 26]]), 0.7, 22, 0.1);
  matt(b);
  reif(b, a, 0.66, lk);
}

/** Pranke; w = Richtung des Unterarms im Bogenmaß, `greift` 1 = Faust, 0 = offen, darunter gespreizt. */
export function pranke(b: Fellblatt, h: P2, w: number, lk: number, greift: number): void {
  const A = kreuz(h, (w * 180) / Math.PI), f = haut(h, w, 8), auf = 1 - greift, weit = 34 * Math.min(auf, 1.35);
  b.form(kurve(F([[-44, -58], [14, -82], [66, -62], [88, -4], [70, 58], [12, 78], [-44, 58]], A)), { f, rund: 38, lk, ao: 0.75, aoR: 34, win: w + 1.5 });
  rauh(b, h, w, 9);
  matt(b);
  for (let i = 0; i < 4; i++) {
    const v = -54 + i * 35, l = weit * [0.75, 1.1, 1, 0.6][i], quer = auf ** 1.5 * (i - 1.4) * 11;
    b.form(glied(G([[14, v, 19], [60, v + 1, 22], [88 + l, v + 5 + quer, 19], [76 + l * 1.8, v + 12 + quer * 1.5, 13]], A)), { f, rund: 14, lk, ao: 0.55, aoR: 9, win: w });
    b.wulst(glied(G([[56, v - 4, 9], [66, v - 2, 9]], A)), 0.9, 9, 0.16);
    b.haar([[...A(92 + l * 1.5, v + 7 + quer * 1.5), 10], [...A(78 + 42 * Math.min(1, auf) + l * 1.2, v + 24 + quer * 1.8), 2]], NAGEL, NAGEL, { lk });
  }
  b.form(glied(G([[-6, -62, 25], [38, -46, 24], [64 + weit * 0.6, -20, 15]], A)), { f, rund: 18, lk, ao: 0.5, aoR: 9, win: w + 0.5 });
}

/** Schulterstück: ein bemooster Felsbrocken mit Tropfsteinen, an die Schulter gewachsen. */
export function schulterstein(b: Fellblatt, [x, y]: P2, dreh: number): void {
  const A = kreuz([x, y], dreh);
  for (const [u, v, n, l, d] of [[-128, -58, -58, 96, 38], [-48, -104, -20, 104, 40]]) zapfen(b, { fuss: A(u, v), w: n + dreh, l, b: d, seed: u + 300, tief: hex('#4b5a5a'), hell: hex('#d3dac8'), ringe: 3 });
  setzeStein(b, { rx: 172, ry: 108, seed: 63, moos: 0.74 }, { ort: A(-24, -40), w: dreh, ao: 0.7 });
}
