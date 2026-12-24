// Beine des Eisenkäfers: gepanzerter Schenkel, Knie über dem Panzerrand, dornige Schiene mit heller Kante und ein Hakenfuß.
import { glied, mix, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { neben, strecke, zwischen, type P2 } from '../foes/rig';
import type { Bein, Gerippe, Glied } from './beetlePose';
import { glut } from './ember';
import { dorn, eisen, kante, niete, STAHL } from './iron';

const gleich = (x: number, y: number): P2 => [x, y];
function bein(b: Fellblatt, g: Glied, nah: boolean, paar: number): void {
  const { huefte: h, knie: k, fuss: f } = g, lk = nah ? 1 : 0.5, hell = nah ? 1.18 : 0.62, d = nah ? 1 : 0.88, vor = paar === 3 ? -1 : 1, w1 = strecke(h, k), w2 = strecke(k, f), q = (t: number, v: number, r: number): Gl => [...neben(h, k, t, v), r * d], s = (t: number, v: number, r: number): Gl => [...neben(k, f, t, v), r * d];
  // Schiene mit drei Dornen nach außen, darunter der gegliederte Fuß
  const knoechel = zwischen(k, f, 0.82), zehe: P2 = [f[0] + vor * 46, f[1] - 5];
  for (const t of [0.3, 0.5, 0.68]) dorn(b, neben(k, f, t, -vor * 14), [Math.cos(w2 - vor * 0.8) * 76 * d, Math.sin(w2 - vor * 0.8) * 76 * d], 17, STAHL, hell, lk);
  b.form(glied([[...knoechel, 20 * d], [f[0] - vor * 4, f[1] - 22, 19 * d], [...zehe, 7 * d]]), { f: eisen(STAHL, f, hell * 0.85), rund: 12, lk, ao: 0.4, aoR: 10, glanz: 0.6 });
  b.feinform(glied([s(0, 0, 33), s(0.18, vor * 6, 39), s(0.5, vor * 3, 30), s(0.84, 0, 20)]) as P2[], { f: eisen(STAHL, k, hell, w2), rund: 21, lk, ao: 0.6, aoR: 16, glanz: 0.8, win: w2 }, 0.45);
  if (nah) for (const t of [0.24, 0.7]) b.haar([s(t, -26, 5), s(t + 0.02, 0, 6), s(t, 26, 5)], STAHL.tief, STAHL.tief, { deck: 0.75, nk: 0.4, lk: 0.7, fein: 0.7 });
  if (nah) kante(b, gleich, [s(0.08, -vor * 16, 4), s(0.4, -vor * 16, 7), s(0.8, -vor * 10, 3)], STAHL);
  // Schenkel: breite Schiene mit Grat, glühendes Gelenk zur Hüfte
  b.form(glied([q(-0.04, 0, 38), q(0.12, 0, 34)]), { f: nah ? glut(0.52) : glut(0.3), rund: 10, lk: 0.5, ao: 0.4, aoR: 10 });
  b.feinform(glied([q(0.08, 0, 40), q(0.35, -vor * 7, 58), q(0.72, -vor * 4, 48), q(1, 0, 35)]) as P2[], { f: eisen(STAHL, h, hell, w1), rund: 32, lk, ao: 0.75, aoR: 24, glanz: 0.8, win: w1 }, 0.45);
  if (nah) kante(b, gleich, [q(0.12, -vor * 30, 4), q(0.45, -vor * 38, 8), q(0.9, -vor * 24, 4)], STAHL);
  // Kniekappe: läuft nach oben in eine kurze Spitze aus
  const kr = 46 * d, mitte: P2 = [k[0] + Math.cos(mix(w1, w2, 0.25)) * 4, k[1] - 4], auf = zwischen([Math.cos(w1), Math.sin(w1)], [-Math.cos(w2), -Math.sin(w2)], 0.5);
  dorn(b, mitte, [auf[0] * 100 * d, auf[1] * 100 * d], 26 * d, STAHL, hell, lk);
  b.feinform(Array.from({ length: 12 }, (_v, i): P2 => [mitte[0] + Math.cos((i * Math.PI) / 6) * kr, mitte[1] + Math.sin((i * Math.PI) / 6) * kr * 0.92]), { f: eisen(STAHL, k, hell * 1.12), rund: 26, lk, ao: 0.7, aoR: 16, glanz: 0.9 }, 0.45);
  if (nah) niete(b, mitte, 16, STAHL);
}

/** Drei Beine einer Seite, die mittleren zuletzt: Sie stehen dem Betrachter am nächsten. */
export function beine(b: Fellblatt, g: Gerippe, seite: 'n' | 'f'): void {
  for (const p of [3, 1, 2]) bein(b, g.bein[`${seite}${p}` as Bein], seite === 'n', p);
}
