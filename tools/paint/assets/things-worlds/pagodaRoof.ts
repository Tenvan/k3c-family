// Geschwungene Dächer der Pagode: Dachform mit hochgezogenen Ecken, gedeckt mit den Stoffen der Ausbaustufe, dazu Sparrenköpfe, Grate und Eckhörner.
import { glied, mix3, type Gl } from '../../core';
import { stimme, type Stoff, type Ton } from '../shared/build/materials';
import { decke, type Dachform } from '../shared/build/roofs';
import type { Bau } from '../shared/build/sheet';

/** Dach mit Mitte x, Traufhöhe y, Höhe h, halber Breite oben und unten; `ecke` hebt die Traufecken. */
export interface Schwungdach { x: number; y: number; h: number; oben: number; unten: number; ecke: number }

export function schwungform(d: Schwungdach): Dachform {
  const halb = (v: number) => d.oben + (d.unten - d.oben) * (0.32 * v + 0.68 * v * v);
  return {
    ort: (u, v) => [d.x + u * halb(v), d.y - d.h * (1 - v) + 3.4 * v * (1 - u * u) - d.ecke * Math.abs(u) ** 4.5 * v * v],
    neig: [0, -0.34], hoch: d.h, breit: d.unten * 2,
  };
}

/** Schatten und Sparrenköpfe unter der Traufe. */
function sparren(b: Bau, f: Dachform, wand: number, holz: Ton): void {
  const rand: [number, number][] = [];
  for (let i = 0; i <= 12; i++) rand.push(f.ort(-0.96 + (1.92 * i) / 12, 0.97));
  const [, y] = f.ort(0, 1);
  b.form([...rand, [wand + 4, y + 9], [-wand - 4, y + 9]], { f: stimme(holz, -0.95), rund: 3, lk: 0.5, ao: 0.3, aoR: 3 });
  for (let i = 0; i <= 14; i++) {
    const u = -0.9 + (1.8 * i) / 14, [x0, y0] = f.ort(u, 0.99), innen = Math.sign(u) * Math.min(Math.abs(x0), wand + 2 + Math.abs(u) * 4);
    b.strich([[innen, y + 7.5, 1.1], [x0 * 0.985, y0 + 2.6, 1.4]], stimme(holz, -0.25 - 0.4 * (i % 2)), { ao: 0.4, aoR: 1.4, lk: 0.8 });
  }
}

/** Grat entlang einer Kante mit hochgebogenem Ende und Zierkugel. */
function grat(b: Bau, f: Dachform, q: number, t: Ton, glanz: number, dick: number): void {
  const p: Gl[] = [0, 0.3, 0.6, 0.85, 1].map((v) => [...f.ort(q * 0.985, v), dick * (0.8 + 0.3 * v)]), [x, y] = f.ort(q, 1);
  p.push([x + q * 5.5, y - 4.5, dick * 0.8], [x + q * 7.5, y - 10, dick * 0.35]);
  b.form(glied(p, 5), { f: stimme(t, 0.05), rund: dick, glanz, ao: 0.5, aoR: 2.6 });
  b.strich(p.slice(1).map(([a, c, w]): Gl => [a - q * 0.3, c - w * 0.45, w * 0.3]), stimme(t, 0.9), { glanz, a: 0.7 });
}

/** Hohlziegel: feine Wülste vom First zur Traufe. */
function ziegelreihen(b: Bau, f: Dachform, s: Stoff): void {
  const n = Math.round(f.breit / 11);
  for (let i = 1; i < n; i++) {
    const u = -1 + (2 * i) / n, p = [0.02, 0.35, 0.7, 1].map((v): Gl => [...f.ort(u, v), 0.75 + 0.55 * v]);
    b.strich(p, stimme(s.dach, 0.15 + 0.35 * Math.sin(i * 2.7)), { rund: 1.2, ao: 0.4, aoR: 1.6, glanz: 0.25 });
    const [x, y] = f.ort(u, 1);
    b.strich([[x, y - 0.4, 1.7], [x + 0.2, y + 0.3, 1.7]], stimme(s.dach, 0.55), { ao: 0.4, aoR: 1.2, glanz: 0.3 });
  }
}

/** Ein ganzes Dach samt Unterseite; `wand` = halbe Breite des Geschosses darunter. */
export function pagodendach(b: Bau, d: Schwungdach, s: Stoff, o: { wand: number; holz: Ton; seed: number }): void {
  const f = schwungform(d), edel = s.nr > 2, t = edel ? s.zier : { g: mix3(s.dach.g, s.dach.d, 0.3), d: s.dach.d, h: s.dach.h };
  sparren(b, f, o.wand, o.holz);
  b.dunkle([[-o.wand, d.y + 6], [o.wand, d.y + 6], [o.wand, d.y + 16], [-o.wand, d.y + 16]], 0.45, 5);
  decke(b, f, s, o.seed);
  if (s.deckung === 'schiefer') ziegelreihen(b, f, s);
  for (const q of [-1, 1]) grat(b, f, q, t, edel ? s.zierGlanz : 0.1, 2.3);
  b.form(glied([[d.x - d.oben - 2.5, d.y - d.h - 0.5, 2.6], [d.x + d.oben + 2.5, d.y - d.h - 0.5, 2.6]]), { f: stimme(t, 0.1), rund: 2, glanz: edel ? s.zierGlanz : 0.1, ao: 0.5, aoR: 3, win: 0 });
}
