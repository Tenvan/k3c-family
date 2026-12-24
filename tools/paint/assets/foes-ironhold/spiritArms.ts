// Arme des Feuergeists: Oberarmreif, Panzerhandschuh mit Ellbogendorn und Krallenhand; dazwischen brennt der Arm offen.
import { glied, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { G, kreuz, neben, strecke, zwischen, type Abb, type P2 } from '../foes/rig';
import { dorn, eisen, kante, platte, riss, SCHWARZ } from './iron';
import { stuerzt } from './spiritArmor';
import type { Gerippe } from './spiritPose';

/** Hand: Handteller und drei Krallenfinger, die sich mit `zu` krümmen. Finger zeigen nach -y. */
function hand(b: Fellblatt, H: Abb, zu: number, s: number, hell: number): void {
  const f = eisen(SCHWARZ, H(0, 0), hell);
  for (const [x, w, l] of [[-50, -28, 108], [2, -2, 122], [50, 26, 104]]) {
    const A = kreuz([x, -34], w), q = zu * 1.5, p: Gl[] = [[0, 10, 27], [s * 6 * zu, -l * 0.45, 25], [s * 50 * q, -l * (0.95 - 0.55 * zu), 18], [s * 74 * q, -l * (1.35 - 1.15 * zu), 2]], K: Abb = (u, v) => H(...A(u, v));
    b.feinform(glied(G(p, K), 5) as P2[], { f, rund: 16, ao: 0.7, aoR: 12, glanz: 0.9 }, 0.5);
    kante(b, K, p.map(([u, v, r], i): Gl => [u - r * 0.4, v, [3, 7, 6, 1][i]]), SCHWARZ, 0.6);
  }
  platte(b, H, [[-66, 40], [-72, -20], [-30, -54], [34, -54], [70, -20], [62, 42], [0, 64]], { f, rund: 28, aoR: 10 });
}

const gleich: Abb = (x, y) => [x, y];
export function arm(b: Fellblatt, g: Gerippe, fern: boolean): void {
  const a = fern ? g.armV : g.armN, s = fern ? 1 : -1, hell = fern ? 0.92 : 1.12, d = fern ? 0.92 : 1.04, { schulter: S, ellbogen: E, hand: Q } = a, w = strecke(E, Q), m = zwischen(E, Q, 0.4), o = zwischen(S, E, 0.62);
  const U = stuerzt(g, gleich, m, { vx: s * 480, vy: -520, dreh: s * 260, wart: 0.07 }), O = stuerzt(g, gleich, o, { vx: s * 420, vy: -300, dreh: -s * 240, wart: 0.04 }), H = stuerzt(g, fern ? g.handV : g.handN, [0, 0], { vx: s * 620, vy: -560, dreh: s * 420, wart: 0.09 });
  const ober = (t: number, v: number, r: number): Gl => [...neben(S, E, t, v * d), r * d], unter = (t: number, v: number, r: number): Gl => [...neben(E, Q, t, v * d), r * d];
  b.feinform(glied(G([ober(0.42, 0, 58), ober(0.66, 0, 64), ober(0.86, 0, 52)], O)) as P2[], { f: eisen(SCHWARZ, O(...o), hell * 0.9), rund: 34, ao: 0.6, glanz: 0.7 }, 0.45);
  kante(b, O, [ober(0.88, -44, 5), ober(0.92, 0, 9), ober(0.88, 44, 5)], SCHWARZ, 0.8);
  hand(b, H, fern ? g.o.vf : g.o.nf, s, hell);
  // Panzerhandschuh: am Ellbogen breit ausgestellt, dort ein Dorn nach hinten
  const p = U(...neben(E, Q, 0.02, s * -40)), e = U(...neben(E, Q, -0.56, s * -120));
  dorn(b, p, [e[0] - p[0], e[1] - p[1]], 36 * d, SCHWARZ, hell * 1.1);
  b.feinform(glied(G([unter(-0.04, 0, 82), unter(0.3, 0, 68), unter(0.88, 0, 48)], U)) as P2[], { f: eisen(SCHWARZ, U(...E), hell, w), rund: 42, ao: 0.7, glanz: 0.9, win: w }, 0.45);
  kante(b, U, [unter(0.06, -70, 6), unter(0.1, 0, 11), unter(0.06, 70, 6)], SCHWARZ, 0.95);
  kante(b, U, [unter(0.86, -42, 5), unter(0.89, 0, 9), unter(0.86, 42, 5)], SCHWARZ, 0.8);
  riss(b, U, [unter(0.16, -40, 11), unter(0.32, -6, 8), unter(0.44, -16, 6), unter(0.66, 14, 2)], SCHWARZ, 0.56);
}
