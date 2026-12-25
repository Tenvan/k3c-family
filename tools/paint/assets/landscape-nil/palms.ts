// Dattelpalmen in Tonwerten: geringelter Stamm und Wedel mit einzelnen Fiedern. Nah als „laub“ und „stamm“, fern als „fern“.
import { fbm, glatt, klemme, mix, zufall } from '../../core';
import type { Knoten } from '../landscape/bark';
import type { Toenung } from '../landscape/farTrees';
import { pm, type Tonbild, type Werte } from '../landscape/toneImage';

/** Wedel: Ansatz, Winkel, Länge, Helligkeit; `fall` = wie stark er sich neigt, `dicht` = Abstand der Fiedern in Punkten. */
export interface Wedel { x: number; y: number; win: number; l: number; hell: number; fall?: number; dicht?: number }

/** Rippe im Bogen: steigt an, neigt sich dann nach außen und unten. */
function rippe(q: Wedel, n: number): Knoten[] {
  const p: Knoten[] = [], fall = q.fall ?? 0.075;
  let { x, y } = q, a = q.win;
  for (let i = 0; i <= n; i++) {
    p.push([x, y, Math.max(0.55, q.l * 0.0105 * (1 - i / n) + 0.35)]);
    a += (Math.cos(a) > 0 ? 1 : -1) * fall * (0.5 + i / n) * (22 / n);
    x += (Math.cos(a) * q.l) / n;
    y += (Math.sin(a) * q.l) / n;
  }
  return p;
}

/** Ein Palmwedel: gebogene Rippe, beidseits hängende Fiedern; die obere Reihe sieht den Himmel. */
export function wedel(b: Tonbild, q: Wedel, r: () => number): void {
  const n = Math.max(16, Math.round(q.l / (q.dicht ?? 5))), p = rippe(q, n), breit = Math.max(0.7, q.l * 0.0095);
  for (let i = 2; i <= n; i++) {
    const t = i / n, [px, py] = p[i], v = Math.atan2(py - p[i - 1][1], px - p[i - 1][0]), fl = q.l * 0.29 * Math.sin(Math.PI * (0.14 + t * 0.79)) * (0.8 + r() * 0.35);
    for (const s of [-1, 1]) {
      const w = v + s * (0.98 - t * 0.38), dx = Math.cos(w) * 0.8, dy = Math.sin(w) * 0.8 + 0.4, d = Math.atan2(dy, dx), oben = Math.sin(d) < 0.25;
      const ton = klemme(0.13 + q.hell + (oben ? 0.09 : -0.02) + t * 0.09 + (r() - 0.5) * 0.14, 0.01);
      b.strich(px + (Math.cos(d) * fl) / 2, py + (Math.sin(d) * fl) / 2, d, fl / 2 + 0.6, breit * (0.8 + r() * 0.5), [ton, pm(Math.cos(d) * 0.62), pm(oben ? -0.62 : 0.1)], 0.96, i * 2 + s, { form: 1, var: 0.18, kr: 0.12 * s });
    }
  }
  b.zug(p, (t) => [klemme(0.2 + t * 0.12 + q.hell), 0.5, pm(-0.35)]);
}

/** Krone einer Palme: hinten dunkle, vorn helle Wedel, unten ein Kleid aus trockenen. */
export function schopf(b: Tonbild, x: number, y: number, l: number, n: number, seed: number, o: { fall?: number; dicht?: number; hell?: number; weit?: number } = {}): void {
  const r = zufall(seed), weit = o.weit ?? 2.2;
  for (let lage = 0; lage < 2; lage++) for (let i = 0; i < n; i++) {
    const t = ((i + r() * 0.6) / (n - 0.6)) * 2 - 1, vorn = lage === 1;
    wedel(b, { x: x + t * l * 0.02, y: y + Math.abs(t) * l * 0.03, win: -Math.PI / 2 + t * weit + (r() - 0.5) * 0.2, l: l * (vorn ? 0.82 + r() * 0.2 : 0.95 + r() * 0.2), hell: (o.hell ?? 0) + (vorn ? 0.03 : -0.08) - Math.abs(t) * 0.03, fall: o.fall, dicht: o.dicht }, r);
  }
}

/** Datteln: Trauben kleiner Früchte unter dem Schopf. */
export function datteln(b: Tonbild, x: number, y: number, gr: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < 46; i++) {
    const s = r() < 0.5 ? -1 : 1, w = r();
    b.strich(x + s * gr * (0.25 + w * 0.6) + (r() - 0.5) * gr * 0.3, y + gr * (0.3 + w * 0.9) + r() * gr * 0.3, 1.5, gr * 0.09, gr * 0.06, [0.3 + r() * 0.2, pm((r() - 0.5) * 0.8), pm(-0.2)], 0.95, i, { form: 2 });
  }
}

