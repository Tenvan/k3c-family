// Geschliffene Kristalle der Bosse als echte Körper: Jeder Stein ist der Schnitt vieler Halbräume, darum stimmen Facetten und Normalen in jeder Drehung.
// Achsen: x nach rechts, y nach unten, z zum Betrachter.
import { zufall } from '../../core';
import type { P2 } from '../foes/rig';

export type P3 = [number, number, number];
/** Drehung als drei Zeilen. */
export type Drehung = [P3, P3, P3];
interface Schnitt { n: P3; d: number }
/** Fläche des Steins: Eckpunkte, Normale nach außen und Laufrichtung der Schlieren. */
export interface Facette { p: P3[]; n: P3; zug: P3 }
/** Kante zwischen zwei Flächen (Nummern). */
export interface Kante { a: P3; e: P3; i: number; j: number }
export interface Stein { flaechen: Facette[]; kanten: Kante[]; punkte: P3[]; seed: number }

const TAU = Math.PI * 2, GRAD = Math.PI / 180;
export const skalar = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuzprodukt = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const eins = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const ebene = (n: P3, durch: P3): Schnitt => {
  const e = eins(n);
  return { n: e, d: skalar(e, durch) };
};

/** Drehung w im Uhrzeigersinn in der Bildebene, davor kippt `nick` die Achse zum Betrachter und `gier` dreht um sie (Grad). */
export function drehung(w: number, gier = 0, nick = 0): Drehung {
  const [cw, sw, cg, sg, cn, sn] = [Math.cos(w * GRAD), Math.sin(w * GRAD), Math.cos(gier * GRAD), Math.sin(gier * GRAD), Math.cos(nick * GRAD), Math.sin(nick * GRAD)];
  // Zeilen von Rz(w) · Rx(nick) · Ry(gier)
  const m: Drehung = [[cg, 0, sg], [sn * sg, cn, -sn * cg], [-cn * sg, sn, cn * cg]];
  return [0, 1, 2].map((z) => [0, 1, 2].map((s) => (z === 0 ? cw * m[0][s] - sw * m[1][s] : z === 1 ? sw * m[0][s] + cw * m[1][s] : m[2][s]))) as Drehung;
}
export const drehe = (m: Drehung, p: P3): P3 => [skalar(m[0], p), skalar(m[1], p), skalar(m[2], p)];

