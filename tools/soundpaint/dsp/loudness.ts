// Lautheit nach EBU R128 (BS.1770) mit absolutem und relativem Tor, für die Naturklänge in doppelter Genauigkeit.
import { SR, mono, type Mono, type Stereo } from './field';

type Beiwerte = [number, number, number];
function stufe(b: Beiwerte, a: [number, number], ein: Mono): Mono {
  const aus = mono(ein.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < ein.length; i++) { const v = ein[i], w = b[0] * v + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = v; y2 = y1; y1 = w; aus[i] = w; }
  return aus;
}
const gewichte = (x: Mono): Mono => stufe([1, -2, 1], [-1.99004745483398, 0.99007225036621], stufe([1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585], x));

export function lufs(s: Stereo): number {
  const l = gewichte(s.l), r = gewichte(s.r), b = Math.round(0.4 * SR), h = Math.round(0.1 * SR), z: number[] = [];
  const m = Math.max(1, Math.floor((l.length - b) / h) + 1);
  for (let k = 0; k < m; k++) { let e = 0; for (let i = k * h; i < k * h + b && i < l.length; i++) e += l[i] ** 2 + r[i] ** 2; z.push(e / b); }
  const L = (e: number) => -0.691 + 10 * Math.log10(e + 1e-20), mit = (a: number[]) => a.reduce((p, q) => p + q, 0) / (a.length || 1);
  const g = z.filter((e) => L(e) > -70), rel = L(mit(g)) - 10;
  return L(mit(g.filter((e) => L(e) > rel)));
}

/** Lautester Moment in LUFS (Fenster 400 ms, Schritt 10 ms): Maß für kurze Klänge, bei denen das Mittel über die Dauer täuscht. */
export function momentan(s: { l: ArrayLike<number>; r: ArrayLike<number> }): number {
  const l = gewichte(Float64Array.from(s.l)), r = gewichte(Float64Array.from(s.r)), b = Math.round(0.4 * SR), h = Math.round(0.01 * SR);
  let e = 0, m = 0;
  for (let i = 0; i < l.length; i++) {
    e += l[i] ** 2 + r[i] ** 2; if (i >= b) e -= l[i - b] ** 2 + r[i - b] ** 2;
    if (i % h === 0 || i === l.length - 1) m = Math.max(m, e);
  }
  return -0.691 + 10 * Math.log10(m / b + 1e-20);
}
