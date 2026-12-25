// Fels und Gelände aus einem Höhenfeld: Neigung zum Licht bestimmt den Ton, die Pinselstriche folgen den Falten.
import { Bild, fbm, klemme, lege, reihe, uebermale, weich, type RGB } from '../../core';
import { flaeche } from './build';
import type { P2, P3, Ton } from './stage';

export interface Feld { x0: number; y0: number; w: number; h: number }
/** `hoehe` in Punkten zum Betrachter hin, `deck` die Form (0..1). `licht` liefert Richtung (x, y, z) und Stärke je Punkt. */
export interface Relief {
  feld: Feld; hoehe: Ton; deck: Ton; farben: RGB[];
  licht: (x: number, y: number) => { r: P3; k: number }[];
  grund?: number; tiefe?: number; korn?: number; strich?: P2; seed?: number;
  /** Zusätzlicher Ton je Punkt (Schichten, Moos im Schatten). */
  ton?: Ton;
}

const einheit = ([x, y, z]: P3): P3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/** Höhen auf dem Feld samt einem Punkt Rand. */
function hoehen(q: Relief): Float32Array {
  const { x0, y0, w, h } = q.feld, f = new Float32Array((w + 2) * (h + 2));
  for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) f[y * (w + 2) + x] = q.hoehe(x + x0 - 1, y + y0 - 1);
  return f;
}

/** Malt das Relief auf `z`. */
export function relief(z: Bild, q: Relief): void {
  const { x0, y0, w, h } = q.feld, f = hoehen(q), n = w + 2, richtung = new Float32Array(w * h), bild = new Bild(w, h), tiefe = q.tiefe ?? 1, sd = q.seed ?? 1;
  bild.fuelle((x, y) => {
    const X = x + x0, Y = y + y0, a = klemme(q.deck(X, Y));
    if (a <= 0) return null;
    const i = (y + 1) * n + x + 1, gx = ((f[i - 1] - f[i + 1]) / 2) * tiefe, gy = ((f[i - n] - f[i + n]) / 2) * tiefe, l = 1 / Math.sqrt(gx * gx + gy * gy + 1);
    richtung[y * w + x] = Math.hypot(gx, gy) < 0.05 ? 1.4 : Math.atan2(gx, -gy);
    let t = q.grund ?? 0.12;
    for (const { r, k } of q.licht(X, Y)) {
      const [lx, ly, lz] = einheit(r);
      t += Math.max(0, (gx * lx + gy * ly + lz) * l) * k;
    }
    t += (fbm(X / 7, Y / 5, 3, sd + 5) - 0.5) * (q.korn ?? 0.14) + (q.ton?.(X, Y) ?? 0);
    return [...reihe(q.farben, t), a] as [number, number, number, number];
  });
  const [l, b] = q.strich ?? [12, 2.4], winkel = (x: number, y: number) => richtung[Math.min(h - 1, y | 0) * w + Math.min(w - 1, x | 0)];
  const grob = uebermale(bild, { abstand: Math.max(4, b * 2.4), l, b, winkel, dreh: 0.3, seed: sd, deck: 0.62, ton: 0.05, sperre: true, var: 0.1, kr: 0.4 });
  lege(z, uebermale(grob, { abstand: Math.max(3.5, b * 2), l: l * 0.55, b: b * 0.45, winkel, dreh: 0.4, seed: sd + 1, deck: 0.5, ton: 0.09, sperre: true, var: 0.12, kr: 0.4 }), x0, y0);
}

/** Gratiges Rauschen 0..1: scharfe Kanten statt runder Hügel. */
export function grat(x: number, y: number, oktaven: number, seed: number): number {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oktaven; i++) {
    s += a * (1 - Math.abs(fbm(x, y, 1, seed + i * 13) * 2 - 1));
    n += a;
    a *= 0.5;
    x = x * 2.03 + 3.1;
    y = y * 2.03 + 1.7;
  }
  return s / n;
}

/** Eine Lichtquelle aus fester Richtung. */
export const richtlicht = (r: P3, k: number) => () => [{ r, k }];

/** Punktlicht: Richtung und Abfall je Stelle; `hoch` = Abstand der Quelle vor der Wand. */
export const punktlicht = (x: number, y: number, hoch: number, weit: number, k: number) => (X: number, Y: number) => {
  const dx = x - X, dy = y - Y, d = Math.hypot(dx, dy);
  return { r: [dx, dy, hoch] as P3, k: k * Math.exp(-((d / weit) ** 1.3)) };
};

/** Steinkörper aus einem Umriss: rund an den Kanten, rau in der Fläche. `licht` wie beim Relief, `rund` = Breite der Kante. */
export function koerper(z: Bild, umriss: P2[], farben: RGB[], licht: Relief['licht'], o: { rund: number; rau: number; seed: number; grund?: number; ton?: Ton; strich?: P2 }): void {
  const xs = umriss.map((p) => p[0]), ys = umriss.map((p) => p[1]), rand = Math.ceil(o.rund * 3 + 4), x0 = Math.floor(Math.min(...xs)) - rand, y0 = Math.floor(Math.min(...ys)) - rand;
  const m = new Bild(Math.ceil(Math.max(...xs)) + rand - x0, Math.ceil(Math.max(...ys)) + rand - y0), sd = o.seed;
  flaeche(m, umriss.map(([x, y]): P2 => [x - x0, y - y0]), () => [1, 1, 1]);
  const weit = weich(m, o.rund), eng = weich(m, Math.max(1, o.rund * 0.3)), an = (b: Bild, x: number, y: number) => b.d[(klemme(y - y0, 0, b.h - 1) * b.w + klemme(x - x0, 0, b.w - 1)) * 4 + 3];
  relief(z, {
    feld: { x0, y0, w: m.w, h: m.h }, farben, licht, deck: (x, y) => an(m, x, y), grund: o.grund ?? 0.08, seed: sd, strich: o.strich ?? [9, 2], korn: 0.16, ton: o.ton,
    hoehe: (x, y) => an(weit, x, y) * o.rund * 2.4 + an(eng, x, y) * o.rund * 0.7 + (grat(x / 34 + sd, y / 58, 3, sd) * 10 + fbm(x / 9 + sd, y / 12, 3, sd + 3) * 5) * o.rau,
  });
}
