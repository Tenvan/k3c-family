// Boden: Weg aus Eisen- und Steinplatten, Kaimauer aus Quadern mit Bruchstellen voller Geröll, Brüstung zum See, Auslass mit Dampf.
import { Bild, fbm, glatt, klemme, mix, mix3, rausch, strich, zufall, zug, type Ebenen, type RGB, type Stueck } from '../../core';
import { bewegt, BREITE, familie, GEH, GL, glut, HALB, ruhend, STOFF } from './common';
import { fahne, schein } from './glow';
import { kette, niete } from './iron';
import { fels, fleckig, kiste, linienrausch, mauerstein, quader, ring, riss, schnitte, type Wurf } from './masonry';
import { Blech, type P2 } from './sheet';
import { alsKoerper } from './strokes';

const { stein: ST, steinD: SD, eisen: EI, eisenD: ED, rost: RO } = STOFF;
const HELL: RGB = [0.42, 0.47, 0.54], DUNKEL: RGB = [0.33, 0.33, 0.35];
/** Bruchstellen der Mauer: Mitte, halbe Breite. */
const BRUECHE: P2[] = [[640, 82], [1290, 58], [2310, 96], [3260, 64]];
const bruch = (x: number): number => BRUECHE.reduce((s, [m, b]) => Math.max(s, Math.exp(-(((x - m + (linienrausch(x, 30, 105) - 0.5) * 40) / b) ** 4))), 0);
/** Oberkante der Mauer und Wasserlinie. */
const narbe = (x: number): number => 641 + (linienrausch(x, 130, 5) - 0.5) * 3 + bruch(x) * (3 + 7 * linienrausch(x, 22, 8));
const linie = (x: number): number => 704 + (linienrausch(x, 160, 9) - 0.5) * 9 + bruch(x) * ((linienrausch(x, 50, 12) - 0.5) * 9 - 4) + (linienrausch(x, 20, 3) - 0.5) * 3;

/** Reihen von Platten in Verkürzung: Oberkante, Unterkante, mittlere Breite. */
const REIHEN = [[594, 600, 46], [600, 609, 62], [609, 622, 84], [622, 645, 112]] as const;
/** Beginn der Fugen je Reihe, damit am Umlauf keine durchgehende Fuge steht: Weg, Mauer, Deckplatten. */
const VERSATZ = { weg: [20, 95, 47, 143], mauer: [38, 11, 54], deck: 74 };

/** Weg: Steinplatten, dazwischen vernietete Eisenplatten mit Rost. */
function weg(): Ebenen {
  const b = new Blech({ w: BREITE, h: 56, y: 592, ring: true }), r = zufall(8);
  b.form(kiste(-40, 595, BREITE + 40, 652), { f: [0.1, 0.11, 0.13], rund: 2, ao: 0, lk: 0.5, win: 0 });
  for (const [k, [y0, y1, br]] of REIHEN.entries()) {
    const v = VERSATZ.weg[k], xs = schnitte(v, v + BREITE, br, r), kipp = (x: number) => (rausch((x % BREITE) * 0.013, k, 5) - 0.5) * 10;
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, c] = [xs[i] + 0.8, xs[i + 1] - 0.8], eisen = fbm(a / 260, k * 0.2, 2, 14) > 0.56, g = 0.75 + r() * 0.45, f = eisen ? fleckig(mix3(EI, ED, r()), RO, 0.75, i + k * 40, 22, 6) : fleckig(HELL, DUNKEL, 0.8, i + k * 40, 26, 5);
      const p: P2[] = [[a + kipp(xs[i]), y0 + 0.5], [c + kipp(xs[i + 1]), y0 + 0.5], [c - kipp(xs[i + 1]) * 0.4, y1 - 0.5], [a - kipp(xs[i]) * 0.4, y1 - 0.5]];
      b.form(p, { f: (x, y) => mix3([0, 0, 0], f(x, y), g), rund: 1.8, ao: 0.5, aoR: 2, lk: 0.85 + r() * 0.15, glanz: eisen ? 0.7 : 0.1, win: 0 }).neige((r() - 0.5) * 0.16, -0.34, 0.6);
      if (eisen && k > 1) for (const x of [a + 6, c - 6]) niete(b, x, y0 + 5, 1.8);
      else if (r() < 0.12 && k > 1) riss(b, mix(a, c, 0.3 + 0.4 * r()), y0 + 1, y1 - y0 - 2, r);
    }
  }
  return alsKoerper(b, [0, GEH], { l: 10, b: 1.6, abstand: 4, rau: 0.5, seed: 8 });
}

