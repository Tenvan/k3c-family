// Gierling: Fell, Strähnen und Fetzen. Jeder Zug sitzt an einer festen Körperstelle, darum flimmert nichts.
import { hex, klemme, mix, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from './fur';
import type { Bahn } from './greedPose';
import type { P2 } from './rig';

/** Saat aller Haare dieser Gestalt. */
export const SAAT = 23;
export const PELZ = hex('#514562');
export const PELZ_D = hex('#1d1728');
const PELZ_H = hex('#8a7aa6');

type Zufall = () => number;
interface Straehne { wurzel: P2; w: number; l: number; b: number; n: P2; zug: P2; lk: number; hell: number; zuege?: number }
/** Eine Strähne: mehrere Züge aus einer Wurzel, die Spitzen laufen auseinander, hängen und wehen. */
export function straehne(b: Fellblatt, r: Zufall, s: Straehne): void {
  const zuege = s.zuege ?? 2, [x, y] = s.wurzel;
  for (let i = 0; i < zuege; i++) {
    const a = s.w + (zuege > 1 ? (i / (zuege - 1) - 0.5) * 0.34 : 0) + (r() - 0.5) * 0.18, L = s.l * (0.6 + 0.55 * r()), kr = (r() - 0.5) * 0.4, t = r(), B = s.b * (0.7 + 0.6 * r());
    const x1 = x + Math.cos(a) * L * 0.45, y1 = y + Math.sin(a) * L * 0.45, x2 = x + Math.cos(a + kr) * L + s.zug[0] * L * 0.42, y2 = y + Math.sin(a + kr) * L + (0.16 + s.zug[1] * 0.4) * L;
    const p: Gl[] = [[x - Math.cos(a) * L * 0.14, y - Math.sin(a) * L * 0.14, B * 0.7], [mix(x, x1, 0.5), mix(y, y1, 0.5), B], [x1 + s.zug[0] * L * 0.12, y1, B * 0.8], [x2, y2, 0.6]];
    const n: P2 = [klemme(s.n[0] * 0.8 + (r() - 0.5) * 0.35, -1, 1), klemme(s.n[1] * 0.8 + (r() - 0.5) * 0.35, -1, 1)];
    b.haar(p, mix3(PELZ_D, PELZ, 0.25 + 0.3 * t), mix3(mix3(PELZ_D, PELZ, 0.5 + 0.5 * t), PELZ_H, klemme(s.hell * (t - 0.3) * 1.2)), { n, lk: s.lk * (0.72 + 0.28 * r()) });
  }
}

interface Fell { n: number; seed: number; lang: number; dick: number; ab: number; hell: number; lk: number; zug: P2; richt: 1 | -1; von?: number; bis?: number; zuege?: number }
/** Fell auf einem Glied. richt 1: Strich zur Spitze, -1: zum Ansatz. Am Rand steht es ab. */
export function fell(b: Fellblatt, q: Bahn, o: Fell): void {
  const r = zufall(o.seed), lage = Array.from({ length: o.n }, () => ({ u: mix(o.von ?? 0, o.bis ?? 1, r()), v: r() * 2 - 1, a: r(), c: r() })).sort((x, y) => (x.u - y.u) * -o.richt);
  for (const s of lage) {
    const R = q.r(s.u), n = q.n(s.u, s.v), raus = o.ab * s.v * (0.15 + 0.85 * Math.abs(s.v) ** 3) * o.richt, w = Math.atan2(R[1] * o.richt, R[0] * o.richt) + raus + (s.c - 0.5) * 0.45;
    straehne(b, r, { wurzel: q.p(s.u, s.v * 0.92), w, l: o.lang * (0.55 + 0.8 * s.a), b: o.dick, n, zug: o.zug, lk: o.lk, hell: o.hell * klemme(0.55 - n[1] * 0.6), zuege: o.zuege });
  }
}

interface Fetzen { von: P2; bis: P2; n: number; lang: number; dick: number; seed: number; zug: P2; lk: number; tief?: number }
/** Fetzen hängen von einer Linie herab und schwingen nach. */
export function fetzen(b: Fellblatt, o: Fetzen): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.n; i++) {
    const t = (i + r() * 0.9) / o.n, l = o.lang * (0.45 + 0.85 * r() * r()), x = mix(o.von[0], o.bis[0], t), y = mix(o.von[1], o.bis[1], t), s = (r() - 0.5) * 0.3, w = o.dick * (0.6 + 0.7 * r()), k = 0.6 + 0.8 * r();
    const p: Gl[] = [[x, y - (o.tief ?? 24), w * 0.8], [x + (s * 0.4 + o.zug[0] * 0.14 * k) * l, y + l * 0.45, w], [x + (s + o.zug[0] * 0.6 * k) * l, y + l * (1 - 0.22 * Math.abs(o.zug[0]) + o.zug[1] * 0.2), 0.7]];
    b.haar(p, PELZ_D, mix3(hex('#1c1520'), PELZ, r()), { n: [(r() - 0.5) * 0.6, 0.2], lk: o.lk });
  }
}
