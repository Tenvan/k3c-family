// Schmiedehammer des Titans: Klotz aus Stahl mit Bronzebändern und Glutrune an einem langen Holzstiel mit Kugelknauf.
import { fbm, glied, hex, klemme, kurve, mix3, type Gl, type Pt, type RGB } from '../../core';
import { F, G, type P2 } from '../foes/rig';
import { teil, type Glutblatt, type Heissform, type Teil } from './bossSheet';
import { bronze, niete, platte, SCHWARZ, stahl } from './bossSteel';
import type { Titanhaltung } from './titanBody';

/** Länge von der Mitte des Kopfs bis zum Knauf; die Hand gleitet daran auf und ab. */
export const STIEL = 1000;
/** Halbe Höhe des Kopfs entlang des Stiels und Weite bis zur Schlagbahn. */
export const KOPF = { h: 204, w: 405 };
const GROSS = 1.2;
const HOLZ = hex('#7a5d47');
const HOLZ_D = hex('#33261f');

/** Stiel mit Lederwicklung an der Stelle, wo er gehalten wird, zwei Zwingen unter dem Kopf und einem glatten Knauf. */
function stiel(b: Glutblatt, T: Teil, kopf: number, win: number): void {
  const ende = kopf + STIEL, holz = (X: number, Y: number): RGB => {
    const [x, y] = T.her(X, Y);
    return mix3(HOLZ, HOLZ_D, klemme(fbm(x / 9 + 30, y / 90 + 30, 3, 9) * 1.8 - 0.4));
  };
  b.form(glied(G([[0, ende - 20, 37], [0, 0, 39], [0, kopf + 60, 44]], T.hin), 6), { f: holz, rund: 30, ao: 0.75, aoR: 24, daempf: 0.6, glanz: 0.35, win });
  for (const y of [kopf + 262, kopf + 330]) b.form(glied(G([[-50, y, 21], [50, y + 4, 21]], T.hin), 2), { f: stahl(T, 7, 0.4), rund: 16, ao: 0.6, aoR: 10, glanz: 0.9, win: 0.2 });
  b.form(glied(G([[0, ende - 8, 60], [0, ende + 8, 60]], T.hin), 2), { f: bronze(T, 13), rund: 46, ao: 0.6, aoR: 12, glanz: 0.9, win });
}

/** Kopf in seinen eigenen Achsen: Die Schlagbahn zeigt nach +x, die Oberseite nach -y. */
function klotz(b: Glutblatt, T: Teil, glut: number): void {
  const eck = (p: Pt[], o: Heissform) => b.form(kurve(F(p, T.hin), true, 2), o);
  eck([[-290, -168, 1], [-236, -236, 1], [330, -236, 1], [262, -168, 1]], { f: stahl(T, 8, 0.9), rund: 14, ao: 0.7, aoR: 24, glanz: 0.6, win: 0 });
  eck([[-296, -170, 1], [262, -170, 1], [262, 170, 1], [-296, 170, 1]], { f: stahl(T, 9, 0.25), rund: 40, ao: 0.85, aoR: 30, daempf: 0.6, glanz: 0.55, win: 0.1 });
  eck([[262, -170, 1], [338, -236, 1], [338, 104, 1], [262, 170, 1]], { f: stahl(T, 10, 0.5), rund: 14, ao: 0.4, glanz: 0.7, win: 1.5, heiss: (X, Y) => {
    const [x, y] = T.her(X, Y);
    return glut * klemme(1.5 * fbm(x / 40 + 20, y / 50 + 20, 3, 14) - 0.42);
  } }).neige(0.75, -0.1, 0.6);
  for (const x of [-232, 194]) {
    platte(b, T, [[x - 46, -184, 1], [x + 46, -184, 1], [x + 46, 184, 1], [x - 46, 184, 1]], { seed: 11, rund: 18, hell: -0.5, win: 1.5, kante: 0 });
    eck([[x - 36, -178, 1], [x + 36, -178, 1], [x + 36, 178, 1], [x - 36, 178, 1]], { f: bronze(T, 12), rund: 18, ao: 0, glanz: 0.8, win: 1.5 });
    for (const y of [-104, 104]) niete(b, T, [x, y], 32);
  }
  // Schmiedemarke: glühende Rune auf der Breitseite
  const rune: Gl[][] = [[[-20, -108, 12], [-16, 0, 16], [-20, 112, 9]], [[-96, -22, 9], [-48, -66, 15], [-20, -104, 13]], [[-20, -104, 13], [12, -62, 15], [60, -18, 9]], [[-70, 66, 8], [-16, 24, 13], [38, 64, 8]]];
  for (const z of rune) b.form(glied(G(z, T.hin), 4), { f: SCHWARZ, rund: 6, ao: 0, lk: 0.5, heiss: () => klemme(0.25 + glut * 0.6) });
}

export function hammer(b: Glutblatt, hand: P2, h: Titanhaltung): void {
  const T = teil(hand, 180 - h.kwi);
  stiel(b, T, -h.stiel, ((90 - h.kwi) * Math.PI) / 180);
  klotz(b, teil(T.hin(0, -h.stiel), T.w, GROSS), h.glut);
}
