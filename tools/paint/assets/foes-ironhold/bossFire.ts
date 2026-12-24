// Feuer der Bosse: züngelnde Flammen, die sich nach einem Umlauf nahtlos wiederholen, aufsteigende Funken und Rauch.
import { fbm, glatt, hex, klemme, mix, mix3, rausch, zufall, type Bild, type Ebenen } from '../../core';
import { tupfer, wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { glutfarbe } from './bossSheet';

/** Rauschen in x, das nach `periode` Zellen wiederkehrt; drei Oktaven. */
function ringrausch(x: number, y: number, seed: number, periode: number): number {
  return (rausch(x, y, seed, periode) * 4 + rausch(x * 2, y * 2 + 9, seed + 3, periode * 2) * 2 + rausch(x * 4, y * 4 + 5, seed + 7, periode * 4)) / 7;
}

/**
 * Eine Flamme: Fuß, halbe Breite, Höhe in Einheiten; `phase` läuft je Umlauf um 1, `takte` = ganze Zahl der Wellen je Umlauf.
 * `neig` = wie weit die Spitze zur Seite weht (Anteil der Höhe), `k` = Kraft 0..1, `mulde` = wie rund der Fuß nach unten ausläuft (Flamme in einer Schale).
 */
export interface Flamme { ort: P2; b: number; h: number; phase: number; takte: number; seed: number; neig?: number; k?: number; hell?: number; dreh?: number; mulde?: number }

const SUPER = 3;
/** Hitze der Flamme an der Stelle u (quer, ±1 am Fuß), v (0 Fuß, 1 Spitze); unter 0 brennt nichts. */
function feuer(o: Flamme, u: number, v: number): number {
  const lauf = o.phase * o.takte, breit = Math.max(1, (o.b / o.h) * 2.3), zug = ringrausch(v * 2.1 - lauf + 40, u * 0.6 * breit + 3, o.seed, o.takte) - 0.5, U = u + (zug * 1.7 * v) / breit;
  const zunge = ringrausch(v * 1.3 - lauf + 40, U * 2.1 * breit + 20, o.seed + 11, o.takte) - 0.5, leib = 1 - Math.abs(U) ** 2 * (0.85 + (1.5 * v) / breit);
  return (leib - v * 1.1) * 0.8 + zunge * mix(0.5, 2.1 + 0.5 * Math.min(1, breit - 1), klemme(v * 1.5));
}

/** Farbe (mit Deckkraft malgenommen) und Deckkraft der Flamme an einer Stelle; dx, dy in Einheiten ab dem Fuß. */
type Probe = (dx: number, dy: number) => [number, number, number, number] | null;
function probe(o: Flamme, h: number, kraft: number): Probe {
  const c = Math.cos(o.dreh ?? 0), s = Math.sin(o.dreh ?? 0), neig = o.neig ?? 0, hitze = (o.hell ?? 1) * mix(0.55, 1, klemme(kraft * 1.4));
  return (dx, dy) => {
    const v = (-dy * c + dx * s) / h;
    if (v < -0.12 || v > 1.3) return null;
    const u = (dx * c + dy * s - neig * h * Math.max(0, v) ** 1.6) / o.b, fuss = v - (o.mulde ?? 0) * Math.min(1.5, u * u), t = feuer(o, u, Math.max(0, v)) * glatt(-0.12, 0.05, fuss);
    if (t <= 0) return null;
    const a = glatt(0, 0.16, t), farbe = glutfarbe(klemme((0.32 + t * 0.86 - v * 0.16) * hitze));
    return [farbe[0] * a, farbe[1] * a, farbe[2] * a, a];
  };
}

/** Legt einen Punkt Feuer auf: Die Flamme verdeckt, was dahinter glüht; in der Farbe bleibt ein Rest, damit sie auch vor hellem Grund steht. */
function brenne(e: Ebenen, glut: Bild, i: number, p: number[], a: number): void {
  for (let k = 0; k < 3; k++) {
    glut.d[i + k] = glut.d[i + k] * (1 - a * 0.85) + p[k] * 0.92;
    e.farbe.d[i + k] = e.farbe.d[i + k] * (1 - a * 0.72) + p[k] * 0.3;
  }
  e.farbe.d[i + 3] = a * 0.72 + e.farbe.d[i + 3] * (1 - a * 0.72);
  if (e.normal) for (let k = 0; k < 4; k++) e.normal.d[i + k] = [0.5, 0.4, 0.22, 1][k] * a * 0.72 + e.normal.d[i + k] * (1 - a * 0.72);
}

export function flamme(l: Glut, o: Flamme): void {
  const kraft = o.k ?? 1, { e, f } = l, glut = e.glut;
  if (kraft < 0.06 || !glut) return;
  const h = o.h * mix(0.35, 1, kraft), lies = probe(o, h, kraft), staerke = Math.min(1, kraft * 1.6) / SUPER ** 2, fx = e.fx + o.ort[0] * f, fy = e.fy + o.ort[1] * f, R = Math.hypot(o.b * 1.9 + Math.abs(o.neig ?? 0) * h, h * 1.35) * f;
  for (let y = Math.max(0, Math.floor(fy - R)); y < Math.min(glut.h, fy + R); y++) for (let x = Math.max(0, Math.floor(fx - R)); x < Math.min(glut.w, fx + R); x++) {
    const s = [0, 0, 0, 0];
    for (let q = 0; q < SUPER * SUPER; q++) lies((x + ((q % SUPER) + 0.5) / SUPER - fx) / f, (y + (Math.floor(q / SUPER) + 0.5) / SUPER - fy) / f)?.forEach((v, c) => (s[c] += v * staerke));
    if (s[3] > 0) brenne(e, glut, (y * glut.w + x) * 4, s, s[3]);
  }
}

/** Funken, die aus einer Glut aufsteigen; nach einem Umlauf beginnen sie von vorn. */
export interface Funkenflug { ort: P2; b: number; h: number; n: number; phase: number; gross: number; seed: number; neig?: number; k?: number }
export function funkenflug(l: Glut, o: Funkenflug): void {
  const r = zufall(o.seed), k = o.k ?? 1;
  for (let i = 0; i < o.n; i++) {
    const [z1, z2, z3, z4] = [r(), r(), r(), r()], t = (((o.phase + z1) % 1) + 1) % 1, x = o.ort[0] + (z2 - 0.5) * 2 * o.b + Math.sin(t * 7 + z3 * 6) * o.b * 0.22 + (o.neig ?? 0) * o.h * t, y = o.ort[1] - o.h * (0.1 + 0.9 * t) * (0.55 + 0.45 * z4);
    const a = k * glatt(0, 0.1, t) * (1 - t) ** 0.8;
    if (a > 0.03) l.tupf([x, y], -1.57 + Math.sin(t * 7 + z3 * 6) * 0.5, o.gross * 1.7, o.gross * 0.7, glutfarbe(0.74 - 0.3 * t), a, i);
  }
}

const RUSS = hex('#17131a');
const RAUCH = hex('#5a5058');
/** Rauchfahne, ebenfalls in sich geschlossen; `glut` hellt die Unterseite auf. */
export interface Fahne { ort: P2; r: number; h: number; n: number; phase: number; seed: number; neig?: number; deck: number }
export function rauchfahne(e: Ebenen, f: number, o: Fahne): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.n; i++) {
    const [z1, z2] = [r(), r()], t = (((o.phase + (i + z1 * 0.5) / o.n) % 1) + 1) % 1;
    wolke(e, f, { ort: [o.ort[0] + (z2 - 0.5) * o.r * 1.2 + (o.neig ?? 0) * o.h * t ** 1.3, o.ort[1] - o.h * t], r: o.r * (0.6 + 1.1 * t), tief: RUSS, hell: RAUCH, deck: o.deck * glatt(0, 0.2, t) * (1 - t) ** 1.1, seed: o.seed + i, dreh: z1 * 6 + t * 1.3 });
  }
}

