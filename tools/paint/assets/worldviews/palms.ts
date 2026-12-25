// Palmen und Papyrus der Welt Nil.
import { Bild, klemme, lege, reihe, strich, weich, zufall, zug, type RGB } from '../../core';
import { H, type P2, type P3 } from './stage';

/** Ein Palmwedel: gebogene Rippe mit hängenden Fiedern. */
function wedel(z: Bild, [x, y]: P2, w: number, l: number, f: RGB[], [lx, ly]: P2, r: () => number, hell: number): void {
  const n = 22, p: P3[] = [];
  let X = x, Y = y, a = w;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, Math.max(0.5, l * 0.011 * (1 - i / n))]);
    a += (Math.cos(a) > 0 ? 1 : -1) * 0.075 * (0.5 + i / n);
    X += (Math.cos(a) * l) / n;
    Y += (Math.sin(a) * l) / n;
  }
  for (let i = 2; i <= n; i++) {
    const t = i / n, [px, py] = p[i], v = Math.atan2(py - p[i - 1][1], px - p[i - 1][0]), fl = l * 0.3 * Math.sin(Math.PI * (0.16 + t * 0.78)) * (0.8 + r() * 0.35);
    for (const s of [-1, 1]) {
      const q = v + s * (0.95 - t * 0.35), d = Math.atan2(Math.sin(q) * 0.8 + 0.42, Math.cos(q) * 0.8), zu = Math.cos(d) * lx + Math.sin(d) * ly;
      const licht = klemme(hell + 0.28 + zu * 0.2 + t * 0.16 + (r() - 0.5) * 0.2);
      strich(z, px + (Math.cos(d) * fl) / 2, py + (Math.sin(d) * fl) / 2, d, fl / 2 + 0.6, Math.max(0.7, l * 0.012), reihe(f, licht), 0.95, i * 2 + s, { form: 1, var: 0.14 });
    }
  }
  zug(z, p, (t) => reihe(f, 0.4 + t * 0.3 + hell * 0.5));
}

/** Dattelpalme mit geringeltem Stamm und voller Krone. */
export function palme(z: Bild, x: number, y: number, h: number, neig: number, f: RGB[], rinde: RGB[], licht: P2, seed: number): void {
  const r = zufall(seed), p: P3[] = Array.from({ length: 21 }, (_v, i) => { const t = i / 20; return [x + neig * t ** 1.7, y + 4 - h * t, h * (0.022 - 0.01 * t) + h * 0.018 * Math.exp(-t * 14) + 0.5]; });
  zug(z, p, (t) => reihe(rinde, 0.2 + t * 0.08));
  zug(z, p.map(([a, b, c]): P3 => [a + licht[0] * c * 0.5, b, c * 0.42]), () => reihe(rinde, 0.62), 0.75);
  const ringe = Math.round(h / 6);
  for (let i = 0; i < ringe; i++) {
    const lage = (i / ringe) * 20, q = p[Math.floor(lage)];
    strich(z, q[0], q[1] - (lage % 1) * (h / 20), 0.15, q[2], 0.9, reihe(rinde, 0.06), 0.5, i, { form: 1 });
  }
  const kopf: P2 = [x + neig, y - h];
  for (let i = 0; i < 24; i++) {
    const t = (i / 23) * 2 - 1, w = -1.57 + t * 2.15 + (r() - 0.5) * 0.24;
    wedel(z, kopf, w, h * (0.36 + r() * 0.12), f, licht, r, i % 3 === 0 ? -0.18 : 0.02 - Math.abs(t) * 0.06);
  }
  for (let i = 0; i < 9; i++) strich(z, kopf[0] + (r() - 0.5) * h * 0.06, kopf[1] + h * 0.03 + r() * h * 0.05, 1.5, h * 0.014, h * 0.01, reihe(rinde, 0.4 + r() * 0.3), 0.95, i, { form: 2 });
}

/** Papyrusstauden am unteren Rand: Stängel mit Schirm aus feinen Strahlen; [x, Höhe, Neigung]. */
export function papyrus(z: Bild, stauden: P3[], f: RGB[], seed: number, unscharf = 1.4): void {
  const m = new Bild(z.w, z.h), r = zufall(seed);
  for (const [x, h, n] of stauden) {
    const p: P3[] = Array.from({ length: 11 }, (_v, i) => { const t = i / 10; return [x + n * t * t, H + 14 - h * t, 3.2 - 1.6 * t]; });
    zug(m, p, (t) => reihe(f, 0.1 + 0.25 * t));
    const [kx, ky] = p[10], g = h * 0.2 + 22;
    for (let i = 0; i < 46; i++) {
      const w = -1.57 + ((i / 45) * 2 - 1) * 1.75 + (r() - 0.5) * 0.16, l = g * (0.75 + r() * 0.4), bogen = Math.abs(w + 1.57) * l * 0.26;
      zug(m, [[kx, ky, 1.1], [kx + Math.cos(w) * l * 0.55, ky + Math.sin(w) * l * 0.55 + bogen * 0.2, 0.9], [kx + Math.cos(w) * l, ky + Math.sin(w) * l + bogen, 0.5]], (t) => reihe(f, 0.12 + 0.5 * t));
    }
  }
  lege(z, unscharf ? weich(m, unscharf) : m, 0, 0);
}
