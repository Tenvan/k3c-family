// Pflanzen in fertiger Farbe: Tannen, Laubbäume, Waldkämme, alte Stämme, Gras und Schilf. Farbreihen laufen von dunkel nach hell.
import { Bild, fbm, glatt, halm, klemme, laub, lege, mix3, rausch, reihe, strich, uebermale, weich, zufall, zug, type RGB } from '../../core';
import { an, kamm } from './land';
import { H, seite, verdunste, W, zurSonne, type P2, type P3, type Stimmung } from './stage';

/** Tanne: Höhe, halbe Breite, Farben, Lichtseite `lx`. */
export function tanne(m: Bild, x: number, y: number, h: number, br: number, f: RGB[], lx: number, seed: number): void {
  const gross = h > 75, r = zufall(seed), n = Math.max(8, Math.round(h / (gross ? 1.5 : 2.1))), schief = (r() - 0.5) * h * 0.05, luecke = r() * 6;
  zug(m, [[x, y, Math.max(0.7, h * 0.016)], [x + schief, y - h, 0.35]], () => f[0]);
  for (let i = 0; i < n; i++) {
    const t = (i + r() * 0.6) / n, w = br * (1 - t) ** 0.92 * (0.62 + 0.62 * rausch(t * 9, luecke, seed)) + 0.6, Y = y - h * (0.07 + t * 0.9), X = x + schief * t;
    for (let k = 0; k < (gross ? 12 : 6); k++) {
      const s = k % 2 ? 1 : -1, q = gross ? 0.2 + r() * 0.8 : 0.5 + r() * 0.5, spitze = k % 3 === 2, wi = 0.3 + r() * 0.4 - t * 0.25;
      const licht = klemme(0.1 + (r() - 0.45) * 0.2 + s * lx * 0.1 + (spitze ? 0.16 + 0.3 * klemme(s * lx) : 0) + t * 0.1);
      const l = Math.min(w * (spitze ? 0.3 : 0.55) * q, 13), d = spitze ? w * 0.82 * q : l;
      strich(m, X + s * Math.cos(wi) * d, Y + Math.sin(wi) * d, s > 0 ? wi : Math.PI - wi, l + 0.8, klemme(h * 0.013 + r() * 0.5, 0.65, 2.6), reihe(f, licht), 0.95, seed + i * 7 + k, { form: 1, var: 0.2 });
    }
    for (let k = 0; gross && k < 3; k++) strich(m, X + (r() - 0.5) * w * 0.35, Y + r() * 3, 1.57 + (r() - 0.5) * 1.5, Math.min(w * 0.4, 9), 1.7, reihe(f, klemme(0.12 + r() * 0.2 + lx * (r() - 0.5) * 0.2)), 0.9, seed + i * 11 + k, { form: 1, var: 0.2 });
  }
}

/** Runder Laubbaum der Ferne. */
export function rundbaum(m: Bild, x: number, y: number, h: number, f: RGB[], [lx, ly]: P2, seed: number): void {
  const r = zufall(seed), n = 3 + Math.floor(r() * 3);
  zug(m, [[x, y, h * 0.035 + 0.5], [x + (r() - 0.5) * 4, y - h * 0.5, h * 0.02 + 0.4]], () => f[0]);
  for (let i = 0; i < n; i++) laub(m, [x + (r() - 0.5) * h * 0.5, y - h * (0.42 + (0.42 * i) / n + r() * 0.08), h * (0.24 + r() * 0.1), h * (0.18 + r() * 0.07)], 30 + h * 2.2, Math.max(1.6, h * 0.05), [lx, ly], f, seed + i * 31, { hell: 0.85 });
}

export interface Wald { hoehe: number; dicht: number; farben: RGB[]; seed: number; dunst: number; tiefe: number; bis: number; laub?: number; hoch?: (x: number) => number }