/** Palmstamm: Höhe, Dicke am Fuß, Versatz der Spitze. */
export interface Stamm { h: number; dick: number; neigung: number; seed: number }
export type Holzwert = (ton: number, nx: number) => Werte;
export const alsStamm: Holzwert = (ton, nx) => [ton, pm(nx), 0];
/** Dasselbe Holz in der Farbreihe des Laubs. */
export const alsLaub: Holzwert = (ton, nx) => [klemme(ton * 0.4 + 0.02), pm(nx * 0.45), pm(-0.05)];

/** Mitte und halbe Breite des Stamms in der Höhe t (0 Fuß, 1 Spitze). */
export function lage(q: Stamm, t: number): [number, number] {
  const mitte = q.neigung * t ** 1.8 + Math.sin(t * 3 + q.seed) * q.dick * 0.14 * t, fuss = Math.exp((-t * q.h) / (q.dick * 0.9));
  return [mitte, (q.dick / 2) * (1 - 0.36 * t) + q.dick * 0.26 * fuss];
}

/** Malt den Stamm Zeile für Zeile: alte Blattansätze als versetzte Schuppen, Faser dazwischen. */
export function palmstamm(b: Tonbild, x: number, y: number, q: Stamm, f: Holzwert): void {
  const abst = Math.max(3.4, q.dick * 0.3);
  for (let j = 0; j < q.h; j++) {
    const t = j / q.h, [m, h] = lage(q, t), Y = y - j;
    for (let X = Math.floor(x + m - h - 1); X <= x + m + h + 1; X++) {
      const v = (X + 0.5 - x - m) / h, a = klemme((1 - Math.abs(v)) * h + 0.5);
      if (a <= 0) continue;
      const w = Math.asin(klemme(v, -1, 1)), reihe = (j + (1 - Math.cos(w)) * h * 0.5) / abst, nr = Math.floor(reihe), auf = reihe - nr, quer = w * 1.9 + (nr % 2) * 0.5 + q.seed;
      const naht = glatt(0.36, 0.5, Math.abs(quer - Math.round(quer))), lippe = glatt(0.62, 0.95, auf), kehle = glatt(0.24, 0, auf), faser = fbm(X / 2.2, Y / 11, 2, q.seed) - 0.5;
      const ton = 0.24 + lippe * 0.13 - kehle * 0.15 - naht * 0.09 * (1 - lippe) + faser * 0.17 + (fbm(nr * 0.7, Math.round(quer) * 3, 2, 9) - 0.5) * 0.18;
      b.punkt(X, Y, f(klemme(ton, 0.02), klemme(v * 0.95 + (naht ? 0.1 : 0), -1, 1)), a);
    }
  }
}

/** Trockene Wedel, die als Bart am Stamm unter dem Schopf hängen. */
export function bart(b: Tonbild, x: number, y: number, l: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < 44; i++) {
    const s = (r() - 0.5) * 2, lang = l * (0.4 + r() * 0.6);
    b.zug([[x + s * l * 0.1, y - 2, 1.4], [x + s * l * 0.24, y + lang * 0.5, 1.7], [x + s * l * 0.2, y + lang, 0.4]], (t) => [klemme(0.12 + r() * 0.16 + t * 0.1), pm(s * 0.7), 0.5], 0.9);
  }
}

/** Kleine Palme der Ferne: dünner Stamm und ein Büschel gebogener Striche. */
export function fernpalme(b: Tonbild, x: number, y: number, h: number, f: Toenung, seed: number): void {
  const r = zufall(seed), neig = (r() - 0.5) * h * 0.3, kx = x + neig, ky = y - h, l = h * (0.34 + r() * 0.12), n = 13;
  b.zug([[x, y, Math.max(0.6, h * 0.02)], [x + neig * 0.3, y - h * 0.5, Math.max(0.5, h * 0.015)], [kx, ky, Math.max(0.45, h * 0.012)]], () => f(0.06, 0));
  for (let i = 0; i < n; i++) {
    const t = ((i + r() * 0.5) / (n - 0.5)) * 2 - 1, w = -Math.PI / 2 + t * 2.1, lang = l * (0.8 + r() * 0.35), ex = Math.cos(w) * lang, ey = Math.sin(w) * lang * 0.7, d = Math.max(0.6, h * 0.022);
    b.zug([[kx, ky, d * 0.7], [kx + ex * 0.55, ky + ey * 0.8, d * 1.25], [kx + ex, ky + ey + lang * (0.16 + 0.24 * Math.abs(t)), 0.3]], (u) => f(klemme(0.04 + r() * 0.05 + (1 - Math.abs(t)) * 0.12 + u * 0.1), t * 0.5), 0.95);
  }
}

/** Mischt zwei Tonreihen nach Lage, für Übergänge von Sand zu Grün. */
export const mischung = (a: Werte, c: Werte, t: number): Werte => [mix(a[0], c[0], t), mix(a[1], c[1], t), mix(a[2], c[2], t)];
