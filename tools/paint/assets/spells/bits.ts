// Teilchen der Zauber: Funken, aufsteigende Glut, Staubballen, Flammenzungen, Erdkrumen. Alles Funktionen der Zeit, ohne Zustand.
import { fbm, glatt, hash2, klemme, mix, rausch, reihe, strich, type RGB } from '../../core';
import { lichtzug, type Ebene, type P3 } from './glow';

/** Weg eines gebremsten Stücks: schnell los, weich aus. */
export const raus = (t: number, n = 3) => 1 - (1 - klemme(t)) ** n;
/** 0 vor a, 1 zwischen b und c, 0 nach d. */
export const huelle = (s: number, a: number, b: number, c: number, d: number) => glatt(a, b, s) * (1 - glatt(c, d, s));
/** Harter Schlag bei `a`, klingt mit Halbwert `h` aus. */
export const schlag = (s: number, a: number, h: number) => (s < a ? 0 : Math.exp((-(s - a) / h) * 0.693));

/** Ein Funke: heller Kern als kurzer Strich in Flugrichtung, dazu etwas Hof. */
export function funke(e: Ebene, [X, Y]: [number, number], [vx, vy]: [number, number], gr: number, f: RGB, k: number): void {
  if (!(k > 0.02) || !(gr > 0.03)) return;
  const x = X - e.r.x, y = Y - e.r.y, l = Math.min(9, 0.8 + Math.hypot(vx, vy) * 0.028) * (0.6 + gr * 0.4), w = Math.atan2(vy, vx), art = { plus: true, form: 1 as const };
  strich(e.b, x, y, w, l + 2.2 * gr, 2.4 * gr, f, k * 0.24, 3, art);
  strich(e.b, x, y, w, l, 0.62 * gr + 0.35, [f[0] * 0.55 + 0.5, f[1] * 0.55 + 0.45, f[2] * 0.55 + 0.4], k, 3, art);
}

export interface Wurf { x: number; y: number; n: number; richtung: number; faecher: number; tempo: number; farben: RGB[]; seed: number; leben?: number; schwer?: number; gr?: number; boden?: number }

/** Funkenwurf aus einem Punkt, `d` Sekunden nach dem Schlag; am Boden hüpfen die Funken einmal. */
export function funkenwurf(e: Ebene, d: number, o: Wurf): void {
  const g = o.schwer ?? 420, boden = o.boden ?? 2, sd = o.seed;
  if (d < 0) return;
  for (let i = 0; i < o.n; i++) {
    const leben = 0.25 + (o.leben ?? 0.8) * hash2(i, 1, sd) ** 1.4, t = d / leben;
    if (t > 1) continue;
    const w = o.richtung + (hash2(i, 2, sd) - 0.5) * o.faecher + (hash2(i, 6, sd) - 0.5) * o.faecher * 0.4, v = o.tempo * (0.25 + 0.9 * hash2(i, 3, sd)), rest = Math.exp(-d * 2.2), weg = (v * (1 - rest)) / 2.2;
    const x = o.x + Math.cos(w) * weg;
    let y = o.y + Math.sin(w) * weg + 0.5 * g * d * d, vy = Math.sin(w) * v * rest + g * d;
    if (y > boden) {
      y = Math.max(boden - 26, boden - (y - boden) * 0.35);
      vy *= -0.3;
    }
    funke(e, [x, y], [Math.cos(w) * v * rest, vy], (o.gr ?? 1) * (0.5 + 0.8 * hash2(i, 4, sd)) * (1 - 0.6 * t), reihe(o.farben, t), (1 - t) ** 0.7 * (0.75 + 0.35 * rausch(d * 22, i, sd)));
  }
}

export interface Aufstieg { n: number; ort: (i: number) => [number, number]; farben: RGB[]; seed: number; leben?: number; steig?: number; wirbel?: number; gr?: number; k?: number }

