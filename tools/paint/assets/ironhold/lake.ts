// Der Lavasee hinter der Halle: zwei Bahnen in verschiedener Tiefe, je mit einer zweiten Lage treibender Kruste; dazu Glutdunst darüber.
import { Bild, glatt, klemme, mix, ringfbm, strich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { BREITE, glut, HALB, ruhend } from './common';

interface Bahn { y0: number; y1: number; seed: number; hell: number; S: number; zahl: number }

/** Striche und Rauschen laufen um: Was über den Rand ragt, kommt auf der anderen Seite noch einmal. */
function umlaufend(z: Bild, x: number, l: number, male: (x: number) => void): void {
  male(x);
  if (x < l) male(x + z.w);
  if (x > z.w - l) male(x - z.w);
}

/** Glühende Fläche mit Krustenfeldern; nach vorn werden die Striche länger. */
function see(q: Bahn): Ebenen {
  const w = BREITE * q.S, h = Math.ceil((q.y1 - q.y0) * q.S), z = new Bild(w, h), r = zufall(q.seed), hell = (x: number) => q.hell + (ringfbm(x, 3, w, 300 * q.S, 4, 2, q.seed + 7) - 0.5) * 0.5;
  z.fuelle((x, y) => {
    const t = y / h, n = ringfbm(x, y, w, (30 + 90 * t) * q.S, (2 + 4 * t) * q.S, 3, q.seed);
    return [...glut(hell(x) * (1.02 - 0.35 * t) + (n - 0.5) * 0.7), klemme((y + 0.5) / 2)];
  });
  for (let i = 0; i < q.zahl; i++) {
    const t = r() ** 1.2, y = 1 + t * h, x = r() * w, kruste = ringfbm(x, y, w, (44 + 60 * t) * q.S, (3.5 + 5 * t) * q.S, 2, q.seed + 5) > 0.55, l = (6 + 30 * t) * (0.5 + r()) * q.S, b = (0.6 + 1.7 * t * r()) * Math.sqrt(q.S), f = glut(kruste ? 0.1 + r() * 0.2 : hell(x) * (0.85 + r() * 0.4) - 0.2 * t);
    umlaufend(z, x, l * 1.5, (X) => strich(z, X, y, 0, l, b, f, kruste ? 0.75 : 0.6, i, { form: 1, sperre: true }));
  }
  return { farbe: z, fx: 0, fy: 0 };
}

/** Treibende Schollen und Glanzstriche auf durchsichtigem Grund: gleitet mit eigenem Tempo über die Fläche. */
function kruste(q: Bahn): Ebenen {
  const w = BREITE * q.S, h = Math.ceil((q.y1 - q.y0) * q.S), z = new Bild(w, h), r = zufall(q.seed + 50);
  for (let i = 0; i < q.zahl / 3; i++) {
    const t = r(), y = 2 + t * (h - 4), x = r() * w, dunkel = r() < 0.55, l = (8 + 34 * t) * (0.4 + r()) * q.S, b = (0.6 + 2 * t * r()) * Math.sqrt(q.S), f = glut(dunkel ? 0.08 + r() * 0.16 : 0.7 + r() * 0.25);
    if (ringfbm(x, y, w, 120 * q.S, 9 * q.S, 2, q.seed + 3) < 0.5) continue;
    umlaufend(z, x, l * 1.5, (X) => strich(z, X, y, 0, l, b, f, dunkel ? 0.7 : 0.5, i, { form: 1 }));
  }
  return { farbe: z, fx: 0, fy: 0 };
}

/** Glutdunst über dem See: warm am Spiegel, nach oben vergehend, in weichen Falten. */
function glutdunst(): Ebenen {
  const S = 0.5, w = BREITE * S, h = 120, f: RGB = [0.96, 0.5, 0.2];
  const z = new Bild(w, h).fuelle((x, y) => {
    const t = y / h, n = ringfbm(x, y, w, 92, 18, 4, 5), a = glatt(0, 0.8, t) * glatt(1, 0.9, t) * mix(0.25, 1, glatt(0.3, 0.7, n)) * 0.62;
    return a > 0.004 ? [f[0], mix(f[1] * 0.8, f[1], t), mix(f[2] * 0.8, f[2], t), a] : null;
  });
  return { farbe: z, fx: 0, fy: h - 16 };
}

const FERN: Bahn = { y0: 553, y1: 590, seed: 9, hell: 0.5, S: 1, zahl: 5200 }, NAH: Bahn = { y0: 576, y1: 612, seed: 19, hell: 0.42, S: 1, zahl: 4200 };
const ring = { ring: true };
export const lavasee: Stueck[] = [
  ruhend('see-fern', () => see(FERN), ring), ruhend('see-nah', () => see(NAH), ring), ruhend('see-kruste', () => kruste({ ...FERN, S: 0.5 }), { ring: true, masstab: HALB }),
  ruhend('glutdunst', glutdunst, { ring: true, masstab: HALB }),
];
