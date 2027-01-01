// Glieder der Menschen unter den Gegnern: Hosenbeine mit Wickeln, weiche Schuhe, Ärmel mit Stulpe und Hände, die greifen oder langen.
import { glied, kurve, mix3, zufall, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Arm, Bein } from '../foes/skeleton';
import { stoff } from '../foes/tones';
import { tuch } from '../foes-worlds/tones';

/** Zwei Töne eines Stoffs: hell, dunkel. */
export type Paar = [RGB, RGB];
export interface Beinkleid { hose: Paar; wickel?: Paar; riemen: RGB; schuh: Paar; dick: number; /** Höhe des Knöchels über dem Boden. */ knoechel: number }

/** Bundschuh mit hochgezogener Spitze und Riemen; er rollt über den Ballen. */
function schuh(b: Fellblatt, l: Bein, o: Beinkleid, lk: number, seed: number): void {
  const g = o.knoechel / 42, K = kreuz(l.knoechel, l.dreh), A: Abb = (x, y) => K(x * g, y * g), f = stoff(o.schuh[0], o.schuh[1], 24, seed, l.knoechel);
  b.form(kurve(F([[-34, -36], [22, -40], [46, -8], [86, 8], [118, 8, 1], [112, 36], [90, 42], [-38, 42], [-52, 22], [-46, -10]], A)), { f, rund: 20 * g, lk, ao: 0.4, win: 0.4 });
  b.form(kurve(F([[-50, 30], [30, 34], [108, 30], [112, 42, 1], [-46, 42, 1]], A)), { f: o.schuh[1], rund: 6, lk: lk * 0.9, ao: 0.3, aoR: 6 });
  for (const [x, y, u, v] of [[-34, -12, 30, -26], [-38, 8, 44, 2]]) b.strich(G([[x, y, 6], [u, v, 7]], A), o.riemen, { lk, ao: 0.35, aoR: 5, nur: true });
}

export function beinkleid(b: Fellblatt, l: Bein, o: Beinkleid, lk: number, seed: number): void {
  const { huefte: h, knie: k, knoechel: a } = l, d = o.dick, oben = strecke(h, k), unten = strecke(k, a), q = (t: number, v: number) => neben(k, a, t, v * d);
  schuh(b, l, o, lk, seed);
  b.form(glied([[...h, 76 * d], [...zwischen(h, k, 0.45), 70 * d], [...k, 54 * d], [...q(0.3, 5), 52 * d], [...q(0.65, 2), 42 * d], [...a, 32 * d]]), { f: tuch(...o.hose, seed + 2, k), rund: 34 * d, lk, ao: 0.45, win: (_x, y) => (y < k[1] ? oben : unten) });
  b.wulst(glied([[...neben(h, k, 0.5, -34 * d), 18 * d], [...k, 18 * d]]), 0.5, 18, 0.1);
  for (let i = 0; i < 3; i++) b.wulst(glied([[...neben(h, k, 0.5 + i * 0.16, 38 * d), 7], [...neben(h, k, 0.58 + i * 0.16, -32 * d), 6]]), -0.6, 9, -0.14);
  if (!o.wickel) return;
  b.form(glied([[...q(0.14, 4), 56 * d], [...q(0.45, 4), 51 * d], [...q(0.94, 0), 36 * d]]), { f: tuch(...o.wickel, seed + 5, k), rund: 26 * d, lk, ao: 0.45, win: unten + 1.3 });
  for (let i = 0; i < 4; i++) {
    const t = 0.2 + i * 0.2, w = (54 - i * 5), s = i % 2 ? 0.08 : -0.08;
    b.strich([[...q(t - s, w), 6], [...q(t, 0), 7], [...q(t + s, -w), 6]], o.wickel[1], { lk, ao: 0.3, aoR: 5, nur: true });
  }
}

