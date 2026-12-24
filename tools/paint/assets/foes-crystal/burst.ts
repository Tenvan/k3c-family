// Splitterflug beim Einschlag: Kristallsplitter in Wurfbahnen, blasser Staub am Boden, einige glimmen nach. Maße in Einheiten ab Fußpunkt.
import { hex, klemme, mix3, zufall, type Bild, type Ebenen, type RGB } from '../../core';
import { wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';

const DUNKEL = hex('#2b3a6a');
const HELL = hex('#e4f7ff');
const STAUB_D = hex('#3b4a6c');
const STAUB = hex('#a9c3da');

/** Ort, Sekunden seit dem Einschlag, Reichweite, Zahl der Splitter, Richtung in Bogenmaß (0 = nach oben) und Streuung. */
export interface Stoss { ort: P2; s: number; gross: number; zahl: number; w?: number; streu?: number; seed: number; staub?: number; farbe?: RGB }

/** Füllt ein Dreieck (Bildpunkte) deckend; Kanten geglättet. */
function dreieck(z: Bild, q: P2[], f: RGB, deck: number): void {
  const F = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]), s = Math.sign(F), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
  if (Math.abs(F) < 0.05) return;
  for (let y = Math.max(0, Math.floor(Math.min(...ys)) - 1); y <= Math.min(z.h - 1, Math.max(...ys) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs)) - 1); x <= Math.min(z.w - 1, Math.max(...xs) + 1); x++) {
    let m = 1;
    for (let i = 0; i < 3; i++) {
      const a = q[i], c = q[(i + 1) % 3], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      m = Math.min(m, (((c[0] - a[0]) * (y + 0.5 - a[1]) - (c[1] - a[1]) * (x + 0.5 - a[0])) / L) * s + 0.6);
    }
    if (m > 0) z.punkt(x, y, f, klemme(m) * deck);
  }
}
/** Fliegender Splitter: eine schmale Raute aus einer hellen und einer dunklen Hälfte. `lb` = halbe Länge und Breite in Einheiten. */
export function scherbe(e: Ebenen, f: number, [X, Y]: P2, w: number, [l, b]: P2, ton: RGB, deck: number): void {
  const x = e.fx + X * f, y = e.fy + Y * f, c = Math.cos(w), s = Math.sin(w), L = Math.max(1.6, l * f), B = Math.max(0.8, b * f), an = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  const [spitz, heck, links, rechts] = [an(L, 0), an(-L, 0), an(-L * 0.25, -B), an(-L * 0.1, B)], hell = c > 0 ? 1.25 : 0.6;
  dreieck(e.farbe, [spitz, links, heck], [ton[0] * hell, ton[1] * hell, ton[2] * hell], deck);
  dreieck(e.farbe, [spitz, rechts, heck], [ton[0] * (1.85 - hell), ton[1] * (1.85 - hell), ton[2] * (1.85 - hell)], deck);
  if (e.normal) for (const [q, n] of [[links, -0.8], [rechts, 0.5]] as [P2, number][]) dreieck(e.normal, [spitz, q, heck], [0.5 - s * n * 0.45, 0.5 + c * n * 0.45, 0.62], deck);
}

/** Lichtstern im Augenblick des Einschlags: ungleich lange, spitz auslaufende Strahlen. `k` klingt in zwei Bildern ab. */
export function blitzstern(l: Glut, [x, y]: P2, gross: number, k: number, farbe: RGB, seed: number): void {
  const r = zufall(seed);
  if (k <= 0) return;
  l.schein([x, y], gross * 0.9, farbe, 0.4 * k);
  for (let i = 0; i < 9; i++) {
    const w = -Math.PI * ((i + 0.2 + 0.6 * r()) / 9), L = gross * (0.45 + 0.75 * r()) * (1.3 - 0.3 * k), b = gross * 0.03 * k;
    l.zug([[x, y, b * 1.5], [x + Math.cos(w) * L * 0.4, y + Math.sin(w) * L * 0.4, b * 0.8], [x + Math.cos(w) * L, y + Math.sin(w) * L, 1]], (t, rand) => [mix3([1, 1, 1], farbe, klemme(t * 1.4)), k * 0.8 * (1 - 0.5 * rand)]);
  }
}

export function splitterflug(e: Ebenen, l: Glut, o: Stoss): void {
  const { s, gross: G, ort: [x0, y0] } = o, r = zufall(o.seed);
  if (s < 0 || s > 0.7) return;
  // Zufallswerte je Teilchen immer vollständig ziehen, bevor eines ausfällt: Sonst springen die übrigen
  for (let i = 0; i < (o.staub ?? 0); i++) {
    const seite = ((i + r()) / (o.staub ?? 1) - 0.5) * 2, z = r(), t = klemme(s / (0.3 + 0.22 * z)), rad = G * (0.11 + 0.1 * z + 0.13 * t ** 0.6);
    if (t < 1) wolke(e, l.f, { ort: [x0 + seite * G * (0.12 + 0.62 * t ** 0.5), -rad * 0.55 - G * 0.14 * z * t], r: rad, tief: STAUB_D, hell: STAUB, deck: 0.62 * (1 - t) ** 1.1, seed: i * 3 + o.seed, dreh: i * 1.7 + t });
  }
  for (let i = 0; i < o.zahl; i++) {
    const w = (o.w ?? 0) + (r() - 0.5) * (o.streu ?? 2.4), v = G * (2.2 + 3.4 * r()), lang = G * (0.05 + 0.1 * r() ** 1.6), dreh = r() * 6.28, dv = (r() - 0.5) * 34, k = r(), leben = 0.22 + 0.34 * r(), t = s / leben;
    const x = x0 + Math.sin(w) * v * s, y = y0 - Math.cos(w) * v * s + G * 7 * s * s;
    if (t >= 1 || y > -3) continue;
    scherbe(e, l.f, [x, y], dreh + dv * s, [lang, lang * 0.3], mix3(o.farbe ?? DUNKEL, HELL, 0.2 + 0.6 * k), klemme((1 - t) * 4));
    if (i % 3 === 0) l.funke([x, y], dreh + dv * s, G * 0.012, klemme(t * 1.3), (1 - t) ** 0.8, i);
  }
}

/** Fächer aus wenigen großen Splittern, der aus der Klingenspitze nach vorn oben aufgeht; die Stücke fallen zu Boden und bleiben kurz liegen. */
export function faecher(e: Ebenen, l: Glut, o: { ort: P2; s: number; zahl: number; seed: number }): void {
  const { s, zahl, ort: [x0, y0] } = o, r = zufall(o.seed), FALL = 19000;
  if (s < 0 || s > 0.42) return;
  for (let i = 0; i < zahl; i++) {
    const w = -0.12 + (1.25 * (i + 0.3 + 0.4 * r())) / zahl, v = 2300 + 800 * r(), lang = 44 + 28 * r(), dv = (r() - 0.5) * 22, k = r(), hoch = v * Math.cos(w);
    const tl = (hoch + Math.sqrt(hoch * hoch - 2 * FALL * (y0 + 8))) / FALL, t = Math.min(s, tl), x = x0 + Math.sin(w) * v * t, y = y0 - hoch * t + (FALL * t * t) / 2, weg = klemme((s - tl) / 0.12);
    scherbe(e, l.f, [x, y], s < tl ? w - Math.PI / 2 + dv * t : 0.1, [lang, lang * 0.5], mix3(hex('#7fa9dc'), HELL, 0.35 + 0.65 * k), 1 - weg);
    if (s < 0.12) l.schein([x, y], lang * 1.6, [0.55, 0.8, 1], 0.3 * (1 - s / 0.12));
  }
}