const STEINSTAUB = hex('#8a7f7c');
const STEIN = hex('#3a3338');
const STEIN_H = hex('#9a8f92');
/** Schwerer Aufschlag auf Stein: niedrige Staubwalze zu beiden Seiten, Splitter, eine kurze Stichflamme. `s` Sekunden seit dem Schlag. */
export function einschlag(e: Ebenen, f: number, x0: number, s: number, gross: number, seed: number): void {
  const r = zufall(seed), G = gross;
  if (s < 0 || s > 0.7) return;
  for (let i = 0; i < 14; i++) {
    const w = (i / 13 - 0.5) * 2, t = klemme(s / (0.4 + r() * 0.3)), hoch = 0.4 + r() * 0.8;
    if (t < 1) wolke(e, f, { ort: [x0 + w * G * (0.2 + 0.74 * Math.abs(w)) * t ** 0.42, -G * (0.07 + 0.34 * t ** 0.6 * (1 - Math.abs(w) * 0.6) * hoch)], r: G * (0.16 + 0.26 * t ** 0.65), tief: mix3(RUSS, STEINSTAUB, 0.45), hell: STEINSTAUB, deck: 0.7 * (1 - t) ** 1.2, seed: i * 3 + 2, dreh: i + t * 1.4 });
  }
  for (let i = 0; i < 24; i++) {
    const w = (r() - 0.5) * 1.9, v = G * (1.6 + r() * 2.2), gr = G * (0.025 + 0.06 * r() ** 2), k = r(), x = x0 + (r() - 0.5) * G * 0.4 + Math.sin(w) * v * 0.45 * s, y = -Math.cos(w) * v * s + G * 5 * s * s;
    if (y < -4) tupfer(e, f, [x, y], r() * 6 + s * 9, [gr, gr * 0.72], mix3(STEIN, STEIN_H, k), klemme(1.5 - s * 1.7), i);
  }
}

/** Fleckige Hitze im Inneren: wechselt langsam mit der Phase, ohne Naht. */
export const wallen = (x: number, y: number, phase: number, seed: number): number => {
  const a = fbm(x + 30, y + 30, 3, seed), b = fbm(x + 30, y + 30, 3, seed + 50);
  return klemme(0.5 + (a - 0.5) * 1.6 * Math.cos(phase * Math.PI * 2) + (b - 0.5) * 1.6 * Math.sin(phase * Math.PI * 2) + (a + b - 1) * 0.6);
};