export interface Aermel { ober: Paar; unter: Paar; stulpe?: Paar; riemen: RGB; dick: number }
export function aermel(b: Fellblatt, a: Arm, o: Aermel, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, d = o.dick, w1 = strecke(s, e), w2 = strecke(e, h), q = (t: number, v: number) => neben(e, h, t, v * d);
  b.form(glied([[...e, 42 * d], [...q(0.3, 0), 42 * d], [...q(0.7, 0), 32 * d], [...q(0.98, 0), 25 * d]]), { f: tuch(...o.unter, seed, e), rund: 24 * d, lk, ao: 0.4, win: w2 });
  if (o.stulpe) {
    b.form(glied([[...q(0.3, 0), 46 * d], [...q(0.6, 0), 41 * d], [...q(0.9, 0), 32 * d]]), { f: stoff(...o.stulpe, 20, seed + 9, e), rund: 20 * d, lk, ao: 0.4, win: w2 + 1.5 });
    for (const t of [0.34, 0.6, 0.86]) b.strich([[...q(t, 45 - t * 14), 6], [...q(t + 0.03, 0), 7], [...q(t, t * 14 - 45), 6]], o.riemen, { lk, ao: 0.3, aoR: 5 });
  }
  b.form(glied([[...s, 64 * d], [...zwischen(s, e, 0.45), 57 * d], [...e, 45 * d], [...q(0.12, 0), 42 * d]]), { f: tuch(...o.ober, seed + 3, e), rund: 30 * d, lk, ao: 0.5, win: w1 });
  for (let i = 0; i < 2; i++) b.wulst(glied([[...neben(s, e, 0.45 + i * 0.24, 34 * d), 6], [...neben(s, e, 0.54 + i * 0.24, -32 * d), 6]]), -0.7, 9, -0.16);
}

export interface Handart { haut: Paar; gross: number; /** Länge der Finger, 1 = gewöhnlich. */ lang?: number; kralle?: RGB }
/** Hand in Richtung w (Bogenmaß): um einen Griff geschlossen oder mit gespreizten, gekrümmten Fingern. */
export function hand(b: Fellblatt, h: P2, w: number, o: Handart, lk: number, greift: boolean): void {
  const K = kreuz(h, (w * 180) / Math.PI), g = o.gross, L = o.lang ?? 1, A: Abb = (x, y) => K(x * g, y * g), f = stoff(...o.haut, 30, 8, h), r = zufall(5);
  const finger = (p: Gl[]) => b.feinform(glied(G(p.map(([x, y, d]) => [x, y, d * g]), A), 5), { f, rund: 7 * g, lk, ao: 0.45, aoR: 5, win: w }, 0.6);
  if (!greift) finger([[2, -20, 10], [26 * L, -34, 8.5], [46 * L, -30, 3.5]]);
  b.form(kurve(F([[-30, -23], [6, -31], [32, -24], [38, 2], [30, 25], [4, 29], [-30, 21]], A)), { f, rund: 16 * g, lk, ao: 0.4, win: w + 1.4 });
  for (let i = 0; i < 4; i++) {
    const v = -19 + i * 13, streu = (r() - 0.5) * 5;
    if (greift) finger([[6, v, 9], [34, v, 10.5], [42, v + 5, 8.5], [28, v + 9, 6]]);
    else {
      finger([[14, v, 9.5], [44 * L, v * 1.5 + streu, 8], [66 * L, v * 1.7 + 8 + streu, 6.5], [84 * L, v * 1.7 + 26 + streu, 3]]);
      if (o.kralle) b.haar(G([[78 * L, v * 1.7 + 20 + streu, 4.5 * g], [92 * L, v * 1.7 + 40 + streu, 0.6]], A), o.kralle, o.kralle, { lk, fein: 0.7 });
    }
  }
  if (greift) finger([[-8, -24, 10], [20, -30, 10], [38, -14, 7]]);
}

/** Gürtel über zwei Punkte im Beckenkreuz mit Schnalle. */
export function guertel(b: Fellblatt, P: Abb, [x0, x1]: P2, y: number, dick: number, f: Paar, metall: RGB): void {
  b.form(glied(G([[x0, y - 8, dick * 0.9], [(x0 + x1) / 2, y + 8, dick], [x1, y - 8, dick * 0.9]], P)), { f: stoff(...f, 22, 41, P(0, 0)), rund: dick * 0.7, ao: 0.6, aoR: 10, win: 0.1 });
  b.form(glied(G([[x1 * 0.62, y + 1, dick * 0.9], [x1 * 0.62 + 12, y, dick * 0.9]], P)), { f: metall, rund: 8, ao: 0.4, aoR: 6, glanz: 0.8 });
  b.strich(G([[x1 * 0.62 - 2, y + 1, 4], [x1 * 0.62 + 12, y, 4]], P), mix3(f[1], [0, 0, 0], 0.4), { ao: 0 });
}
