// Kirschblüten und Kiefern: Bäume, Äste ins Bild und treibende Blätter.
import { Bild, fbm, klemme, lege, reihe, strich, weich, zufall, zug, type RGB } from '../../core';
import type { P2, P3 } from './stage';

/** Zweigzug von `von` in Richtung `w`: Knoten mit abnehmender Breite. */
function zweig([x, y]: P2, w: number, l: number, dick: number, r: () => number, krumm = 0.4): P3[] {
  const p: P3[] = [], n = 10;
  let X = x, Y = y, a = w;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, dick * (1 - i / (n + 1)) ** 0.8 + 0.5]);
    a += (r() - 0.5) * krumm;
    X += (Math.cos(a) * l) / n;
    Y += (Math.sin(a) * l) / n;
  }
  return p;
}

/** Blütenwolke: viele kleine Tupfen, dunkel im Kern unten, hell zum Licht. */
function wolke(z: Bild, [x, y]: P2, g: number, f: RGB[], [lx, ly]: P2, r: () => number, tupfen: number): void {
  const n = Math.round((g * g * 1.1) / (tupfen * tupfen)), sd = r() * 90;
  for (let i = 0; i < n; i++) {
    const t = i / n, w = r() * 6.283, d = Math.sqrt(r()) * (0.72 + 0.5 * fbm(Math.cos(w) * 1.6 + sd, Math.sin(w) * 1.6, 2, 5)), u = Math.cos(w) * d, v = Math.sin(w) * d * 0.72;
    const licht = 0.36 + (u * lx + v * ly) * 0.46 + t * 0.2 + (r() - 0.5) * 0.26;
    strich(z, x + u * g, y + v * g, r() * 3, tupfen * (0.6 + r() * 0.7), tupfen * (0.4 + r() * 0.35), reihe(f, klemme(licht)), 0.92, i, { form: r() < 0.5 ? 2 : 1, var: 0.12 });
  }
}

export function kirschbaum(z: Bild, x: number, y: number, h: number, f: RGB[], rinde: RGB[], licht: P2, seed: number): void {
  const r = zufall(seed), st = zweig([x, y + 4], -1.57 + (r() - 0.5) * 0.3, h * 0.5, h * 0.055, r, 0.5), enden: P2[] = [];
  const zieh = (p: P3[]) => { zug(z, p, () => reihe(rinde, 0.22)); zug(z, p.map(([a, b, c]): P3 => [a + licht[0] * c * 0.45, b, c * 0.35]), () => reihe(rinde, 0.66), 0.7); };
  for (let i = 0; i < 9; i++) {
    const von = st[4 + (i % 7)], ast = zweig([von[0], von[1]], -1.57 + ((i / 8) * 2 - 1) * 1.25, h * (0.34 + r() * 0.18), h * 0.024, r);
    zieh(ast);
    enden.push([ast[6][0], ast[6][1]], [ast[10][0], ast[10][1]]);
  }
  zieh(st);
  for (const e of enden.sort((a, b) => b[1] - a[1])) wolke(z, e, h * (0.12 + r() * 0.07), f, licht, r, Math.max(1.7, h * 0.014));
}

/** Kiefer mit schrägem Stamm und flachen Nadelwolken. */
export function kiefer(z: Bild, x: number, y: number, h: number, f: RGB[], rinde: RGB[], lx: number, seed: number): void {
  const r = zufall(seed), st = zweig([x, y + 4], -1.57 + 0.22, h * 0.95, h * 0.045, r, 0.55);
  zug(z, st, () => reihe(rinde, 0.2));
  zug(z, st.map(([a, b, c]): P3 => [a + lx * c * 0.4, b, c * 0.35]), () => reihe(rinde, 0.6), 0.8);
  for (let i = 3; i <= 10; i++) {
    const s = i % 2 ? 1 : -1, [ax, ay] = st[i], l = h * (0.34 - i * 0.018) * (i === 10 ? 0.2 : 1), ex = ax + s * l * 0.8, ey = ay - h * 0.04, g = h * (0.2 - i * 0.007);
    zug(z, [[ax, ay, h * 0.014], [(ax + ex) / 2, ay + 2, h * 0.01], [ex, ey, 0.8]], () => reihe(rinde, 0.24));
    for (let k = 0; k < g * 5; k++) {
      const u = (r() - 0.5) * 2, v = (r() - 0.5) * 2;
      if (u * u + v * v > 1) continue;
      strich(z, ex + u * g * 1.5, ey + v * g * 0.4 - g * 0.1, -1.57 + u * 0.9 + (r() - 0.5) * 0.8, 2.4 + r() * h * 0.02, 0.9, reihe(f, klemme(0.26 - v * 0.34 + u * lx * 0.24 + (r() - 0.5) * 0.24)), 0.92, k, { form: 1 });
    }
  }
}