/** Waldsaum entlang einer Linie: Gruppen aus Tannen und Laubbäumen, unten im Dunst. */
export function waldkamm(s: Stimmung, p: P2[], amp: number, q: Wald): Bild {
  const linie = kamm(p, amp, q.seed), z = new Bild(W, H), r = zufall(q.seed), f = q.farben, orte: P2[] = [];
  for (let k = 0; k < 4; k++) for (let x = -20; x < W + 20; x += ((q.hoehe * 0.34) / q.dicht) * (0.5 + r())) orte.push([x, an(linie, x) + k * q.hoehe * 0.34 + (r() - 0.5) * 5]);
  z.fuelle((x, y) => {
    const d = y - linie[x] - 3;
    return d < 0 || y > q.bis ? null : [...reihe(f, 0.1 + 0.25 * fbm(x / 22, y / 12, 3, q.seed)), klemme(d)] as [number, number, number, number];
  });
  for (const [x, y] of orte) {
    const gruppe = fbm(x / 62, y / 60, 2, q.seed + 21), h = q.hoehe * (0.3 + 1.25 * glatt(0.3, 0.72, gruppe) + r() * 0.35) * (q.hoch?.(x) ?? 1), art = fbm(x / 130, 3, 2, q.seed + 7) + (r() - 0.5) * 0.3 + (q.laub ?? 0);
    if (gruppe < 0.36 || h < 5) continue;
    const lx = seite(s, x), nah = Math.exp(-((Math.abs(x - s.sonne.x) / 420) ** 1.5)), hell = f.map((c, i) => mix3(c, f[Math.min(f.length - 1, i + 1)], nah * 0.3));
    if (art < 0.53) tanne(z, x, y + 4, h * (1.05 + 0.4 * r()), h * (0.27 + 0.1 * r()), hell, lx, (x * 13 + y) | 0);
    else rundbaum(z, x, y + 4, h * 0.85, hell, [lx, -0.5], (x * 17 + y) | 0);
  }
  verdunste(z, s, (x, y) => q.dunst + (1 - q.dunst) * glatt(q.hoehe * 0.2, q.tiefe, y - linie[x] + q.hoehe * 0.4) * 0.95, 0, q.bis + 1);
  return z;
}

/** Alter Stamm am Bildrand: Fuß (x, y0), Breite, Ende oben y1, Neigung; Licht von `lx`. */
export function stamm(z: Bild, s: Stimmung, q: { x: number; b: number; y0: number; y1: number; n: number; seed: number }, rinde: RGB[], moos: RGB[], saum: number): void {
  const m = new Bild(W, H), hoch = q.y0 - q.y1, r = zufall(q.seed), lx = seite(s, q.x);
  const mitte = (y: number) => { const t = (q.y0 - y) / hoch; return q.x + q.n * t * t + (fbm(t * 2.6, q.seed, 3, q.seed) - 0.5) * Math.min(q.b, 60) * 0.8 * Math.min(1, t * 3); };
  const halb = (y: number) => (q.b / 2) * (1 - (0.34 * (q.y0 - y)) / hoch) * (1 + (fbm(((q.y0 - y) / hoch) * 9, 3, 2, q.seed + 1) - 0.5) * 0.3) + q.b * 0.55 * Math.exp(-(q.y0 - y) / (q.b * 0.36));
  for (let y = Math.max(0, Math.floor(q.y1)); y < Math.min(H, q.y0 + 4); y++) {
    const c = mitte(y), h = halb(Math.min(y, q.y0));
    for (let x = Math.max(0, Math.floor(c - h - 1)); x <= Math.min(W - 1, c + h + 1); x++) {
      const v = (x + 0.5 - c) / h, a = klemme((1 - Math.abs(v)) * h + 0.5), w = Math.asin(klemme(v, -1, 1));
      if (a <= 0) continue;
      const riss = Math.abs(fbm(w * 5 + (fbm(y / 46, w * 2, 3, q.seed) - 0.5) * 3.2, y / 74, 3, q.seed + 3) - 0.5) * 2, fein = fbm(w * 15, y / 17, 2, q.seed + 5);
      const rand = glatt(0.45, 0.96, v * lx + (fein - 0.5) * 0.3 + (riss - 0.3) * 0.3);
      m.punkt(x, y, reihe(rinde, 0.2 + v * lx * 0.13 + (fein - 0.5) * 0.24 - (1 - glatt(0.02, 0.24, riss)) * 0.24 + glatt(0.25, 0.6, riss) * 0.1 + rand * 0.6 * saum), a);
    }
  }
  const bb = klemme(q.b / 26, 0.7, 3), winkel = (x: number, y: number) => Math.PI / 2 + (rausch(x / 7, y / 30, q.seed) - 0.5) * 0.5;
  const g = uebermale(m, { abstand: 3 + bb * 1.6, l: 7 + bb * 5, b: bb, winkel, dreh: 0.22, seed: q.seed, deck: 0.6, ton: 0.1, sperre: true, x0: Math.max(0, q.x - q.b * 2 - Math.abs(q.n)), x1: Math.min(W, q.x + q.b * 2 + Math.abs(q.n)) });
  for (let i = 0; i < q.b * 60; i++) {
    const y = q.y0 + 2 - r() ** 1.5 * hoch * 0.8, v = -1 + r() ** 1.25 * 1.75, x = mitte(y) + v * halb(y) * 0.98 * lx, fl = fbm(x / 22, y / 46, 4, q.seed + 8) - (v + 1) * 0.07;
    if (fl < 0.4) continue;
    strich(g, x, y, 1.1 + r() * 0.95, 2 + r() * 2.6, 0.8 + r() * 0.7, reihe(moos, 0.05 + klemme((fl - 0.4) * 5) * 0.2 + r() * 0.16 + klemme(v) * 0.42 * saum), 0.5, i, { form: 2, sperre: true });
  }
  lege(z, g, 0, 0);
}