/** So nah an einem Schnitt gilt ein Punkt als darauf: Viele Schnitte treffen sich in einer Ecke. */
const FAST = 1e-4;
/** Lässt von einem Vieleck nur stehen, was diesseits des Schnitts liegt. */
function kappe(p: P3[], s: Schnitt): P3[] {
  const o: P3[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], da = skalar(s.n, a) - s.d, db = skalar(s.n, b) - s.d;
    if (da <= FAST) o.push(a);
    if ((da < -FAST && db > FAST) || (da > FAST && db < -FAST)) {
      const t = da / (da - db);
      o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return o;
}

const gleich = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.6;
const ohneDoppel = (p: P3[]) => p.filter((q, i) => !gleich(q, p[(i + 1) % p.length]));

/** Körper aus Schnitten; `achse` = Wuchsrichtung, ihr folgen die Schlieren. */
function schliff(s: Schnitt[], seed: number, achse: P3 = [0, 1, 0]): Stein {
  const flaechen: Facette[] = [], kanten: Kante[] = [], punkte: P3[] = [];
  for (const q of s) {
    const u = eins(kreuzprodukt(Math.abs(q.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], q.n)), v = kreuzprodukt(q.n, u), L = 5000, ecke = (a: number, b: number): P3 => [0, 1, 2].map((c) => q.n[c] * q.d + (u[c] * a + v[c] * b) * L) as P3;
    let p = [ecke(-1, -1), ecke(1, -1), ecke(1, 1), ecke(-1, 1)];
    for (const r of s) if (r !== q && p.length) p = kappe(p, r);
    p = ohneDoppel(p);
    if (p.length < 3) continue;
    const laengs = skalar(achse, q.n), zug = eins([0, 1, 2].map((c) => achse[c] - q.n[c] * laengs) as P3);
    flaechen.push({ p, n: q.n, zug: Math.hypot(...zug) > 0.5 ? zug : u });
  }
  for (const [i, f] of flaechen.entries()) for (let k = 0; k < f.p.length; k++) {
    const a = f.p[k], e = f.p[(k + 1) % f.p.length];
    if (!punkte.some((q) => gleich(q, a))) punkte.push(a);
    const j = flaechen.findIndex((g, n) => n > i && g.p.some((q) => gleich(q, a)) && g.p.some((q) => gleich(q, e)));
    if (j >= 0) kanten.push({ a, e, i, j });
  }
  return { flaechen, kanten, punkte, seed };
}

/** Prisma längs y: von `von` bis `bis`, Halbmesser an beiden Enden [x, z], Länge der Spitzen (0 = schräg abgebrochen). */
export interface Prismenart { von: number; bis: number; r0: P2; r1: P2; spitze: P2; n?: number; seed: number; versatz?: number }
export function prisma(o: Prismenart): Stein {
  const r = zufall(o.seed * 131 + 7), n = o.n ?? 6, l = o.bis - o.von, s: Schnitt[] = [], dreh = r() * TAU;
  const winkel = Array.from({ length: n }, (_v, k) => dreh + ((k + (r() - 0.5) * 0.5) / n) * TAU);
  for (const w of winkel) {
    const c = Math.cos(w), t = Math.sin(w), a0 = Math.hypot(c * o.r0[0], t * o.r0[1]), a1 = Math.hypot(c * o.r1[0], t * o.r1[1]);
    s.push(ebene([c * l, a0 - a1, t * l], [c * a0, o.von, t * a0]));
  }
  for (const [ende, h, rad] of [[o.von, -o.spitze[0], o.r0], [o.bis, o.spitze[1], o.r1]] as [number, number, P2][]) {
    if (h === 0) {
      s.push(ebene([(r() - 0.5) * 0.7, ende < o.bis ? -1 : 1, (r() - 0.2) * 0.6], [0, ende, 0]));
      continue;
    }
    const x = (r() - 0.5) * rad[0] * (o.versatz ?? 0.5), z = r() * rad[1] * 0.4;
    // Die Spitze ist breiter geschliffen als der Schaft: zwei von drei Seiten laufen in sie hinein
    for (const [k, w] of winkel.entries()) if (n < 6 || k % 3 < 2) s.push(ebene([Math.cos(w) * Math.abs(h), (Math.hypot(Math.cos(w) * rad[0], Math.sin(w) * rad[1]) * Math.sign(h)) * (0.9 + 0.35 * r()), Math.sin(w) * Math.abs(h)], [x, ende + h, z]));
  }
  return schliff(s, o.seed);
}

/** Brocken: rundum behauen, `n` Schnitte auf einem Ellipsoid. */
export function brocken(rad: P3, n: number, seed: number, achse: P3 = [0.3, 1, 0]): Stein {
  const r = zufall(seed * 173 + 5), s: Schnitt[] = [];
  for (let k = 0; k < n; k++) {
    const h = 1 - (2 * k + 1) / n, w = k * 2.39996 + (r() - 0.5) * 0.9, q = Math.sqrt(1 - h * h), v = eins([(q * Math.cos(w) + (r() - 0.5) * 0.35) / rad[0], (h + (r() - 0.5) * 0.35) / rad[1], (q * Math.sin(w) + (r() - 0.5) * 0.35) / rad[2]]);
    s.push({ n: v, d: Math.hypot(v[0] * rad[0], v[1] * rad[1], v[2] * rad[2]) * (0.86 + 0.14 * r()) });
  }
  return schliff(s, seed, eins(achse));
}

/** Platte aus einem gewölbten Umriss: vorn läuft jede Seite auf den Grat zu, hinten flacher; ein Schnitt nimmt die Kuppe. */
export interface Plattenart { umriss: P2[]; grat: P3; rueck?: number; kuppe?: number; seed: number; achse?: P3 }
export function platte(o: Plattenart): Stein {
  const N = o.umriss.length, s: Schnitt[] = [], r = zufall(o.seed * 61 + 3), hinten: P3 = [o.grat[0], o.grat[1], -(o.rueck ?? o.grat[2] * 0.5)], um = Math.sign(o.umriss.reduce((f, a, i) => f + a[0] * o.umriss[(i + 1) % N][1] - o.umriss[(i + 1) % N][0] * a[1], 0));
  for (let i = 0; i < N; i++) {
    const a = o.umriss[i], b = o.umriss[(i + 1) % N], kante: P3 = [b[0] - a[0], b[1] - a[1], 0], A: P3 = [a[0], a[1], 0];
    for (const g of [o.grat, hinten]) {
      const v: P3 = [g[0] - a[0], g[1] - a[1], g[2]], k = kreuzprodukt(kante, v), f = um * Math.sign(g[2]);
      s.push(ebene([k[0] * f, k[1] * f, k[2] * f], A));
    }
  }
  if (o.kuppe) s.push(ebene([(r() - 0.5) * 0.5, -0.12 - r() * 0.25, 1], [o.grat[0], o.grat[1], o.grat[2] * (1 - o.kuppe)]));
  return schliff(s, o.seed, o.achse ?? [0.2, 1, 0]);
}
