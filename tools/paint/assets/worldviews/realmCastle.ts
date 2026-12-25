// Königsburg der Standard-Welt: Bergfried, Türme, Ringmauer mit Torhaus und die Steinbrücke über den Fluss. Grundlinie y = 0 im Burgmaß.
import { Bild, fbm, glatt, klemme, reihe, type RGB } from '../../core';
import { fenster, flaeche, kegel, pinsle, schindeln, turm, wand, wimpel, zinnen, type Bau } from './build';
import { H, W, type P2 } from './stage';

export interface Burg { bau: Bild; hof: Bild }
interface Ort { x: number; y: number }

/** Hintere Reihe: schlanke Türme und der Bergfried mit steilem Dach. */
function kern(b: Bau, { x, y }: Ort): void {
  turm(b, x - 176, 44, y - 214, y);
  kegel(b, x - 176, 58, y - 212, 92);
  turm(b, x + 186, 48, y - 176, y);
  kegel(b, x + 186, 62, y - 174, 86);
  turm(b, x + 66, 62, y - 330, y);
  turm(b, x + 66, 70, y - 318, y - 296, 6);
  kegel(b, x + 66, 78, y - 330, 128);
  turm(b, x + 28, 26, y - 372, y - 200);
  kegel(b, x + 28, 36, y - 370, 66);
  turm(b, x - 58, 50, y - 282, y);
  kegel(b, x - 58, 66, y - 280, 104);
  const links = x - 112, rechts = x + 118, oben = y - 214;
  schindeln(b, [[links + 34, oben - 62], [rechts - 40, oben - 62], [rechts - 6, oben + 6], [links + 6, oben + 6]], 0.14, 6);
  wand(b, [[links, oben], [x + 34, oben], [x + 34, y], [links, y]], -0.04, (_X, Y) => -0.1 * glatt(y - 120, y, Y));
  wand(b, [[x + 34, oben], [rechts, oben], [rechts, y], [x + 34, y]], 0.26, (_X, Y) => -0.12 * glatt(y - 130, y, Y));
  zinnen(b, links, x + 34, oben, 9, 0);
  zinnen(b, x + 34, rechts, oben, 9, 0.28);
  for (const q of [links + 2, rechts - 2]) {
    turm(b, q, 26, oben - 22, oben + 46, 5);
    kegel(b, q, 34, oben - 28, 46);
  }
}

/** Fenster des Kerns, in warmem Licht. */
function lichter(b: Bau, { x, y }: Ort): void {
  const f: [number, number, number, number, number][] = [
    [-80, 172, 8, 17, 1], [-52, 172, 8, 17, 1], [-24, 172, 8, 17, 0], [6, 172, 8, 17, 1], [-66, 128, 9, 20, 1], [-14, 128, 9, 20, 1], [62, 176, 9, 20, 1], [92, 176, 9, 20, 1], [76, 126, 9, 20, 0],
    [66, 284, 8, 18, 1], [58, 246, 6, 13, 0], [28, 346, 5, 11, 1], [-58, 256, 7, 15, 1], [-176, 186, 6, 14, 1], [186, 148, 6, 14, 1], [-176, 142, 5, 12, 0],
  ];
  for (const [u, v, w, h, an] of f) fenster(b, x + u, y - v, w, h, an);
}

/** Häuser und Kapelle zwischen Kern und Ringmauer. */
function hof(b: Bau, { x, y }: Ort): void {
  const haus = (u: number, v: number, w: number, h: number, dach: number, hell: number) => {
    wand(b, [[x + u, y - v - h], [x + u + w, y - v - h], [x + u + w, y], [x + u, y]], hell);
    schindeln(b, [[x + u + w * 0.12, y - v - h - dach], [x + u + w * 0.88, y - v - h - dach], [x + u + w + 5, y - v - h + 3], [x + u - 5, y - v - h + 3]], hell * 0.7, 5);
    fenster(b, x + u + w * 0.3, y - v - h * 0.45, 5, 11);
    fenster(b, x + u + w * 0.7, y - v - h * 0.45, 5, 11);
  };
  haus(-212, 78, 74, 34, 34, 0.05);
  haus(118, 74, 60, 36, 30, 0.18);
  haus(-128, 70, 60, 26, 26, 0.08);
  turm(b, x + 206, 24, y - 132, y);
  kegel(b, x + 206, 32, y - 130, 50);
}

/** Ringmauer mit Ecktürmen; das Torhaus steht rechts der Mitte über der Brücke. */
function ring(b: Bau, { x, y }: Ort): void {
  const dunkel = (_X: number, Y: number) => -0.08 * glatt(y - 40, y + 36, Y);
  wand(b, [[x - 262, y - 74], [x + 74, y - 74], [x + 74, y + 60], [x - 262, y + 60]], 0.03, dunkel);
  zinnen(b, x - 256, x + 74, y - 74, 8, 0.05);
  wand(b, [[x + 74, y - 74], [x + 276, y - 66], [x + 276, y + 60], [x + 74, y + 60]], 0.2, dunkel);
  zinnen(b, x + 74, x + 268, y - 70, 8, 0.22);
  for (const [u, w, o] of [[-262, 74, 112], [-96, 50, 92], [278, 72, 116]]) turm(b, x + u, w, y - o, y + 66, 7.5);
  kegel(b, x - 262, 80, y - 122, 74);
  kegel(b, x + 278, 78, y - 126, 72);
  for (const u of [100, 172]) turm(b, x + u, 46, y - 118, y + 70, 6.5);
  wand(b, [[x + 116, y - 96], [x + 156, y - 96], [x + 156, y + 60], [x + 116, y + 60]], 0.14);
  zinnen(b, x + 118, x + 154, y - 96, 6.5, 0.2);
  tor(b, x + 136, y + 24);
  for (const [u, v] of [[-262, 70], [-96, 54], [278, 72], [100, 78], [172, 78], [100, 30], [172, 30]]) fenster(b, x + u, y - v, 5, 14, u === -96 ? 0 : 1);
}