/** Kürzt einen Stein, wo schon ein großer Block sitzt. */
function frei(x0: number, x1: number, gross: P2[]): P2 {
  for (const [a, c] of gross) {
    if (x0 >= a && x1 <= c) return [x0, x0];
    if (x0 < a && x1 > a) x1 = a - 1;
    else if (x0 < c && x1 > c) x0 = c + 1;
  }
  return [x0, x1];
}

/** Drei ungleiche Lagen Quader, hin und wieder ein Block über zwei Lagen; an Brüchen fehlen Steine. */
function lagen(b: Blech, r: Wurf): void {
  const farben = { hell: HELL, dunkel: DUNKEL }, gross: P2[] = [], stein = (x0: number, y0: number, x1: number, y1: number) => mauerstein(b, [x0, y0, x1, y1], (117 * 91 + x0 * 7 + y0) | 0, r, farben);
  for (let x = 60 + r() * 120; x < BREITE - 120; x += 190 + r() * 330) {
    const w = 46 + r() * 46;
    if (bruch(x + w / 2) < 0.2) gross.push([x, x + w]);
  }
  for (const [a, c] of gross) stein(a + 1, 667, c - 1, 713);
  let y = 652;
  for (const [k, hoch] of [14, 21, 28].entries()) {
    const v = VERSATZ.mauer[k], xs = schnitte(v, v + BREITE, [62, 48, 74][k], r);
    for (let i = 0; i + 1 < xs.length; i++) {
      const q = bruch((xs[i] + xs[i + 1]) / 2), dv = (r() - 0.5) * 2.4 + (q > 0.3 ? (r() - 0.5) * 6 : 0);
      if (q > 0.45 && r() < q * (0.95 - k * 0.28)) continue;
      const [x0, x1] = k ? frei(xs[i] + 1.2, xs[i + 1] - 1.2, gross) : [xs[i] + 1.2, xs[i + 1] - 1.2];
      if (x1 - x0 > 7) stein(x0, y + dv, x1, y + hoch - 1.8 + dv);
    }
    y += hoch;
  }
}

/** Deckplatten auf der Mauer, an Brüchen verkippt oder abgestürzt. */
function deckplatten(b: Blech, r: Wurf): void {
  const xs = schnitte(VERSATZ.deck, VERSATZ.deck + BREITE, 104, r);
  for (let i = 0; i + 1 < xs.length; i++) {
    const [x, x2] = [xs[i], xs[i + 1]], w = x2 - x, q = bruch(x + w / 2);
    if (q >= 0.6 && r() >= 0.3) continue;
    const n = narbe(x + w / 2), k = q > 0.3 ? (r() - 0.5) * 7 : (r() - 0.5) * 1.2, vor = r() * 2.4, g = 0.95 + r() * 0.3, f = fleckig(HELL, DUNKEL, 0.7, 117 + i, 30, 8);
    b.form(quader(x + 1, n - 1, x2 - 1, n + 10 + vor, (x * 3) | 0, 3.4).map(([u, v]): P2 => [u, v + ((u - x) / w - 0.5) * k]), { f: (X, Y) => mix3([0, 0, 0], f(X, Y), g), rund: 4, ao: 0.85, aoR: 6, win: 0 }).neige(0, -0.35, 0.2);
  }
}