/** Glimmende Teilchen steigen und verlöschen; `alter(i)` = Lebensphase 0..1 des Teilchens, außerhalb ist es nicht da. */
export function aufstieg(e: Ebene, alter: (i: number) => number, o: Aufstieg): void {
  for (let i = 0; i < o.n; i++) {
    const t = alter(i), leben = o.leben ?? 1;
    if (t <= 0 || t >= 1) continue;
    const [x, y] = o.ort(i), h = (o.steig ?? 60) * (0.5 + hash2(i, 23, o.seed));
    funke(e, [x + (o.wirbel ?? 8) * Math.sin(t * 5 + i) * t, y - h * raus(t, 1.6)], [Math.cos(t * 5 + i) * 20, -h / leben], (o.gr ?? 0.9) * (0.5 + 0.8 * hash2(i, 24, o.seed)), reihe(o.farben, t), (o.k ?? 1) * glatt(0, 0.12, t) * (1 - t) ** 0.9);
  }
}

export interface Ballen { x: number; y: number; r: number; seed: number; farben: RGB[]; deck: number; dreh?: number; flach?: number; hell?: number; fetzen?: number; licht?: [number, number] }

/** Staubballen: gewölbt, zum Licht hin hell, der Rand löst sich in Fetzen auf. */
export function ballen(e: Ebene, o: Ballen): void {
  if (o.deck <= 0.004 || o.r < 1) return;
  const { b } = e, x = o.x - e.r.x, y = o.y - e.r.y, ry = o.r * (o.flach ?? 1), [lx, ly] = o.licht ?? [0.5, -0.8], sd = o.seed;
  const feld = (u: number, v: number) => fbm(u * 2.38 + sd * 9.1 + 40, v * 2.38 + sd * 3.7 + 40 + (o.dreh ?? 0), 4, sd);
  for (let j = Math.max(0, Math.floor(y - ry)); j < Math.min(b.h, y + ry); j++) for (let i = Math.max(0, Math.floor(x - o.r)); i < Math.min(b.w, x + o.r); i++) {
    const u = (i + 0.5 - x) / o.r, v = (j + 0.5 - y) / ry, d = u * u + v * v;
    if (d >= 1) continue;
    const n = feld(u, v), a = klemme((1 - d) * 1.5 - (1 - n) * 1.25 * (o.fetzen ?? 1) + 0.18) * 1.5;
    if (a <= 0.004) continue;
    const c = reihe(o.farben, klemme(0.42 + (u * lx + v * ly) * 0.38 + (n - feld(u + lx * 0.13, v + ly * 0.13)) * 2.3 + (o.hell ?? 0))), al = Math.min(1, a) * o.deck, k = (j * b.w + i) * 4;
    for (let m = 0; m < 3; m++) b.d[k + m] = c[m] * al + b.d[k + m] * (1 - al);
    b.d[k + 3] = al + b.d[k + 3] * (1 - al);
  }
}

export interface Staub { x: number; y: number; n: number; weite: number; gr: number; farben: RGB[]; k: number; seed: number; dauer?: number; wind?: number; hoch?: number }

/** Staubstoß am Boden: Ballen quellen zu den Seiten, werden groß und dünn. `d` = Sekunden seit dem Schlag. */
export function staub(e: Ebene, d: number, o: Staub): void {
  if (d <= 0) return;
  for (let i = 0; i < o.n; i++) {
    const z = (k: number) => hash2(i, k, o.seed), t = d / ((o.dauer ?? 1.1) * (0.6 + 0.6 * z(41)));
    if (t >= 1) continue;
    const v = raus(t, 2.6), x = o.x + ((z(42) * 2 - 1) * 0.8 + (o.wind ?? 0) * (0.4 + 0.6 * z(43))) * o.weite * v, y = o.y - (o.hoch ?? 14) * v * (0.3 + 1.1 * z(44));
    ballen(e, { x, y, r: o.gr * (0.35 + 0.9 * v) * (0.7 + 0.6 * z(45)), farben: o.farben, deck: o.k * glatt(0, 0.08, t) * (1 - t) ** 1.5, seed: o.seed + i, dreh: d * 0.55, flach: 0.68, fetzen: 1 + t * 0.6 });
  }
}