/** Torbogen mit Fallgatter und Licht dahinter. */
function tor(b: Bau, x: number, y: number): void {
  const bogen = (w: number, h: number): P2[] => [[x - w, y], ...Array.from({ length: 13 }, (_v, i): P2 => [x - Math.cos((i / 12) * Math.PI) * w, y - h - Math.sin((i / 12) * Math.PI) * w * 1.1]), [x + w, y]];
  flaeche(b.z, bogen(19, 44), () => reihe(b.stein, 0.62));
  flaeche(b.z, bogen(15, 42), (X, Y) => {
    const stab = Math.min(Math.abs(((X - x + 60) % 6) - 3), Math.abs((Y % 7) - 3.5)) > 2.1 && Y < y - 30;
    return stab ? reihe(b.stein, 0.02) : reihe([[0.3, 0.14, 0.05], [0.85, 0.46, 0.14], [1.15, 0.8, 0.4]], glatt(y - 62, y, Y) * 0.9);
  });
}

/** Bögen der Brücke von x0 nach x1, Fahrbahn auf Höhe `y0` → `y1`, Pfeiler bis `fuss`. */
export function bruecke(b: Bau, [x0, y0]: P2, [x1, y1]: P2, n: number, fuss: number): void {
  const w = (x1 - x0) / n, bahn = (x: number) => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 16;
  const p: P2[] = [];
  for (let i = 0; i <= 40; i++) p.push([x0 + ((x1 - x0) * i) / 40, bahn(x0 + ((x1 - x0) * i) / 40)]);
  for (let k = n - 1; k >= 0; k--) {
    const m = x0 + (k + 0.5) * w, r = w * 0.37, kopf = bahn(m) + 22;
    p.push([m + w / 2, fuss], [m + r, fuss]);
    for (let i = 0; i <= 14; i++) p.push([m + Math.cos((i / 14) * Math.PI) * r, kopf + r * 0.92 - Math.sin((i / 14) * Math.PI) * r * 0.92]);
    p.push([m - r, fuss], [m - w / 2, fuss]);
  }
  wand(b, p, 0.08, (x, y) => 0.1 * glatt(26, 8, y - bahn(x)) - 0.16 * glatt(24, 90, y - bahn(x)));
  for (let k = 0; k <= n; k++) {
    const x = x0 + k * w;
    if (k > 0 && k < n) turm(b, x, w * 0.2, bahn(x) + 6, fuss);
  }
  const br: P2[] = [];
  for (let i = 0; i <= 40; i++) br.push([x0 + ((x1 - x0) * i) / 40, bahn(x0 + ((x1 - x0) * i) / 40) - 11]);
  for (let i = 40; i >= 0; i--) br.push([x0 + ((x1 - x0) * i) / 40, bahn(x0 + ((x1 - x0) * i) / 40) + 3]);
  wand(b, br, 0.24);
  for (let k = 0; k < n * 4; k++) { const x = x0 + ((k + 0.5) / (n * 4)) * (x1 - x0); wand(b, [[x - 4, bahn(x) - 17], [x + 4, bahn(x) - 17], [x + 4, bahn(x) - 9], [x - 4, bahn(x) - 9]], 0.3); }
}

/** Ganze Burg mit Grundlinie (x, y); `hof` sammelt das Licht der Fenster. */
export function koenigsburg(x: number, y: number, farben: { stein: RGB[]; dach: RGB[]; tuch: RGB[]; fenster: RGB }, lx: number, unten: (b: Bau) => void): Burg {
  const z = new Bild(W, H), licht = new Bild(W, H), b: Bau = { z, stein: farben.stein, dach: farben.dach, lx, bw: 9, bh: 5.4, seed: 12, fenster: farben.fenster, hof: licht, grund: 0.2 }, o = { x, y };
  unten(b);
  kern(b, o);
  lichter(b, o);
  hof(b, o);
  ring(b, o);
  for (const [u, v, h, l] of [[66, 458, 34, 40], [-58, 384, 28, 32], [-262, 196, 26, 28], [278, 198, 26, 28]]) wimpel(z, x + u, y - v + 4, h, l, 1, farben.tuch, reihe(farben.stein, 0.1));
  const g = pinsle(z, [x - 330, y - 500, Math.min(W, x + 720), y + 190], 0.42);
  // Luft zwischen den Türmen: Hinteres steht etwas im Dunst, der Fuß der Mauern im Schatten des Hangs
  for (let i = 0; i < g.d.length; i += 4) {
    const Y = (i / 4 / W) | 0, X = (i / 4) % W, k = 1 - 0.16 * glatt(y - 60, y + 60, Y) * klemme(fbm(X / 40, Y / 30, 2, 4) * 1.6);
    if (g.d[i + 3] > 0) for (let c = 0; c < 3; c++) g.d[i + c] *= k;
  }
  return { bau: g, hof: licht };
}
