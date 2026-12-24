// Teilchen der Feuerzauber, alle ohne Zustand als Funktion der Zeit seit dem Ereignis: Funken, Glutbrocken, Erdschollen, Glutnest, Lichthauch.
// Orte in Bildpunkten des Malblatts; `boden` ist dort die Höhe der Gehlinie.
import { glatt, klemme, mix, rausch, reihe, strich, type Bild, type RGB } from '../../core';
import { glut, RAUCH } from './fireBrush';
import { TAU, wurf } from './sheet';

const ERDE: RGB[] = [[0.03, 0.03, 0.04], [0.09, 0.075, 0.07], [0.2, 0.145, 0.11]];

export interface Garbe {
  x: number; y: number; n: number; tempo: number; dauer: number; seed: number; boden: number;
  /** Winkelbereich, 0 = rechts, −π/2 = oben. */
  von?: number; bis?: number; schwer?: number; dick?: number; breit?: number; hoch?: number; wind?: number;
}

/** Feine Funken in Flugrichtung, mit Luftwiderstand, Schwere und Flattern; am Boden bleiben sie liegen und verglühen. */
export function funken(z: Bild, s: number, o: Garbe): void {
  const g = o.schwer ?? 260, dick = o.dick ?? 1, luft = 2.6;
  for (let i = 0; i < o.n; i++) {
    const id = o.seed * 977 + i, leben = o.dauer * (0.3 + 0.7 * wurf(id, 1));
    if (s <= 0 || s >= leben) continue;
    const w = mix(o.von ?? -Math.PI, o.bis ?? 0, wurf(id, 2)), v = o.tempo * (0.2 + 0.8 * wurf(id, 3) ** 1.6), e = (1 - Math.exp(-luft * s)) / luft, p = s / leben, wind = o.wind ?? 0;
    const vx = Math.cos(w) * v * Math.exp(-luft * s) + wind, vy = Math.sin(w) * v * Math.exp(-luft * s) + g * s * 0.5;
    const x = o.x + (wurf(id, 9) - 0.5) * (o.breit ?? 0) + Math.cos(w) * v * e + Math.sin(s * (5 + 6 * wurf(id, 5)) + id) * 11 * s + wind * s;
    const frei = o.y + (wurf(id, 10) - 0.5) * (o.hoch ?? 0) + Math.sin(w) * v * e + g * s * s * 0.25, grund = o.boden - wurf(id, 6) * 10, liegt = frei > grund && vy > 0;
    const flimmern = 0.75 + 0.35 * Math.sin(s * 34 + id * 2.1), lang = (liegt ? 1.1 : Math.hypot(vx, vy) * 0.017 + 1.3) * dick;
    strich(z, x, Math.min(grund, frei), liegt ? wurf(id, 8) * 3 : Math.atan2(vy, vx), lang, (0.5 + 0.6 * wurf(id, 7) ** 2) * (1 - p * 0.45) * dick, glut((1.05 - p * 0.68) * flimmern), (1 - p) ** 0.45, id, { form: 1, var: 0 });
  }
}

export interface Brocken { x: number; y: number; n: number; tempo: number; gross: number; seed: number; boden: number; von?: number; bis?: number; schwer?: number; lang?: number }

/** Der glühende Brocken selbst, solange er fliegt. */
function brockenkopf(z: Bild, [x, y]: [number, number], winkel: number, gr: number, hitze: number, id: number): void {
  strich(z, x, y, winkel + 0.5, gr * 1.15, gr * 0.85, glut(hitze * 0.72), 1, id, { trocken: 0.3 });
  strich(z, x, y, winkel - 0.6, gr * 0.75, gr * 0.5, glut(hitze + 0.05), 1, id + 5, { trocken: 0.4 });
}

/** Funken nach dem Aufschlag, `nach` Sekunden später. */
function zerstieben(z: Bild, [x, y]: [number, number], nach: number, aus: number, id: number): void {
  for (let q = 0; q < 5; q++) strich(z, x + (wurf(id, 30 + q) - 0.5) * 132 * nach, y - 40 * nach * wurf(id, 40 + q), -1.2, 2.4 * aus, 0.7, glut(0.9 * aus), aus, id + q, { form: 1 });
}