export interface Zungen {
  orte: [number, number][]; h: number; br: number; farben: RGB[]; k: number; seed: number;
  /** Umläufe je Sekunde; mit `umlauf` (Sekunden) rundet jede Zunge so, dass die Schleife aufgeht. */
  takt: number; umlauf?: number; wind?: number; deck?: boolean;
}

/** Flammenzungen: jede wächst im eigenen Takt, löst sich und vergeht. Farben von außen nach innen. */
export function zungen(e: Ebene, s: number, o: Zungen): void {
  if (o.k <= 0.01) return;
  o.orte.forEach((ort, i) => {
    const eigen = o.takt * (0.75 + 0.5 * hash2(i, 32, o.seed)), takt = o.umlauf ? Math.max(1, Math.round(eigen * o.umlauf)) / o.umlauf : eigen, n = s * takt + hash2(i, 31, o.seed), p = n - Math.floor(n);
    const runde = o.umlauf ? Math.floor(n) % Math.round(takt * o.umlauf) : Math.floor(n), h = o.h * (0.45 + 0.85 * hash2(i, runde, o.seed)) * Math.sin(Math.PI * Math.min(1, p * 1.25)) ** 0.8;
    if (h >= 2) zunge(e, ort, { i, h, los: Math.max(0, p - 0.5) * o.h * 0.9, k: (1 - p) ** 0.6 * glatt(0, 0.12, p) * o.k, wiege: p * 9 }, o);
  });
}

function zunge(e: Ebene, [x, y]: [number, number], z: { i: number; h: number; los: number; k: number; wiege: number }, o: Zungen): void {
  const wind = (o.wind ?? 0) * o.h, schlaengeln = (t: number) => Math.sin(t * 4.2 - z.wiege + z.i * 1.7) * o.br * 0.75 * t;
  o.farben.forEach((f, m) => {
    const r = 1 - m / (o.farben.length + 0.6), p = Array.from({ length: 7 }, (_v, q): P3 => {
      const t = q / 6;
      return [x + schlaengeln(t) + wind * t * t, y - z.los - z.h * r * t, o.br * r * (0.85 * Math.sin(Math.PI * (0.22 + 0.78 * t)) ** 0.9 + 0.08)];
    });
    lichtzug(e, p, () => f, (t) => z.k * (1 - 0.38 * t), { seed: o.seed + z.i * 3 + m, trocken: o.deck ? 0.6 : 0.4, borsten: o.deck ? 3 : 2, hart: 0.7, deck: o.deck });
  });
}

/** Erdkrumen, die ein Einschlag hochwirft; `d` = Sekunden danach. */
export function krumen(e: Ebene, d: number, o: { x: number; y: number; n: number; breit: number; tempo: number; seed: number; farben: RGB[] }): void {
  if (d <= 0 || d > 0.75) return;
  for (let i = 0; i < o.n; i++) {
    const z = (k: number) => hash2(i, k, o.seed), w = -1.57 + (z(21) - 0.5) * 2.2, v = o.tempo * (0.4 + 0.6 * z(22)), x = o.x + (z(23) - 0.5) * o.breit + Math.cos(w) * v * d, y = o.y + Math.sin(w) * v * d + 430 * d * d;
    if (y < o.y + 6) strich(e.b, x - e.r.x, y - e.r.y, d * 9 + i, 2.2 + 1.8 * z(24), 1.7, o.farben[1 + (i % 3)], 0.95 * glatt(0.75, 0.5, d), i, { form: 2 });
  }
}

export const mischfarbe = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
