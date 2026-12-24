// Erstarrte Lava: Schollen aus Basalt, die auf einem glühenden Kern sitzen. Die Glut zeigt sich nur in den Fugen dazwischen.
import { fbm, glatt, glied, hex, klemme, mix, mix3, zufall, type Gl, type RGB } from '../../core';
import { G, lot, type P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import { wallen } from './bossFire';
import { teil, type Glutblatt, type Teil } from './bossSheet';

export const BASALT = hex('#6c646e');
export const BASALT_H = hex('#b4a8ab');
export const BASALT_D = hex('#2a242b');
const ROST = hex('#7a4a38');
const KERN = hex('#2c1210');

/** Achsen eines Knochens von a nach b: y läuft den Knochen entlang, x quer dazu. */
export const knochen = (a: P2, b: P2): Teil => teil(a, -lot(a, b));

/** Basalt mit Flecken und Rostschleiern, an die Achsen des Teils gebunden. */
export const basalt = (T: Teil, seed: number, ton = 0): Farbe => (X, Y) => {
  const [x, y] = T.her(X, Y), n = fbm(x / 58 + 40, y / 46 + 40, 3, seed), k = fbm(x / 13 + 40, y / 13 + 40, 2, seed + 2) - 0.5, r = klemme((fbm(x / 90 + 20, y / 90 + 20, 2, seed + 5) - 0.56) * 4);
  const grund = n > 0.5 ? mix3(BASALT, BASALT_H, klemme((n - 0.5) * 2.4 + ton)) : mix3(BASALT, BASALT_D, klemme((0.5 - n) * 2.8 - ton)), f = mix3(grund, ROST, r * 0.4), g = 1 + k * 0.5;
  return [f[0] * g, f[1] * g, f[2] * g];
};

/** Hitze des Kerns an der Stelle (Weltlage); `k` 0..1 Kraft, `phase` lässt sie wallen. */
export const kern = (T: Teil, k: number, phase: number, seed: number) => (X: number, Y: number): number => {
  const [x, y] = T.her(X, Y);
  return Math.min(0.8, k * (0.32 + 0.8 * wallen(x / 105, y / 105, phase, seed)));
};

export interface Glutlage { k: number; phase: number; lk: number }

/** Glühender Kern eines Glieds, auf dem die Schollen liegen. */
export function glutkern(b: Glutblatt, T: Teil, p: Gl[], g: Glutlage, seed: number): void {
  b.form(glied(G(p, T.hin)), { f: KERN, rund: 40, lk: g.lk, ao: 0.6, aoR: 34, daempf: 0.75, heiss: kern(T, g.k, g.phase, seed), win: (T.w * Math.PI) / 180 + 1.57 });
}

/** Glimmender Rand einer Scholle: an manchen Kanten hell, an anderen längst erkaltet. */
const glimmen = (T: Teil, k: number, seed: number) => (X: number, Y: number): number => {
  const [x, y] = T.her(X, Y);
  return k * 1.25 * glatt(0.4, 0.62, fbm(x / 64 + 50, y / 64 + 50, 2, seed));
};

export interface Schollenart { seed: number; lk: number; saum?: number; ton?: number; rund?: number; ao?: number }

/** Eine Scholle aus Eckpunkten in Teilachsen: scharf gebrochen, drei Bruchflächen stoßen in einem Grat zusammen. */
export function scholle(b: Glutblatt, T: Teil, p: P2[], o: Schollenart): void {
  const r = zufall(o.seed), f = basalt(T, o.seed % 17, o.ton ?? 0), win = r() * 3, N = p.length, mx = p.reduce((s, q) => s + q[0], 0) / N, my = p.reduce((s, q) => s + q[1], 0) / N, gross = Math.max(...p.map((q) => Math.hypot(q[0] - mx, q[1] - my)));
  const ecken = p.map(([x, y]) => [x + (r() - 0.5) * gross * 0.12, y + (r() - 0.5) * gross * 0.12] as P2), welt = ecken.map((q) => T.hin(...q)), rund = o.rund ?? Math.min(16, gross * 0.22), lk = o.lk * (0.88 + 0.12 * r());
  b.form(welt, { f, rund, lk, ao: o.ao ?? 0.7, aoR: 13, win, saum: o.saum ? glimmen(T, o.saum, o.seed) : 0, glanz: 0.12 });
  if (gross < 30) return;
  const ganz = b.letzte, start = Math.floor(r() * N), schnitt = [0, Math.max(1, Math.round(N * (0.28 + 0.12 * r()))), Math.max(2, Math.round(N * (0.6 + 0.12 * r()))), N], grat = T.hin(mx + (r() - 0.5) * gross * 0.5, my + (r() - 0.5) * gross * 0.5), mitte = T.hin(mx, my);
  for (let k = 0; k < 3; k++) {
    const rand = Array.from({ length: schnitt[k + 1] - schnitt[k] + 1 }, (_v, i) => welt[(start + schnitt[k] + i) % N]), cx = rand.reduce((s, q) => s + q[0], 0) / rand.length - mitte[0], cy = rand.reduce((s, q) => s + q[1], 0) / rand.length - mitte[1], l = Math.hypot(cx, cy) || 1;
    const hell = klemme(-cy / l) * 0.5 + (r() - 0.5) * 0.16, ton = (X: number, Y: number): RGB => (hell > 0 ? mix3(f(X, Y), BASALT_H, hell) : mix3(f(X, Y), BASALT_D, -hell + 0.12));
    b.letzte = ganz;
    b.form([grat, ...rand], { f: ton, rund: 5, lk, ao: 0, win: win + k, schnitt: true, a: 0.9, glanz: 0.14, laesst: true }).neige((cx / l) * 0.62, (cy / l) * 0.62, 0.7);
  }
  b.letzte = ganz;
}

/** Schollen auf einem Glied: Länge l, halbe Breite w(t), Reihen und Schollen je Reihe; `spalt` = Fugenbreite. */
export interface Kruste { l: [number, number]; w: (t: number) => number; reihen: number; quer: number; spalt: number; seed: number; saum?: number; ton?: number }
export function kruste(b: Glutblatt, T: Teil, g: Glutlage, o: Kruste): void {
  const r = zufall(o.seed), ecke: P2[][] = [], dy = (o.l[1] - o.l[0]) / o.reihen;
  for (let i = 0; i <= o.reihen; i++) {
    const zeile: P2[] = [], w = o.w(i / o.reihen);
    for (let j = 0; j <= o.quer; j++) {
      const s = Math.sin((Math.PI / 2) * (-1 + (2 * j) / o.quer)), rand = j === 0 || j === o.quer;
      zeile.push([w * s * (rand ? 0.98 + 0.2 * r() : 1) + (rand ? 0 : (r() - 0.5) * w * 0.42), o.l[0] + i * dy + (r() - 0.5) * dy * 0.42]);
    }
    ecke.push(zeile);
  }
  const zellen = Array.from({ length: o.reihen * o.quer }, (_v, n) => ({ n, z: r() })).sort((a, c) => a.z - c.z);
  for (const { n } of zellen) {
    const i = Math.floor(n / o.quer), j = n % o.quer, q: P2[] = [ecke[i][j], ecke[i][j + 1], ecke[i + 1][j + 1], ecke[i + 1][j]], mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
    const rs = zufall(o.seed * 31 + n), eng = o.spalt * (0.35 + 0.9 * rs()), p: P2[] = [];
    for (let e = 0; e < 4; e++) {
      const zu = (x: number, y: number): P2 => {
        const d = Math.hypot(x - mx, y - my) || 1, k = Math.max(0.3, 1 - eng / d);
        return [mx + (x - mx) * k, my + (y - my) * k];
      };
      const a = q[e], c = q[(e + 1) % 4], t = 0.3 + 0.4 * rs(), bauch = 1.02 + 0.2 * rs();
      p.push(zu(...a));
      if (rs() < 0.55) p.push(zu(mx + (mix(a[0], c[0], t) - mx) * bauch, my + (mix(a[1], c[1], t) - my) * bauch));
    }
    scholle(b, T, p, { seed: o.seed * 7 + n, lk: g.lk, saum: (o.saum ?? 0.5) * g.k, ton: (o.ton ?? 0) + (rs() - 0.5) * 0.4 });
  }
}

/** Dunkler Ton für Schlünde und Höhlen. */
export const SCHLUND: RGB = hex('#160a0c');
