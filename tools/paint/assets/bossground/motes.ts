// Schwebende Lichtpunkte als Schleife: Sporen, Glutfunken und Kristallstaub. Jeder Punkt vergeht vor der Naht und taucht an ihr neu auf.
import { Bild, glatt, hash2, mix3, skaliere, strich, type Ebenen, type RGB, type Stueck } from '../../core';

/** Maße in Units: Feld `breit` × `hoch` über dem Fußpunkt; `steigen` Weg nach oben je Leben, `treiben` zur Seite. */
export interface Schwarm { breit: number; hoch: number; n: number; seed: number; kern: RGB; hof: RGB; r: number; steigen: number; treiben: number; spitz?: boolean }
const DICHTE = 24, FEIN = 2;

function schwebe(o: Schwarm, t: number): Ebenen {
  const w = Math.round(o.breit * DICHTE), h = Math.round(o.hoch * DICHTE), g = new Bild(w * FEIN, h * FEIN), k = DICHTE * FEIN;
  for (let i = 0; i < o.n; i++) {
    const p = (t + hash2(i, o.seed)) % 1, gross = 0.45 + 0.75 * hash2(i, o.seed + 1) ** 2, a = glatt(0, 0.25, p) * glatt(1, 0.55, p);
    const x = (0.08 + 0.84 * hash2(i, o.seed + 2)) * o.breit + (Math.sin(p * 5 + i) * 0.16 + (p - 0.5)) * o.treiben, y = (0.1 + 0.82 * hash2(i, o.seed + 3)) * o.hoch - (p - 0.5) * o.steigen, r = o.r * gross;
    for (let j = 0; j < 4; j++) strich(g, x * k, y * k, 0, r * k * (3.4 - j * 0.8), r * k * (3.4 - j * 0.8), o.hof, a * 0.1 * (j + 1), i, { form: 2, plus: true, var: 0 });
    const win = o.spitz ? hash2(i, o.seed + 4) * 3 + p * 1.5 : 0;
    strich(g, x * k, y * k, win, r * k * (o.spitz ? 2.1 : 1), r * k * (o.spitz ? 0.7 : 1), mix3(o.hof, o.kern, 0.6 + 0.4 * gross), a, i, { form: o.spitz ? 1 : 2, plus: true, var: 0 });
  }
  const glut = skaliere(g, w, h), farbe = new Bild(w, h);
  // Ein Hauch Deckung in der Mitte hält das Blatt als Farbbild gültig
  farbe.punkt(w >> 1, h - 2, [0, 0, 0], 0.02);
  return { farbe, normal: undefined, glut, fx: w / 2, fy: h };
}

export const schwarmfilm = (id: string, o: Schwarm, frames = 12, fps = 5): Stueck => ({ id, masstab: DICHTE, bewegungen: { idle: { frames, fps, male: (i, n) => schwebe(o, i / n) } } });
