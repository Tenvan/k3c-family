// Unterwelt: Felsgewölbe mit Zapfen, Säulen, Ranken, Leuchtpilze und Wasserfall.
import { Bild, fbm, glatt, hash2, klemme, reihe, strich, weich, zufall, zug, type RGB } from '../../core';
import { flaeche } from './build';
import { grat, relief, type Relief } from './relief';
import { H, schein, W, type P2, type P3, type Ton } from './stage';

/** Tropfstein: Fuß (x, y), Länge (positiv hängt, negativ steht), halbe Breite, Neigung. */
export interface Zapfen { x: number; y: number; l: number; b: number; n: number }

/** Verstreut Zapfen zwischen x0 und x1; `y` liefert die Fußhöhe, `stark` die örtliche Länge. */
export function zapfenreihe(seed: number, n: number, [x0, x1]: P2, y: (x: number) => number, [l0, l1]: P2, stark: (x: number) => number = () => 1): Zapfen[] {
  const r = zufall(seed);
  return Array.from({ length: n }, () => {
    const x = x0 + r() * (x1 - x0), l = (l0 + r() ** 1.8 * (l1 - l0)) * stark(x);
    return { x, y: y(x), l, b: Math.abs(l) * (0.075 + r() * 0.05) + 3, n: (r() - 0.5) * 8 };
  }).filter((q) => Math.abs(q.l) > 12);
}

/** Abstand ins Innere der Zapfen (positiv = Stein). */
export const zapfenform = (z: Zapfen[]): Ton => (x, y) => {
  let best = -99;
  for (const q of z) {
    if (Math.abs(x - q.x) > q.b * 2.6 + 12) continue;
    const t = (y - q.y) / q.l;
    if (t < -0.25 || t > 1) continue;
    const u = Math.max(0, t), knoten = 1 + 0.16 * Math.sin(u * 17 + q.x), halb = q.b * ((1 - u) ** 1.15 * knoten + 1.3 * Math.exp(-u * 9));
    best = Math.max(best, halb - Math.abs(x - q.x - q.n * u * u - (fbm(y / 26, q.x, 2, 5) - 0.5) * q.b * 0.5));
  }
  return best;
};

/** Säule, die sich in der Mitte verjüngt: Achse x, oben y0, unten y1, halbe Breite an der Taille. */
export const saeulenform = (x: number, y0: number, y1: number, b: number, seed: number): Ton => (X, y) => {
  const t = (y - y0) / (y1 - y0), breit = b * (1 + 1.5 * Math.exp(-Math.max(0, t) * 7) + 1.2 * Math.exp(-Math.max(0, 1 - t) * 9)) * (0.82 + 0.4 * fbm(y / 70, seed, 2, seed));
  return breit - Math.abs(X - x - (fbm(y / 130, seed, 2, seed + 4) - 0.5) * b * 1.4);
};

export interface Fels { rund: number; rau: number; seed: number; grund?: number; ton?: Ton; strich?: P2; falten?: P2; feld?: [number, number, number, number]; korn?: number }

/** Fels in freier Form: `form` ist der Abstand ins Innere; rund an den Kanten, mit senkrechten Falten. */
export function fels(z: Bild, form: Ton, farben: RGB[], licht: Relief['licht'], o: Fels): void {
  const [x0, y0, x1, y1] = o.feld ?? [0, 0, W, H], w = x1 - x0, h = y1 - y0, sd = o.seed, [fx, fy] = o.falten ?? [52, 210];
  const m = new Bild(w, h).fuelle((x, y) => { const a = klemme(form(x + x0, y + y0) + 0.5); return a > 0 ? [1, 1, 1, a] : null; });
  const weit = weich(m, o.rund), eng = weich(m, Math.max(1, o.rund * 0.3)), an = (b: Bild, x: number, y: number) => b.d[(klemme(y - y0, 0, h - 1) * w + klemme(x - x0, 0, w - 1)) * 4 + 3];
  relief(z, {
    feld: { x0, y0, w, h }, farben, licht, deck: (x, y) => an(m, x, y), grund: o.grund ?? 0.05, seed: sd, strich: o.strich ?? [15, 2.8], korn: o.korn ?? 0.12, ton: o.ton,
    hoehe: (x, y) => an(weit, x, y) * o.rund * 2.6 + an(eng, x, y) * o.rund * 0.6 + (grat(x / fx + fbm(x / 70, y / 90, 2, sd) * 0.9, y / fy, 3, sd) * 40 + fbm(x / 15, y / 30, 3, sd + 3) * 9) * o.rau,
  });
}