/** Blühender Ast vom Bildrand herein, große Blüten, leicht unscharf wie dicht vor dem Auge. */
export function bluetenast(z: Bild, von: P2, nach: P2, dick: number, f: RGB[], rinde: RGB[], seed: number): void {
  const m = new Bild(z.w, z.h), r = zufall(seed), w = Math.atan2(nach[1] - von[1], nach[0] - von[0]), l = Math.hypot(nach[0] - von[0], nach[1] - von[1]), haupt = zweig(von, w, l, dick, r, 0.42), enden: P2[] = [];
  const zieh = (p: P3[]) => { zug(m, p, () => reihe(rinde, 0.12)); zug(m, p.map(([a, b, c]): P3 => [a, b - c * 0.4, c * 0.3]), () => reihe(rinde, 0.5), 0.7); };
  for (let i = 2; i <= 10; i++) for (const s of [-1, 1]) {
    if (r() < 0.25) continue;
    const ast = zweig([haupt[i][0], haupt[i][1]], w + s * (0.5 + r() * 0.6), l * (0.1 + r() * 0.17), dick * 0.3, r, 0.5);
    zieh(ast);
    enden.push([ast[5][0], ast[5][1]], [ast[8][0], ast[8][1]], [ast[10][0], ast[10][1]]);
  }
  zieh(haupt);
  enden.push(...haupt.slice(5).map(([a, b]): P2 => [a, b]));
  for (const [x, y] of enden) if (r() < 0.86) bluetenbuschel(m, x, y, 15 + r() * 17, f, r);
  lege(z, weich(m, 1), 0, 0);
}

/** Büschel einzelner Blüten mit fünf Blättern. */
function bluetenbuschel(m: Bild, x: number, y: number, g: number, f: RGB[], r: () => number): void {
  for (let i = 0; i < 13; i++) {
    const w = r() * 6.283, d = Math.sqrt(r()) * g, X = x + Math.cos(w) * d, Y = y + Math.sin(w) * d * 0.8, q = 5 + r() * 4.5, hell = klemme(0.34 + i * 0.035 - (Math.sin(w) * d * 0.3) / g + (r() - 0.5) * 0.2), dreh = r() * 3;
    for (let k = 0; k < 5; k++) { const a = dreh + (k / 5) * 6.283; strich(m, X + Math.cos(a) * q * 0.5, Y + Math.sin(a) * q * 0.42, a, q * 0.55, q * 0.36, reihe(f, klemme(hell + (k % 2) * 0.06)), 0.96, i * 5 + k, { form: 2, var: 0.1 }); }
    strich(m, X, Y, 0, q * 0.16, q * 0.16, [1, 0.78, 0.5], 0.9, i, { form: 2, var: 0 });
  }
}

/** Treibende Blütenblätter. */
export function blueten(z: Bild, n: number, [x0, y0, x1, y1]: number[], f: RGB[], seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), g = 2 + r() ** 3 * 7;
    strich(z, x, y, r() * 3, g, g * (0.35 + r() * 0.3), reihe(f, 0.55 + r() * 0.45), 0.9, i, { form: 1, kr: 0.6, var: 0.1 });
  }
}