/** Geröll in den Bruchstellen und verstreut an der Wasserlinie. */
function geroell(b: Blech): void {
  const r = zufall(106), L: [number, number, number][] = [];
  for (const [x, w] of BRUECHE) for (let i = 0; i < w * 2.1; i++) {
    const X = x + (r() + r() - 1) * 1.15 * w, t = r();
    L.push([X, mix(narbe(X) + 2, linie(X) + 4, t), (3.4 + 13 * r() ** 2.2) * (0.6 + 0.6 * t)]);
  }
  for (let i = 0; i < 180; i++) {
    const x = r() * BREITE;
    L.push([x, linie(x) + 2 - r() * 3, 1.6 + r() ** 2 * 5]);
  }
  L.sort((p, q) => p[1] - q[1]);
  for (const [i, [x, y, s]] of L.entries()) fels(b, x, y, s, i + 3286);
}

/** Schneidet die Mauer an der Wasserlinie ab, macht den Fuß nass und dunkel. */
function schneide(b: Blech): void {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const i = y * b.w + x, Y = y + b.oy, L = linie(x), nass = 1 - 0.45 * glatt(L - 15, L - 3, Y + (linienrausch(x, 7, 4) - 0.5) * 6), innen = klemme(L + 3 - Y);
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] *= nass * innen;
    b.a[i] *= innen;
    b.nx[i] *= innen;
    b.ny[i] *= innen;
  }
}

/** Quadermauer am Fluss mit Ringen zum Festmachen. */
function kai(): Ebenen {
  const b = new Blech({ w: BREITE, h: 82, y: 634, ring: true }), r = zufall(117);
  b.form(kiste(-40, 644, BREITE + 40, 730), { f: (X, Y) => mix3([0.06, 0.063, 0.07], [0.15, 0.155, 0.17], bruch(((X % BREITE) + BREITE) % BREITE) * fbm(X / 5, Y / 4, 3, 5)), rund: 4, ao: 0, lk: 0.5, win: 0.1 });
  lagen(b, r);
  deckplatten(b, r);
  for (const x of [148, 1008, 1666, 2690, 3560]) {
    b.form(kiste(x - 5, 658, x + 5, 668), { f: ED, rund: 3 });
    b.form(ring(x, 677, 9, 10, 0, 3, 20), { f: EI, rund: 2, ao: 0.7, aoR: 3, glanz: 0.6 });
  }
  geroell(b);
  schneide(b);
  return alsKoerper(b, [0, GEH], { l: 8, b: 1.6, abstand: 3.4, rau: 0.65, seed: 117 });
}

/** Brüstung zum See: Pfosten mit Ketten, an manchen Stellen eine Lücke. */
function bruestung([n, seed]: readonly [number, number]): Ebenen {
  const r = zufall(seed), h = 27, s = h / 34, xs = Array.from({ length: n }, (_v, i) => i * 88 + (r() - 0.5) * 16), w = (n - 1) * 88, b = new Blech({ x: -16, y: -44, w: w + 32, h: 48 });
  for (const [i, x] of xs.entries()) {
    const k = (r() - 0.5) * 0.12 * h, next = xs[i + 1];
    b.form([[x - 7 * s, 0], [x - 5.6 * s + k, -h], [x + 5.6 * s + k, -h], [x + 7 * s, 0]], { f: fleckig(ST, SD, 0.6, i, 8, 10), rund: 4 * s, win: 1.57 });
    b.form([[x - 8 * s + k, -h], [x + k, -h - 9 * s], [x + 8 * s + k, -h]], { f: ST, rund: 3 * s, ao: 0.3 });
    if (next && r() < 0.85) kette(b, [[x, -h * 0.72], [(x + next) / 2, -h * 0.24], [next, -h * 0.72]], 4.2 * s);
  }
  return alsKoerper(b, [w / 2, 0], { l: 5, b: 1.2, abstand: 3, rau: 0.5, seed });
}