/** Fliegende Glutbrocken mit Feuerschweif, jeder auf eigener Wurfbahn; am Boden zerstieben sie. */
export function glutbrocken(z: Bild, s: number, o: Brocken): void {
  const g = o.schwer ?? 780, schweif = o.lang ?? 0.2;
  for (let i = 0; i < o.n; i++) {
    const id = o.seed * 71 + i, w = mix(o.von ?? -2.75, o.bis ?? -0.4, (i + 0.15 + 0.7 * wurf(id, 1)) / o.n), v = o.tempo * (0.55 + 0.55 * wurf(id, 2)), vx = Math.cos(w) * v, vy = Math.sin(w) * v;
    const land = (-vy + Math.sqrt(vy * vy + 2 * g * (o.boden - o.y))) / g, gr = o.gross * (0.55 + 0.75 * wurf(id, 3)), nach = s - land, aus = nach > 0 ? 1 - nach / 0.35 : 1;
    if (s <= 0.02 || aus <= 0) continue;
    const ort = (t: number): [number, number] => { const q = klemme(t, 0, land); return [o.x + vx * q, o.y + vy * q + (g * q * q) / 2]; };
    const winkel = (t: number) => Math.atan2(vy + g * t, vx), hitze = 1.05 - (0.42 * Math.min(s, land)) / land;
    const N = Math.round(klemme((Math.hypot(vx, vy + g * Math.min(s, land)) * schweif) / (gr * 2.1), 14, 46));
    for (let j = N; j > 0; j--) {
      const t = s - ((j * schweif) / N) * 1.15, q = j / (N + 1), [X, Y] = ort(t), wi = winkel(t);
      if (t < 0.045 || t > land) continue;
      const ab = (wurf(id, 50 + j) - 0.5) * gr * (0.6 + 3.2 * q) + Math.sin(s * 26 + j * 0.9 + id) * gr * q, x = X - Math.sin(wi) * ab, y = Y + Math.cos(wi) * ab - 26 * q * schweif * (0.5 + wurf(id, 70 + j)), dreh = wurf(id, 60 + j) - 0.5;
      if (q > 0.55) strich(z, x, y - 3, wi + dreh, gr * 1.8, gr * 0.9, RAUCH[1], 0.28 * (1 - q) * aus, id + j, { trocken: 0.8 });
      strich(z, x, y, wi + Math.PI + dreh * 0.7, gr * (2.6 - 1.7 * q), gr * (0.95 - 0.7 * q) * (0.6 + 0.8 * wurf(id, 80 + j)), glut(hitze * (1.02 - 0.85 * q)), (1 - q) ** 0.6 * aus, id + j, { form: j % 3 ? 2 : 0, trocken: 0.6 });
    }
    if (nach < 0) brockenkopf(z, ort(s), winkel(s), gr, hitze, id);
    else zerstieben(z, ort(s), nach, aus, id);
  }
}

/** Erdschollen: dunkel, kantig, hochgerissen; sie fallen schwer zurück und verschwinden `weg` Sekunden später im Gras. */
export function schollen(z: Bild, s: number, o: { x: number; y: number; n: number; tempo: number; gross: number; seed: number; weg: number }): void {
  const g = 950;
  for (let i = 0; i < o.n; i++) {
    const id = o.seed * 613 + i, w = -Math.PI / 2 + (wurf(id, 1) - 0.5) * 2.2, v = o.tempo * (0.4 + 0.6 * wurf(id, 2)), vx = Math.cos(w) * v * 0.85, vy = Math.sin(w) * v, land = (-2 * vy) / g, t = Math.min(s, land);
    const a = s > land ? 1 - glatt(land + o.weg * 0.4, land + o.weg, s) : 1;
    if (s <= 0 || a <= 0.01) continue;
    const x = o.x + vx * t, y = o.y + vy * t + (g * t * t) / 2 + (s > land ? 2 + 5 * wurf(id, 5) : 0), r = o.gross * (0.3 + 0.7 * wurf(id, 3) ** 1.7), dreh = id + t * 9 * (wurf(id, 4) - 0.5);
    for (let q = 0; q < 4; q++) strich(z, x + (wurf(id, 10 + q) - 0.5) * r * 0.9, y + (wurf(id, 20 + q) - 0.5) * r * 0.7, dreh + q * 1.1, r * (0.95 - q * 0.14), r * 0.48, reihe(ERDE, 0.15 + q * 0.25), a, id + q, { var: 0.3, trocken: 0.25 });
  }
}

/** Glimmendes Gras: kleine Glutstriche am Boden, die von außen nach innen verlöschen. */
export function glutnest(z: Bild, s: number, o: { x: number; y: number; breit: number; dauer: number; n: number; seed: number }): void {
  for (let i = 0; i < o.n; i++) {
    const id = o.seed * 557 + i, u = wurf(id, 1) + wurf(id, 2) + wurf(id, 3) - 1.5, leben = o.dauer * (0.35 + 0.65 * wurf(id, 4)) * (1.1 - 0.45 * Math.abs(u)), p = s / leben;
    if (p >= 1 || s < Math.abs(u) * 0.2) continue;
    const v = (1 - p) ** 0.6 * (0.55 + 0.45 * rausch(s * 3.5 + id, 3, 1));
    strich(z, o.x + u * o.breit * 0.9, o.y + 13 * (wurf(id, 5) - 0.55), (wurf(id, 7) - 0.5) * 2.2, 1.4 + 3.6 * wurf(id, 6) ** 2, 0.55 + 0.9 * wurf(id, 8), glut(0.24 + 0.62 * v), Math.min(1, 1.5 * (1 - p)), id, { trocken: 0.8 });
  }
}

/** Lichthauch: gemalter Dunst statt glattem Verlauf, vom Rauschen zerfressen; addiert auf die Glut. `phase` 0..1 läuft in Schleifen einmal um. */
export function hauch(z: Bild, x: number, y: number, [rx, ry]: [number, number], f: RGB, k: number, phase: number): void {
  if (k <= 0.003) return;
  const kx = Math.cos(phase * TAU) * 0.8, ky = Math.sin(phase * TAU) * 0.8;
  for (let Y = Math.max(0, Math.floor(y - ry)); Y < Math.min(z.h, y + ry); Y++) for (let X = Math.max(0, Math.floor(x - rx)); X < Math.min(z.w, x + rx); X++) {
    const u = (X - x) / rx, v = (Y - y) / ry, q = u * u + v * v;
    if (q >= 1) continue;
    const n = 0.5 + 0.75 * rausch(u * 3.4 + kx + 9, v * 3.4 + ky + 9, 5) * (0.5 + rausch(X / 38 - ky, Y / 22 + kx, 6)), a = (1 - q) ** 2.6 * n * k, i = (Y * z.w + X) * 4;
    for (let c = 0; c < 3; c++) z.d[i + c] += f[c] * a;
  }
}
