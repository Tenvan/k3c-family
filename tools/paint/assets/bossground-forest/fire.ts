// Das große Feuer vor dem Tipi: Scheiterhaufen mit Glutbett im Steinkranz, dazu die Flammen und der Rauch als Filme.
import { fbm, glatt, glied, hex, klemme, kurve, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { feuerfilm, rauchfilm } from '../bossground/film';
import { kopf, roehre } from '../bossground/skulls';
import { gestein, toene } from '../depths/common';
import { feuerton } from '../shared/build/flames';
import { maserung } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { brocken } from '../things/rock';

const RUSS = hex('#1f1614');
const FELD = toene('#85807a', '#4e4b4c', '#b5aea2'), FELD_WARM = toene('#8d7c6a', '#54473e', '#bba78e');

/** Halber Kranz aus Feldsteinen, zum Feuer hin verrußt; `vorn` liegt tiefer und größer. */
function kranz(b: Bau, vorn: boolean): void {
  const r = zufall(vorn ? 5 : 15), n = vorn ? 10 : 9;
  for (let i = 0; i < n; i++) {
    const w = (i + 0.5 + (r() - 0.5) * 0.5) / n, x = -98 + w * 196, s = (vorn ? 21 : 18) + r() * 15, h = s * (0.62 + r() * 0.35), y = vorn ? 6 + Math.sin(w * Math.PI) * 11 : -3 - Math.sin(w * Math.PI) * 9, f = gestein(i * 3 + (vorn ? 40 : 70), i % 3 ? FELD : FELD_WARM);
    brocken(b, { x, y, b: s * 1.25, h, n: 11, seed: i * 5 + (vorn ? 2 : 90), f: (X, Y) => mix3(f(X, Y), RUSS, vorn ? 0.6 * glatt(y - h * 0.5, y - h, Y) : 0.6) });
  }
}

/** Verkohltes Scheit mit glühenden Rissen. */
function scheit(b: Bau, [x0, y0]: [number, number], [x1, y1]: [number, number], d: number, seed: number): void {
  const w = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(w), s = Math.sin(w), l = Math.hypot(x1 - x0, y1 - y0), holz = maserung(seed);
  const laengs = (x: number, y: number) => ((x - x0) * c + (y - y0) * s) / l;
  b.form(glied([[x0, y0, d], [(x0 + x1) / 2 + s * 2, (y0 + y1) / 2, d * 1.04], [x1, y1, d * 0.7]]), { f: (x, y) => mix3(holz((y - y0) * c - (x - x0) * s, (x - x0) * c + (y - y0) * s), RUSS, 0.25 + 0.72 * glatt(0.15, 0.62, laengs(x, y))), rund: d * 0.8, ao: 0.6, aoR: d, win: w });
  b.leuchte((x, y) => {
    const u = laengs(x, y), k = glatt(0.57, 0.7, fbm((x - y) / 4 + seed, (x + y) / 3, 3, seed)) * glatt(0.15, 0.6, u) * 0.8, f = feuerton(0.3 + 0.42 * k);
    return [f[0] * k, f[1] * k, f[2] * k];
  });
}

export function feuerstelle(): Ebenen {
  const b = new Bau(240, 150, 22);
  kranz(b, false);
  b.form(kurve([[-88, 0], [-60, -14], [0, -20], [60, -14], [88, 0], [50, 12], [-50, 12]]), { f: (x, y) => mix3(RUSS, hex('#7a706a'), klemme(fbm(x / 9, y / 5, 3, 2) * 1.6 - 0.5)), rund: 7, ao: 0.3 });
  b.leuchte((x, y) => { const k = klemme(fbm(x / 7, y / 4, 3, 6) * 2.7 - 0.95) * glatt(86, 20, Math.abs(x)), f = feuerton(0.28 + 0.5 * k); return [f[0] * k, f[1] * k, f[2] * k]; });
  const scheite: [[number, number], [number, number], number][] = [[[-56, -6], [16, -112], 8.5], [[60, -6], [-12, -118], 9], [[-22, -10], [6, -124], 8], [[30, -8], [-4, -104], 7.5], [[-78, 2], [28, -72], 9.5], [[80, 3], [-26, -78], 9.5], [[-92, -4], [34, -18], 9], [[92, 0], [-20, -26], 8.5], [[-34, 8], [44, -34], 8]];
  scheite.forEach(([a, e, d], i) => scheit(b, a, e, d, i * 7 + 3));
  kranz(b, true);
  roehre(b, [-112, 8], [-88, 13], 2.6, 7);
  kopf(b, { x: 107, y: -10, s: 0.72, w: 0.18, seed: 8 });
  b.licht(0, -46, 150, 0.95, 'feuer');
  return b.fertig();
}

export const feuer: Stueck = feuerfilm('bossplatz/forest-feuer', { breit: 5.6, hoch: 8.2, flammen: [{ x: -0.75, h: 3.0, b: 0.62, zungen: 7, seed: 21 }, { x: 0.8, h: 2.7, b: 0.6, zungen: 7, seed: 34 }, { x: 0, h: 4.6, b: 1.12, zungen: 10, seed: 3 }], funken: { h: 7, b: 2.2, n: 46 } });

export const rauch: Stueck = rauchfilm('bossplatz/forest-rauch', { breit: 6, hoch: 6.5, ballen: 9, farbe: hex('#8d8786'), hell: hex('#e2d6c8'), deck: 0.62, seed: 5 });