/** Blätterdach aus Ballen [x, y, Halbmesser]: zum Licht hin golden, abgewandt dunkel. */
export function dach(z: Bild, s: Stimmung, ballen: P3[], f: RGB[], gr: number, hell: (x: number, y: number) => number, seed: number): void {
  for (const [x, y, g] of [...ballen].sort((a, b) => b[1] - a[1])) {
    const [lx, ly] = zurSonne(s, x, y);
    laub(z, [x, y, g * 1.35, g * 0.78], Math.round((g * g * 0.36) / (gr / 5) ** 1.4), gr, [lx * 0.9, klemme(ly, -0.6, 0.3)], f, (x * 7 + y * 3 + seed) | 0, { hell: hell(x, y), haengt: 0.75 });
  }
}

/** Zufällige Ballen in einem Bereich, dessen Dichte `form` (0..1) bestimmt. */
export function streue(n: number, [x0, y0, x1, y1]: number[], form: (x: number, y: number) => number, [klein, gross]: P2, seed: number): P3[] {
  const r = zufall(seed), o: P3[] = [];
  for (let i = 0; i < n * 6 && o.length < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
    if (r() < form(x, y)) o.push([x, y, klein + r() * (gross - klein)]);
  }
  return o;
}

/** Unscharfes Schilf und Gras ganz vorn; Gruppen [x, halbe Breite, Höhe, Anzahl], Kolben [x, Höhe, Neigung]. */
export function schilf(z: Bild, f: RGB[], gruppen: [number, number, number, number][], kolben: P3[], seed: number, unscharf = 2): void {
  const m = new Bild(W, H), r = zufall(seed), farbe = (a: number) => (t: number): RGB => mix3(f[0], f[f.length - 1], t * a);
  for (const [x, b, h, n] of gruppen) for (let i = 0; i < n; i++) {
    const s = r() * 2 - 1, hh = h * (0.45 + r() * 0.6) * (1 - s * s * 0.4);
    halm(m, x + s * b, H + 20, hh, (r() - 0.4) * hh * 0.7, 2.2 + r() * 3.4, farbe(0.6 + r() * 0.5));
  }
  for (const [x, h, n] of kolben) {
    const p: P3[] = Array.from({ length: 11 }, (_v, i) => { const t = i / 10; return [x + n * t * t, H + 10 - h * t, 2.6 - 1.2 * t]; });
    zug(m, p, farbe(0.6));
    const [a, b] = p[8], [c, d] = p[10], q = (t: number, w: number): P3 => [a + (c - a) * t, b + (d - b) * t, w];
    zug(m, [q(0, 5), q(0.3, 8), q(0.8, 7.6), q(1, 3)], farbe(0.35));
  }
  lege(z, weich(m, unscharf), 0, 0);
}

/** Büschel Halme am Fuß von etwas. */
export function bueschel(z: Bild, x: number, y: number, h: number, n: number, f: RGB[], hell: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const s = (r() - 0.5) * 2, grund = r() * 0.05;
    halm(z, x + s * h * 0.35, y + r() * 3, h * (0.5 + r() * 0.6), s * h * 0.55, 1 + h / 40, (t) => reihe(f, 0.05 + hell * (0.1 + 0.55 * t * t) + grund));
  }
}
