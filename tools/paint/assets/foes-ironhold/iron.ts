// Eisen des Stollens: geschmiedete Platten mit klaren Kanten, Kratzern und Rissen, Nieten, Dornen. Gemeinsam für Eisenkäfer und Feuergeist.
import { fbm, heller, hex, klemme, kurve, mix3, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { G, type Abb, type P2 } from '../foes/rig';
import { glut } from './ember';

export interface Eisenton { hell: RGB; mittel: RGB; tief: RGB; rost: RGB }
/** Blauschwarzer Stahl des Käfers. */
export const STAHL: Eisenton = { hell: hex('#bccad8'), mittel: hex('#6d7c8d'), tief: hex('#36414d'), rost: hex('#5a4a44') };
/** Verkohlte Rüstung des Feuergeists. */
export const SCHWARZ: Eisenton = { hell: hex('#9a9cb0'), mittel: hex('#4a4a58'), tief: hex('#1d1c25'), rost: hex('#3c3036') };

/** Gebürstetes Eisen, dessen Muster am Punkt `o` hängt und sich mit `w` (Bogenmaß) dreht; `k` hellt auf. Ruhige Fläche, wenig Rost. */
export function eisen(t: Eisenton, [ox, oy]: P2, k = 1, w = 0): (x: number, y: number) => RGB {
  const c = Math.cos(w), q = Math.sin(w);
  return (x, y) => {
    const u = (x - ox) * c + (y - oy) * q, v = -(x - ox) * q + (y - oy) * c, n = fbm(u / 150 + 30, v / 110 + 30, 3, 9), m = fbm(u / 120 + 70, v / 150 + 70, 3, 14), zug = fbm(u / 14 + 90, v / 130 + 90, 2, 23) - 0.5;
    const grund = n > 0.5 ? mix3(t.mittel, t.hell, klemme((n - 0.5) * 1.3)) : mix3(t.mittel, t.tief, klemme((0.5 - n) * 1.7));
    return heller(mix3(grund, t.rost, klemme((m - 0.6) * 4) * 0.55), k * (1 + 0.34 * zug));
  };
}

/** Platte aus einem Kurvenzug im Kreuz K; ihre Striche bleiben scharf. */
export function platte(b: Fellblatt, K: Abb, p: Pt[], o: Form, scharf = 0.45): void {
  b.feinform(kurve(p.map(([x, y, e]) => [...K(x, y), e] as Pt)) as P2[], { ao: 0.7, aoR: 18, glanz: 0.7, ...o }, scharf);
}

/** Helle Schlagkante entlang eines Zugs: sie trennt die Platten auch in Spielgröße. */
export function kante(b: Fellblatt, K: Abb, p: Gl[], t: Eisenton, deck = 0.85, lk = 1): void {
  b.bogenhaar(G(p, K), t.hell, t.hell, { deck, nk: 0.35, glanz: 1.1, lk, fein: 0.75 });
}

/** Riss durch eine Platte: dunkel gesäumt, darin Glut. `p` läuft vom Rand nach innen. */
export function riss(b: Fellblatt, K: Abb, p: Gl[], t: Eisenton, heiss: number): void {
  b.haar(G(p.map(([x, y, w]) => [x, y, w * 1.6 + 5] as Gl), K), t.tief, t.tief, { deck: 0.85, nk: 0.5, lk: 0.6, fein: 0.8 });
  b.haar(G(p, K), glut(heiss), glut(heiss * 0.45), { nk: 0.3, lk: 0.5, fein: 0.9 });
}

/** Tiefer Kratzer: dunkle Furche mit hellem Grat an der Unterseite. */
export function kratzer(b: Fellblatt, K: Abb, [x, y]: P2, [dx, dy]: P2, w: number, t: Eisenton): void {
  const p: Gl[] = [[x, y, 1], [x + dx * 0.4, y + dy * 0.4, w], [x + dx, y + dy, 1]];
  b.haar(G(p, K), t.tief, t.tief, { deck: 0.8, nk: 0.4, fein: 0.8 });
  b.haar(G(p.map(([u, v, r]) => [u + 2, v + w * 1.7, r * 0.8] as Gl), K), t.hell, t.hell, { deck: 0.8, nk: 0.4, glanz: 1.2, fein: 0.8 });
}

/** Niete: kleiner blanker Kopf mit Schattenrand. */
export function niete(b: Fellblatt, [x, y]: P2, r: number, t: Eisenton, lk = 1): void {
  const kreis = Array.from({ length: 10 }, (_v, i): P2 => [x + Math.cos((i * Math.PI) / 5) * r, y + Math.sin((i * Math.PI) / 5) * r]);
  b.feinform(kreis, { f: mix3(t.mittel, t.hell, 0.8), rund: r * 0.8, flach: 1.5, lk, ao: 0.8, aoR: r * 0.8, glanz: 1 }, 0.7);
}

/** Dorn: Fuß `ort`, Spitze um (dx, dy) versetzt, halbe Breite `q`; eine Seite ist hell geschliffen. */
export function dorn(b: Fellblatt, [x, y]: P2, [dx, dy]: P2, q: number, t: Eisenton, hell = 1, lk = 1): void {
  const l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * q, ny = (dx / l) * q, links = nx < 0 ? 1 : -1;
  b.feinform(kurve([[x + nx, y + ny, 1], [x + dx * 0.5 + nx * 0.5, y + dy * 0.5 + ny * 0.5], [x + dx, y + dy, 1], [x + dx * 0.5 - nx * 0.55, y + dy * 0.5 - ny * 0.55], [x - nx, y - ny, 1]]) as P2[], { f: eisen(t, [x, y], hell), rund: q * 0.6, lk, ao: 0.5, aoR: 10, glanz: 0.9 }, 0.5);
  b.haar([[x + nx * 0.5 * links, y + ny * 0.5 * links, q * 0.12], [x + dx * 0.5 + nx * 0.2 * links, y + dy * 0.5 + ny * 0.2 * links, q * 0.2], [x + dx, y + dy, 1]], t.hell, t.hell, { deck: 0.7 * lk, nk: 0.3, glanz: 1, fein: 0.7 });
}