/** Gemauerter Auslass in der Kaimauer. Fuß = Gehlinie. */
function auslass(): Ebenen {
  const b = new Blech({ x: -34, y: 14, w: 68, h: 70 }), n = 15;
  b.form(kiste(-17, n + 14, 17, n + 40), { f: [0.09, 0.06, 0.06], rund: 4, ao: 0.6, lk: 0.4, win: 0 });
  for (let i = 0; i < 7; i++) {
    const w = Math.PI * (i / 6), x = -Math.cos(w) * 21, y = n + 27 - Math.sin(w) * 16;
    b.form(quader(x - 6, y - 5, x + 6, y + 5.6, i + 7, 2.4), { f: fleckig(HELL, RO, 0.4, i, 7, 7), rund: 3, ao: 0.6, aoR: 4, win: 0.3 }).neige(Math.cos(w) * 0.4, 0.2, 0.3);
  }
  b.form(quader(-22, n + 35, 22, n + 42, 77, 2), { f: EI, rund: 3, ao: 0.6, aoR: 4, glanz: 0.7, win: 0 });
  return alsKoerper(b, [0, 0], { l: 5, b: 1.3, abstand: 2.8, rau: 0.5, seed: 7 });
}

/** Das Rinnsal aus dem Auslass bis auf den Fluss, dort erstarrt es zu Schollen. */
function rinnsal(bild: number, bilder: number): Ebenen {
  const z = new Bild(150, 84), r = zufall(12), p = bild / bilder, x = 75, ya = 28, yw = 66, breit = (t: number) => (1 - 0.35 * glatt(0, 0.35, t) + 0.7 * glatt(0.6, 1, t)) * 9.5;
  schein(z, x, 36, [70, 44], GL, 0.35);
  for (let l = 0; l < 4; l++) for (let i = 0; i < [16, 14, 10, 6][l]; i++) {
    const s = (r() * 2 - 1) * [1.05, 0.85, 0.6, 0.35][l], ph = r() * 9, d = [2.6, 2, 1.4, 1][l] * (0.7 + 0.5 * r());
    zug(z, Array.from({ length: 10 }, (_v, k): [number, number, number] => [x + s * breit(k / 9) + (fbm((k / 9) * 5, s * 9 + l, 2, 6) - 0.5) * 5, ya - 3 + (k / 9) * (yw + 4 - ya), d]), (t) => glut([0.26, 0.55, 0.78, 0.97][l] - 0.14 * t + (rausch(t * 5 - p * 3 + 9, ph, 4, 3) - 0.5) * 0.3), 0.85);
  }
  for (let i = 0; i < 46; i++) {
    const s = r() + r() - 1, d = Math.abs(s), u = (r() + p) % 1, dunkel = r() < 0.5;
    strich(z, x + s * (30 + 26 * u), yw + 2 + r() * 8 * (1 - d * 0.5), 0, (5 + 11 * r()) * (1 - 0.4 * d), 1.2 + 1.6 * r(), dunkel ? [0.1, 0.075, 0.09] : glut(0.72 - 0.5 * d + 0.2 * r()), 0.9 * Math.sin(Math.PI * u) ** 0.5, i, { form: 1 });
  }
  return { farbe: z, fx: x, fy: -12 };
}

/** Farben des Dampfs über flüssigem Eisen. */
export const DAMPF = { warm: [0.56, 0.4, 0.31] as RGB, kuehl: [0.36, 0.42, 0.5] as RGB, licht: [0.95, 0.75, 0.56] as RGB };
export const boden: Stueck[] = [
  ruhend('weg', weg, { ring: true }), ruhend('kai', kai, { ring: true }), ...familie('bruestung', [[4, 104], [6, 105], [3, 109]] as const, bruestung),
  ruhend('auslass', auslass), bewegt('rinnsal', 6, 7, rinnsal), bewegt('dampf', 8, 6, (i, n) => fahne({ h: 92, b: 12, wind: 0.3, seed: 51, deck: 0.7, ...DAMPF }, i / n), { masstab: HALB }),
];
