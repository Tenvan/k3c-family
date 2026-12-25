// Himmel in Pinselstrichen: Verlauf, Sonne oder Mond, Wolkenbänke, Lichtbahnen und Vögel.
import { Bild, fbm, glatt, klemme, lege, rausch, reihe, strich, uebermale, zufall, type RGB } from '../../core';
import { dunstfarbe, himmelfarbe, leuchte, W, type Stimmung } from './stage';

/** Wolkenbank: Mitte, Unterkante, halbe Breite, Höhe; `k` heller oder dunkler. */
export interface Bank { x: number; y: number; b: number; h: number; seed: number; k?: number; deck?: number }

interface Ballen { x: number; y: number; rx: number; ry: number }

function ballen(q: Bank): Ballen[] {
  const r = zufall(q.seed);
  return Array.from({ length: Math.round(26 + q.b / 12) }, () => {
    const t = r() * 2 - 1, profil = (1 - Math.abs(t) ** 1.7) * (0.55 + 0.75 * rausch(t * 2.4 + 9, q.seed, q.seed)), y = q.y - r() * q.h * profil * 0.9;
    const ry = q.h * (0.16 + 0.34 * r()) * (0.35 + profil);
    return { x: q.x + t * q.b, y, rx: ry * (1.5 + r() * 1.1), ry };
  });
}

/** Dicke der Bank je Punkt, am Rand vom Rauschen zerfranst. */
function dicke(q: Bank, [x0, y0, w, h]: number[]): Float32Array {
  const f = new Float32Array(w * h), alle = ballen(q);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i + x0, y = j + y0, X = x + (fbm(x / 60, y / 30, 3, q.seed) - 0.5) * 46 + (rausch(x / 11, y / 9, 5) - 0.5) * 9;
    const Y = y + (fbm(x / 46, y / 22, 3, q.seed + 4) - 0.5) * 26 + (rausch(x / 9, y / 8, 6) - 0.5) * 6;
    let s = 0;
    for (const p of alle) {
      const dx = (X - p.x) / p.rx, dy = (Y - p.y) / p.ry, e = 1 - dx * dx - dy * dy * (Y > p.y ? 2.2 : 1);
      if (e <= 0) continue;
      const v = Math.sqrt(e) * p.ry;
      s = s > v ? s + v * 0.12 : v + s * 0.12;
    }
    f[j * w + i] = s;
  }
  return f;
}

/** Farbe eines Wolkenpunkts: zur Sonne hin hell, am Rand durchleuchtet, dicke Stellen dunkel. */
function wolkenton(s: Stimmung, q: Bank, [x, y]: number[], [gx, gy, d]: number[]): number {
  let lx = s.sonne.x - x, ly = (s.sonne.y - y) * 1.6;
  const l = Math.hypot(lx, ly) || 1, nah = Math.exp(-((l / 620) ** 1.3)), n = 1 / Math.sqrt(gx * gx + gy * gy + 1.1);
  lx /= l;
  ly /= l;
  const licht = (gx * lx + gy * ly) * n * 0.42 + nah * 0.34 + (1 - klemme(d / 9)) * nah * 0.3;
  return 0.3 + licht - klemme(d / (q.h * 0.42)) * 0.2 + (q.k ?? 0) + (fbm(x / 26, y / 14, 3, 8) - 0.5) * 0.22;
}

export function wolke(s: Stimmung, z: Bild, q: Bank): void {
  const x0 = Math.max(0, Math.floor(q.x - q.b * 1.25)), x1 = Math.min(z.w, Math.ceil(q.x + q.b * 1.25)), y0 = Math.max(0, Math.floor(q.y - q.h * 1.6)), y1 = Math.min(z.h, Math.ceil(q.y + q.h * 0.7));
  const w = x1 - x0, h = y1 - y0;
  if (w < 2 || h < 2) return;
  const f = dicke(q, [x0, y0, w, h]), e = new Bild(w, h);
  e.fuelle((x, y) => {
    const i = y * w + x, d = f[i];
    if (d <= 0 || x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return null;
    const c = reihe(s.wolke, wolkenton(s, q, [x + x0, y + y0], [f[i - 1] - f[i + 1], f[i - w] - f[i + w], d]));
    return [c[0], c[1], c[2], glatt(0, 7 + q.h * 0.08, d) * s.wolkeDeck * (q.deck ?? 1)];
  });
  const winkel = (x: number, y: number) => {
    const i = klemme(y | 0, 2, h - 3) * w + klemme(x | 0, 2, w - 3), gx = f[i + 2] - f[i - 2], gy = f[i + 2 * w] - f[i - 2 * w];
    return Math.hypot(gx, gy) < 0.4 ? 0 : Math.atan2(gx, -gy);
  };
  const grob = uebermale(e, { abstand: 6, l: 13, b: 3.6, winkel, dreh: 0.4, seed: q.seed, deck: 0.62, ton: 0.035, kr: 0.9, var: 0.08 });
  lege(z, uebermale(grob, { abstand: 5, l: 7, b: 1.7, winkel, dreh: 0.6, seed: q.seed + 1, deck: 0.45, ton: 0.05, kr: 0.9, var: 0.08 }), x0, y0);
}

/** Runde Scheibe mit leicht unruhigem Rand. */
function scheibe(s: Stimmung, z: Bild): void {
  const q = s.sonne, r = zufall(17);
  for (let y = Math.floor(q.y - q.r - 2); y <= q.y + q.r + 2; y++) for (let x = Math.floor(q.x - q.r - 2); x <= q.x + q.r + 2; x++) {
    const w = Math.atan2(y - q.y, x - q.x), rand = q.r * (0.955 + 0.08 * fbm(Math.cos(w) * 3.2 + 4, Math.sin(w) * 3.2 + 4, 3, 2));
    const a = klemme((rand - Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y)) * 0.55 + 0.5);
    if (a > 0) z.punkt(x, y, q.farbe, a);
  }
  for (let i = 0; i < 40; i++) {
    const w = r() * 6.283, d = q.r * (0.88 + r() * 0.09);
    strich(z, q.x + Math.cos(w) * d, q.y + Math.sin(w) * d, w + 1.57, q.r * (0.1 + r() * 0.14), 1.4 + r() * 1.6, q.farbe, 0.55, i, { kr: -0.2 });
  }
}

