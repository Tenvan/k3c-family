// Rezepte der Naturklänge: nahtlose Schleifen, alle gleich laut. Wie laut sie im Spiel klingen, entscheidet das Spiel.
import type { Stereo as Fertig } from '../dsp/core';
import { Zufall, db, type Stereo } from '../dsp/field';
import { lufs } from '../dsp/loudness';
import { voegelMorgen, voegelTag } from './birds';
import { hoehle } from './cave';
import { gang } from './hooves';
import { grillen, kauz } from './nightlife';
import { feuer, fluss, windWald } from './weather';
import { eisenstollen, kristallhoehle, mine } from './depths';
import { flut, sturm } from './storm';

/** Lautheit jeder Schleife in LUFS. */
export const ZIEL = -26;

/** Der Startwert ist der Name; ein anderer Name ergibt eine andere Fassung. */
export const REZEPTE: Record<string, (z: Zufall) => Stereo> = {
  'wind-wald': windWald, 'voegel-morgen': voegelMorgen, 'voegel-tag': voegelTag, 'grillen-nacht': grillen, kauz, fluss, feuer, sturm, flut, hoehle, mine, eisenstollen, kristallhoehle,
  'schritt-gras': gang('schritt', 'gras'), 'trab-gras': gang('trab', 'gras'), 'galopp-gras': gang('galopp', 'gras'),
  'schritt-fels': gang('schritt', 'fels'), 'trab-fels': gang('trab', 'fels'), 'galopp-fels': gang('galopp', 'fels'),
  'schritt-bohlen': gang('schritt', 'bohlen'), 'trab-bohlen': gang('trab', 'bohlen'), 'galopp-bohlen': gang('galopp', 'bohlen'),
  'schritt-eisen': gang('schritt', 'eisen'), 'trab-eisen': gang('trab', 'eisen'), 'galopp-eisen': gang('galopp', 'eisen'),
  'schritt-kristall': gang('schritt', 'kristall'), 'trab-kristall': gang('trab', 'kristall'), 'galopp-kristall': gang('galopp', 'kristall'),
};

/** Weiche Decke: Spitzen oberhalb der Schwelle werden gerundet statt abgeschnitten. */
export function decke(s: Stereo, ab: number, hoechst: number): void {
  for (const x of [s.l, s.r]) for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > ab) x[i] = Math.sign(x[i]) * (ab + (hoechst - ab) * Math.tanh((v - ab) / (hoechst - ab))); }
}

function pegle(s: Stereo): Stereo {
  for (const x of [s.l, s.r]) { let q = 0; for (const v of x) q += v; q /= x.length; for (let i = 0; i < x.length; i++) x[i] -= q; }
  for (let k = 0; k < 3; k++) { const g = db(ZIEL - lufs(s)); for (const x of [s.l, s.r]) for (let i = 0; i < x.length; i++) x[i] *= g; decke(s, db(-11), db(-5)); }
  return s;
}

export function baue(name: string): Fertig {
  const rezept = REZEPTE[name];
  if (!rezept) throw new Error(`unbekannter Naturklang ${name}`);
  const s = pegle(rezept(new Zufall(`${name}/1`)));
  return { l: Float32Array.from(s.l), r: Float32Array.from(s.r) };
}
