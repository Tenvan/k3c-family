// Steinkreis, keltisches Kreuz und Kreidefelsen der Welt Britannien.
import { Bild, fbm, glatt, hash2, klemme, lege, reihe, strich, zufall, zug, type RGB } from '../../core';
import { flaeche } from './build';
import { an, kamm } from './land';
import { grat, koerper, relief, richtlicht } from './relief';
import { H, W, type P2, type P3 } from './stage';

const LICHT = () => [{ r: [0.5, -0.85, 0.3] as P3, k: 0.72 }, { r: [-0.6, 0.1, 0.6] as P3, k: 0.12 }];

/** Aufrechter Stein: Mitte, Fuß, Breite, Höhe; Umriss leicht krumm. */
function saeule(z: Bild, x: number, y: number, b: number, h: number, f: RGB[], moos: RGB[], seed: number): void {
  const r = (i: number) => hash2(i, 7, seed) - 0.5, p: P2[] = [], n = 7;
  for (let i = 0; i <= n; i++) p.push([x - (b / 2) * (1.06 - 0.24 * (i / n)) + r(i) * b * 0.12, y + 6 - (h + 6) * (i / n)]);
  p.push([x - b * 0.2 + r(21) * 5, y - h - 3 + r(22) * 6], [x + b * 0.2 + r(23) * 5, y - h - 2 + r(24) * 6]);
  for (let i = n; i >= 0; i--) p.push([x + (b / 2) * (1.06 - 0.24 * (i / n)) + r(i + 40) * b * 0.12, y + 6 - (h + 6) * (i / n)]);
  koerper(z, p, f, LICHT, { rund: b * 0.17, rau: b / 40, seed, ton: (_x, Y) => -0.14 * glatt(h * 0.3, 0, y - Y) });
  flechten(z, p, y, h, moos, seed);
}

/** Moos und Flechten: Büschel an der Wetterseite und am Fuß. */
function flechten(z: Bild, p: P2[], y: number, h: number, moos: RGB[], seed: number): void {
  const r = zufall(seed + 90), x0 = Math.min(...p.map((q) => q[0])), x1 = Math.max(...p.map((q) => q[0]));
  for (let i = 0; i < h * 2.4; i++) {
    const x = x0 + r() * (x1 - x0), Y = y - r() ** 1.5 * h, k = fbm(x / 15, Y / 21, 3, seed + 4);
    if (k > 0.56 - 0.12 * glatt(h * 0.4, 0, y - Y)) strich(z, x, Y, r() * 3, 1.4 + r() * 2.4, 0.8 + r(), reihe(moos, 0.2 + r() * 0.35 + glatt(x0, x1, x) * 0.25), 0.55, i, { form: 2, sperre: true });
  }
}

/** Deckstein über zwei Säulen. */
function sturz(z: Bild, x0: number, x1: number, y: number, dick: number, f: RGB[], moos: RGB[], seed: number): void {
  const r = (i: number) => (hash2(i, 5, seed) - 0.5) * dick * 0.22, p: P2[] = [];
  for (let i = 0; i <= 6; i++) p.push([x0 + ((x1 - x0) * i) / 6 + (i === 0 ? r(30) : 0), y - dick + r(i)]);
  for (let i = 6; i >= 0; i--) p.push([x0 + ((x1 - x0) * i) / 6 + (i === 6 ? r(31) : 0), y + r(i + 10) * 0.5]);
  koerper(z, p, f, LICHT, { rund: dick * 0.26, rau: dick / 44, seed, grund: 0.1 });
  flechten(z, p, y, dick, moos, seed);
}

/** Steinkreis um (x, y): hinten kleine, vorn große Steine, teils mit Decksteinen, einer umgestürzt. */
export function steinkreis(z: Bild, x: number, y: number, k: number, f: RGB[], moos: RGB[], fuss: (z: Bild, x: number, y: number, b: number) => void): void {
  const reihe0: [number, number, number, number][] = [[-262, -32, 40, 96], [-180, -44, 38, 100], [-104, -50, 38, 104], [-22, -52, 40, 104], [60, -50, 38, 102], [140, -44, 38, 100], [218, -34, 40, 96]];
  const P = ([u, v, b, h]: [number, number, number, number], seed: number) => { saeule(z, x + u * k, y + v * k, b * k, h * k, f, moos, seed); fuss(z, x + u * k, y + v * k, b * k); };
  reihe0.forEach((s, i) => P(s, 11 + i));
  for (const [a, b] of [[1, 2], [2, 3], [4, 5]]) sturz(z, x + (reihe0[a][0] - 20) * k, x + (reihe0[b][0] + 20) * k, y + (Math.min(reihe0[a][1], reihe0[b][1]) - 99) * k, 24 * k, f, moos, 30 + a);
  // Die großen Tore in der Mitte
  P([-92, -8, 58, 172], 41);
  P([-2, -6, 60, 174], 42);
  sturz(z, x - 128 * k, x + 34 * k, y - 176 * k, 36 * k, f, moos, 43);
  P([96, -4, 56, 152], 44);
  P([-316, 6, 52, 128], 45);
  P([290, 8, 56, 134], 46);
  P([-214, 24, 58, 140], 47);
  P([200, 26, 62, 146], 48);
  koerper(z, [[60, 24], [70, 6], [150, -4], [164, 14], [158, 34], [70, 38]].map(([u, v]): P2 => [x + (u - 10) * k, y + (v + 14) * k]), f, LICHT, { rund: 9 * k, rau: 1, seed: 49 });
  fuss(z, x + 105 * k, y + 42 * k, 88 * k);
}