/** Ganzer Himmel bis zur Bildhöhe `bis`; darunter läuft die Farbe des Horizonts weiter. */
export function himmel(s: Stimmung, bank: Bank[], bis: number, extra?: (z: Bild) => void): Bild {
  let z = new Bild(W, 1134).fuelle((x, y) => [...himmelfarbe(s, x, Math.min(y, s.horizont)), 1]);
  const q = s.sonne, winkel = (x: number, y: number) => {
    const k = Math.exp(-((Math.hypot(x - q.x, y - q.y) / 190) ** 2)) * 0.75, a = Math.atan2(x - q.x, -(y - q.y)), w = -0.32 + (fbm(x / 340, y / 170, 3, 4) - 0.5) * 1.9 + x / 7000;
    return Math.atan2(Math.sin(2 * w) * (1 - k) + Math.sin(2 * a) * k, Math.cos(2 * w) * (1 - k) + Math.cos(2 * a) * k) / 2;
  };
  z = uebermale(z, { abstand: 15, l: 58, b: 9, winkel, dreh: 0.3, seed: 3, deck: 0.55, ton: 0.035, var: 0.05, y1: bis });
  z = uebermale(z, { abstand: 13, l: 30, b: 4, winkel, dreh: 0.4, seed: 4, deck: 0.36, ton: 0.05, var: 0.06, kr: 0.6, y1: bis });
  extra?.(z);
  if (q.r > 0 && q.kern > 0) scheibe(s, z);
  for (const b of bank) wolke(s, z, b);
  return z;
}

/** Rauschen über dem Winkel `w` (-π..π), links der Quelle nahtlos: Um ±π herum mischen sich beide Enden. */
export function rundrausch(w: number, fein: number, seed: number): number {
  const an = (v: number) => fbm(v * fein + 40, 2, 3, seed), k = 0.5 * glatt(Math.PI - 0.6, Math.PI, Math.abs(w));
  return k > 0 ? an(w) * (1 - k) + an(w - Math.sign(w) * 2 * Math.PI) * k : an(w);
}

/** Lichtbahnen von der Quelle aus; `kegel` begrenzt den Winkel (Mitte, halbe Breite), `weit` die Reichweite. */
export function strahlen(s: Stimmung, b: Bild, k: number, o: { von?: [number, number]; kegel?: [number, number]; weit?: number; fein?: number; seed?: number; ab?: number; bis?: number } = {}): void {
  const [sx, sy] = o.von ?? [s.sonne.x, s.sonne.y], weit = o.weit ?? 700, [mitte, halb] = o.kegel ?? [Math.PI / 2, Math.PI], ab = o.ab ?? 60;
  leuchte(b, (x, y) => {
    const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy), w = Math.atan2(dy, dx), weg = Math.abs(Math.atan2(Math.sin(w - mitte), Math.cos(w - mitte)));
    if (weg > halb || d < 8) return null;
    const bahn = glatt(0.42, 0.74, rundrausch(w, o.fein ?? 7.5, o.seed ?? 33)), a = bahn * glatt(ab * 0.3, ab + 60, d) * Math.exp(-((d / weit) ** 2)) * glatt(halb, halb * 0.72, weg) * k;
    if (a < 0.003) return null;
    const c: RGB = s.strahl;
    return [c[0] * a, c[1] * a, c[2] * a];
  }, 0, o.bis ?? b.h);
}

/** Vogel im Flug: zwei Schwingen, `a` = Schlag. */
export function vogel(z: Bild, x: number, y: number, g: number, a: number, f: RGB): void {
  strich(z, x - g * 0.62, y - g * 0.1 * a, 0.42 * a, g * 0.75, g * 0.13, f, 0.9, 1, { form: 1, kr: 0.8, var: 0 });
  strich(z, x + g * 0.62, y - g * 0.12 * a, -0.5 * a, g * 0.75, g * 0.13, f, 0.9, 2, { form: 1, kr: 0.8, var: 0 });
  strich(z, x, y + g * 0.12, 0.1, g * 0.3, g * 0.13, f, 1, 3, { form: 2, var: 0 });
}

/** Schwarm in lockerer Kette, im Dunst der Stelle. */
export function schwarm(s: Stimmung, z: Bild, [x, y]: [number, number], n: number, f: RGB, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const X = x + i * 26 + (r() - 0.5) * 22, Y = y - Math.abs(i - n * 0.4) * 7 + (r() - 0.5) * 12, d = dunstfarbe(s, X, Y);
    vogel(z, X, Y, 6 + r() * 4, 0.6 + r() * 0.8, [f[0] * 0.7 + d[0] * 0.3, f[1] * 0.7 + d[1] * 0.3, f[2] * 0.7 + d[2] * 0.3]);
  }
}
