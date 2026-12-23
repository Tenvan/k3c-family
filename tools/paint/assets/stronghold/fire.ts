// Flammen als eigene Filme: großes Lagerfeuer und kleine Fackelflamme. Alles Leuchtende steht im Glutbild, im Farbbild liegt nur Ruß.
import { Bild, skaliere, type Ebenen, type Stueck } from '../../core';
import { flamme, funken, kohlenglut, russ, type Feuer } from '../shared/build/flames';

/** Gemalt wird doppelt so groß und dann verkleinert, damit die Pinselkanten weich stehen. */
const FEIN = 2;

interface Brand { w: number; h: number; fuss: [number, number]; feuer: Omit<Feuer, 'x' | 'y'>; funken: { h: number; b: number; n: number }; kohle?: { b: number; h: number; n: number } }

const LAGERFEUER: Brand = { w: 120, h: 210, fuss: [58, 190], feuer: { h: 60, b: 20, seed: 3, zungen: 10 }, funken: { h: 170, b: 44, n: 22 }, kohle: { b: 24, h: 9, n: 46 } };
const FACKEL: Brand = { w: 60, h: 90, fuss: [28, 78], feuer: { h: 27, b: 5.6, seed: 5, zungen: 5 }, funken: { h: 60, b: 14, n: 5 } };

/** Flache Normalen in der Deckung des Rußes: Er fängt kein gerichtetes Licht. */
function flach(farbe: Bild): Bild {
  const z = new Bild(farbe.w, farbe.h);
  for (let i = 0; i < z.d.length; i += 4) {
    const a = farbe.d[i + 3];
    [z.d[i], z.d[i + 1], z.d[i + 2], z.d[i + 3]] = [0.5 * a, 0.5 * a, 0.3 * a, a];
  }
  return z;
}

function brenne(b: Brand, t: number): Ebenen {
  const g = new Bild(b.w * FEIN, b.h * FEIN), [x, y] = [b.fuss[0] * FEIN, b.fuss[1] * FEIN], f: Feuer = { ...b.feuer, x, y, h: b.feuer.h * FEIN, b: b.feuer.b * FEIN };
  if (b.kohle) kohlenglut(g, { x, y: y - 2 * FEIN, b: b.kohle.b * FEIN, h: b.kohle.h * FEIN, n: b.kohle.n, seed: 9 }, t);
  flamme(g, f, t);
  funken(g, { x, y: y - f.h * 0.6, h: b.funken.h * FEIN, b: b.funken.b * FEIN, n: b.funken.n, seed: 4, dick: FEIN }, t);
  const glut = skaliere(g, b.w, b.h), farbe = russ(glut, Math.max(2, b.feuer.b * 0.22));
  return { farbe, normal: flach(farbe), glut, fx: b.fuss[0], fy: b.fuss[1] };
}

export const feuer: Stueck = {
  id: 'gebaeude-paper/feuer',
  bewegungen: {
    idle: { frames: 16, fps: 12, punkte: () => ({ flamme: [0, -0.6] }), male: (i, n) => brenne(LAGERFEUER, i / n) },
    klein: { frames: 12, fps: 12, punkte: () => ({ flamme: [0, -0.25] }), male: (i, n) => brenne(FACKEL, i / n) },
  },
};