/** Hängende Ranken mit Blättern. */
export function ranke(z: Bild, x: number, y: number, l: number, f: RGB[], hell: number, seed: number, g = 1): void {
  const r = zufall(seed), p: P3[] = Array.from({ length: 12 }, (_v, i) => [x + Math.sin(i * 0.7 + seed) * 5 * g + (i / 11) ** 2 * (r() - 0.3) * 20 * g, y + (l * i) / 11, (1.5 - i * 0.08) * g]);
  zug(z, p, (t) => reihe(f, 0.12 + t * 0.12 * hell));
  for (let i = 0; i < l / (3.4 * g); i++) {
    const t = r(), k = t * 11, a = p[Math.floor(k)], s = r() < 0.5 ? -1 : 1, gr = (3 + r() * 4) * g * (1.1 - t * 0.4);
    strich(z, a[0] + s * gr * 0.8, a[1] + (k % 1) * (l / 11), 1.57 - s * (0.5 + r() * 0.5), gr, gr * 0.42, reihe(f, klemme(0.16 + hell * (0.25 + r() * 0.5))), 0.95, i, { form: 1, var: 0.16 });
  }
}

/** Leuchtpilz: Stiel, Kappe mit hellem Rand und Punkten; Lichthof kommt beim Aufrufer dazu. */
export function pilz(z: Bild, x: number, y: number, h: number, f: RGB[], seed: number): void {
  const r = zufall(seed), n = (r() - 0.5) * h * 0.3, b = h * (0.34 + r() * 0.14), ky = y - h, kx = x + n;
  zug(z, [[x, y, h * 0.075], [x + n * 0.4, y - h * 0.5, h * 0.05], [kx, ky, h * 0.06]], (t) => reihe(f, 0.3 + t * 0.4));
  const p: P2[] = [];
  for (let i = 0; i <= 14; i++) p.push([kx - Math.cos((i / 14) * Math.PI) * b, ky - Math.sin((i / 14) * Math.PI) ** 0.8 * b * 0.8]);
  for (let i = 0; i <= 8; i++) p.push([kx + b * (1 - i / 4), ky + Math.sin((i / 8) * Math.PI) * b * 0.16]);
  flaeche(z, p, (X, Y) => { const v = (ky - Y) / (b * 0.8), u = (X - kx) / b; return reihe(f, 0.92 - v * 0.62 - Math.abs(u) * 0.1 + (fbm(X / 6, Y / 6, 2, seed) - 0.5) * 0.2); });
  for (let i = 0; i < 7; i++) { const w = 0.4 + r() * 2.3, d = 0.35 + r() * 0.5; strich(z, kx + Math.cos(w) * b * d, ky - Math.sin(w) * b * 0.7 * d, 0, b * 0.09, b * 0.06, reihe(f, 1), 0.9, i, { form: 2, var: 0 }); }
}

/** Pilzgruppe samt Lichthof; der Boden fängt das Licht. */
export function pilze(z: Bild, x: number, y: number, h: number, n: number, f: RGB[], licht: RGB, seed: number): void {
  const r = zufall(seed), alle = Array.from({ length: n }, (_v, i) => [x + (r() - 0.5) * h * 0.55 * n, y + r() * h * 0.18, h * (0.35 + r() * 0.65), i]).sort((a, b) => a[1] - b[1]);
  schein(z, x, y - h * 0.3, h * (1.4 + n * 0.35), licht, 0.75, 0.3);
  for (const [px, py, ph, i] of alle) { pilz(z, px, py, ph, f, seed + i * 3); schein(z, px, py - ph, ph * 0.9, licht, 0.5, 0.4); }
}

/** Wasserfall in dünnen Strähnen mit Gischt am Fuß. */
export function wasserfall(z: Bild, x: number, y0: number, y1: number, b: number, f: RGB, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < (y1 - y0) * b * 0.05; i++) {
    const t = r(), u = (r() + r() - 1) * b * (0.55 + 0.6 * t), k = 0.6 + r() * 0.6;
    strich(z, x + u, y0 + t * (y1 - y0), 1.57, 10 + r() * 26, 0.9 + r() * 1.5, [f[0] * k, f[1] * k, f[2] * k], 0.3, i, { form: 1, var: 0 });
  }
  for (let i = 0; i < b * 9; i++) { const w = hash2(i, 3, seed) * 3.14, d = b * 1.6 * r(); strich(z, x + Math.cos(w) * d * 1.5, y1 - Math.sin(w) * d * 0.7, 0, 4 + r() * 9, 3 + r() * 4, f, 0.07 * glatt(b * 1.6, 0, d) + 0.02, i, { form: 2, var: 0 }); }
}

/** Treibende Lichtpunkte. */
export function funken(z: Bild, n: number, [x0, y0, x1, y1]: number[], f: RGB, seed: number, g = 1): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), b = (0.7 + r() ** 3 * 2.2) * g; strich(z, x, y, r() * 3, b, b, f, 0.4 + r() * 0.5, i, { form: 2, var: 0 }); }
}
