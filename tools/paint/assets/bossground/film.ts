// Schleifen der Plätze: Feuer und Rauch als eigene Filme in kleinerem Maßstab, damit zwölf Bilder in das Budget passen.
import { Bild, glatt, hash2, klemme, skaliere, strich, type Bewegung, type Ebenen, type RGB, type Stueck } from '../../core';
import { flamme, funken, kreis, russ, type Feuer } from '../shared/build/flames';

/** Bildpunkte je Unit der Filme. */
export const FILMDICHTE = 30;
/** Gemalt wird doppelt so groß und dann verkleinert. */
const FEIN = 2;

/** Normalen ohne Neigung in der Deckung des Bildes; `lk` = Anteil am Umgebungslicht. */
export function flach(farbe: Bild, lk = 0.3): Bild {
  const z = new Bild(farbe.w, farbe.h);
  for (let i = 0; i < z.d.length; i += 4) {
    const a = farbe.d[i + 3];
    [z.d[i], z.d[i + 1], z.d[i + 2], z.d[i + 3]] = [0.5 * a, 0.5 * a, lk * a, a];
  }
  return z;
}

/** Brand aus mehreren Flammen; Maße in Units, x zur Seite, h hoch. */
export interface Brand { breit: number; hoch: number; flammen: { x: number; h: number; b: number; zungen: number; seed: number }[]; funken: { h: number; b: number; n: number } }

function brenne(o: Brand, t: number): Ebenen {
  const k = FILMDICHTE * FEIN, w = o.breit * FILMDICHTE, h = o.hoch * FILMDICHTE, g = new Bild(w * FEIN, h * FEIN), fx = w * 0.46, fy = h - 0.35 * FILMDICHTE;
  for (const f of o.flammen) flamme(g, { x: fx * FEIN + f.x * k, y: fy * FEIN, h: f.h * k, b: f.b * k, seed: f.seed, zungen: f.zungen, unruhe: 0.8 } satisfies Feuer, t);
  funken(g, { x: fx * FEIN, y: fy * FEIN - k, h: o.funken.h * k, b: o.funken.b * k, n: o.funken.n, seed: 14, dick: 1.5 * FEIN }, t);
  const glut = skaliere(g, w, h), farbe = russ(glut, 5, 0.6);
  return { farbe, normal: flach(farbe), glut, fx, fy };
}

export const feuerfilm = (id: string, o: Brand, frames = 12, fps = 12): Stueck => ({ id, masstab: FILMDICHTE, bewegungen: { idle: { frames, fps, punkte: () => ({ flamme: [0, -1.6] }), male: (i, n) => brenne(o, i / n) } satisfies Bewegung } });

export interface Rauch { breit: number; hoch: number; ballen: number; farbe: RGB; hell: RGB; deck: number; seed: number }
const RAUCHDICHTE = 18;

/** Rauchfahne: Ballen steigen im Kreis nach, jeder wird größer, heller und dünner und treibt nach rechts. */
function rauche(o: Rauch, t: number): Ebenen {
  const w = o.breit * RAUCHDICHTE, h = o.hoch * RAUCHDICHTE, g = new Bild(w * FEIN, h * FEIN), k = RAUCHDICHTE * FEIN, fx = w * 0.24, fy = h - 4;
  for (let i = 0; i < o.ballen; i++) {
    const p = (i + t) / o.ballen, bogen = Math.sin(p * 7.5) * 0.42 * p, X = fx * FEIN + (p ** 1.5 * o.breit * 0.5 + bogen) * k, Y = fy * FEIN - p ** 0.9 * o.hoch * 0.88 * k, r = (0.2 + p * 0.92) * k, a = glatt(0, 0.1, p) * (1 - p) ** 1.1 * o.deck;
    for (let j = 0; j < 16; j++) {
      const u = hash2(j, o.seed) * 6.283 + p * 2.2, q = Math.sqrt(hash2(j, o.seed + 1)) * r, oben = klemme(0.5 - Math.sin(u) * 0.5), ton = (c: number) => o.farbe[c] + (o.hell[c] - o.farbe[c]) * (0.25 + 0.6 * oben) * (0.5 + 0.5 * p);
      strich(g, X + Math.cos(u) * q, Y + Math.sin(u) * q * 0.8, u + 1.3 + 0.2 * kreis(t, 1, j / 16), r * 0.72, r * 0.36, [ton(0), ton(1), ton(2)], a, j + o.seed, { trocken: 0.9, var: 0.1, kr: 0.5 });
    }
  }
  const farbe = skaliere(g, w, h);
  return { farbe, normal: flach(farbe, 0.5), fx, fy };
}

export const rauchfilm = (id: string, o: Rauch, frames = 12, fps = 7): Stueck => ({ id, masstab: RAUCHDICHTE, bewegungen: { idle: { frames, fps, male: (i, n) => rauche(o, i / n) } } });