/** Hochkreuz mit Ring und Knotenband. */
export function hochkreuz(z: Bild, x: number, y: number, k: number, neig: number, f: RGB[], moos: RGB[]): void {
  const m = new Bild(W, H), p = (l: P2[]): P2[] => l.map(([u, v]) => [x + (u * Math.cos(neig) - v * Math.sin(neig)) * k, y + (u * Math.sin(neig) + v * Math.cos(neig)) * k]);
  const ring = (r: number, n = 40): P2[] => Array.from({ length: n }, (_v, i) => [Math.cos((i / n) * 6.283) * r, -222 + Math.sin((i / n) * 6.283) * r]);
  koerper(m, p([[-44, 4], [-40, -34], [40, -34], [44, 4]]), f, LICHT, { rund: 7 * k, rau: 1, seed: 3 });
  koerper(m, p(ring(58)), f, LICHT, { rund: 6 * k, rau: 0.7, seed: 4, grund: 0.02 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) loch(m, p(ring(15, 20).map(([u, v]): P2 => [u + a * 25, v + b * 25])));
  koerper(m, p([[-19, -30], [-15, -200], [-72, -206], [-72, -238], [-15, -242], [-17, -298], [17, -298], [15, -242], [72, -238], [72, -206], [15, -200], [19, -30]]), f, LICHT, { rund: 5 * k, rau: 0.8, seed: 5 });
  // Flechtband: zwei gegenläufige Wellen
  for (const s of [-1, 1]) {
    const band: P2[] = Array.from({ length: 60 }, (_v, i) => [s * Math.sin((i / 60) * Math.PI * 6) * 8, -42 - (i / 59) * 146]);
    zug(m, p(band).map(([a, b]): P3 => [a + 1, b + 1, 2 * k]), () => reihe(f, 0.05), 0.75, true);
    zug(m, p(band).map(([a, b]): P3 => [a, b, 1.2 * k]), () => reihe(f, 0.62), 0.7, true);
  }
  zug(m, p(ring(12, 30).concat([[12, -222]])).map(([a, b]): P3 => [a, b, 1.8 * k]), () => reihe(f, 0.06), 0.8, true);
  flechten(m, p([[-70, -300], [70, 0]]), y, 300 * k, moos, 17);
  lege(z, m, 0, 0);
}

/** Macht eine Form wieder durchsichtig. */
function loch(m: Bild, p: P2[]): void {
  const s = new Bild(m.w, m.h);
  flaeche(s, p, () => [1, 1, 1]);
  for (let i = 0; i < m.d.length; i++) m.d[i] *= 1 - s.d[i - (i % 4) + 3];
}

/** Kreideklippe von x0 nach rechts: Oberkante `p`, Fuß auf Meereshöhe `fuss`, oben eine Grasnarbe. */
export function klippe(z: Bild, p: P2[], fuss: number, kreide: RGB[], gras: RGB[], seed: number, licht: number, halm = 1): void {
  const linie = kamm(p, 7, seed), x0 = Math.floor(p[0][0]), x1 = Math.min(W, Math.ceil(p[p.length - 1][0])), y0 = Math.floor(Math.min(...p.map((q) => q[1]))) - 8, hoch = fuss - y0;
  relief(z, {
    feld: { x0, y0, w: x1 - x0, h: Math.ceil(hoch + 4) }, farben: kreide, licht: richtlicht([-0.75, -0.3, 0.5], licht), grund: 0.16, tiefe: 1.3, strich: [15, 2.6], seed, korn: 0.12,
    hoehe: (x, y) => grat(x / 52 + fbm(x / 60, y / 120, 2, seed) * 0.7, y / 420, 3, seed) * 58 + fbm(x / 12, y / 60, 3, seed + 3) * 8 + fbm(x / 160, y / 9, 2, seed + 6) * 6,
    deck: (x, y) => klemme(y - an(linie, x)) * klemme(fuss + 4 * fbm(x / 20, 2, 2, seed) - y) * klemme((x - x0 - (y - an(linie, x)) * 0.12 - 10 * fbm(y / 22, 4, 2, seed)) / 2),
    ton: (x, y) => { const lage = Math.abs(((y + fbm(x / 90, 3, 2, seed) * 14) / (hoch * 0.17)) % 1 - 0.5); return -0.1 * glatt(0.06, 0, lage) - 0.2 * glatt(26, 0, fuss - y); },
  });
  const r = zufall(seed);
  for (let i = 0; i < (x1 - x0) * 4; i++) {
    const x = x0 + r() * (x1 - x0), d = r() ** 2 * (7 + hoch * 0.05);
    strich(z, x, an(linie, x) + d - 1, 1.5 + (r() - 0.5), (2 + r() * 4) * halm, (0.9 + r() * 0.7) * halm, reihe(gras, 0.3 + r() * 0.4 - d * 0.012), 0.9, i, { form: 1 });
  }
}

/** Brandung: helle Striche am Fuß der Klippen. */
export function brandung(z: Bild, x0: number, x1: number, y: number, k: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < (x1 - x0) * 1.6 * k; i++) {
    const x = x0 + r() * (x1 - x0), t = r() ** 2;
    if (fbm(x / 34, t * 2, 2, seed) > 0.42) strich(z, x, y + t * 20 * k - 2, (r() - 0.5) * 0.12, (3 + r() * 12) * k, (0.8 + r() * 1.5) * k, [0.93, 0.95, 0.94], 0.62 * (1 - t * 0.7), i, { form: r() < 0.5 ? 1 : 2 });
  }
}
