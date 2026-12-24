// Spielt genau eine Stimme eines Stücks: Der Auftrag nennt Instrument und Noten, das Ergebnis hängt nur vom Startwert ab.
import { filter, Zufall } from './dsp/field';
import { Buehne, tal } from './dsp/stage';
import { werk, type WerkTon } from './instruments/deep';
import { fiedel, type StrichTon } from './instruments/fiddle';
import { floete, type FloetenArt, type FloetenTon } from './instruments/flute';
import { trommel as rahmen, type Schlag as Rahmenschlag } from './instruments/frameDrum';
import { laute, type LautenTon } from './instruments/lute';
import * as O from './instruments/orchestra';
import type { Stereo } from './dsp/core';
import { hornton } from './nature/horn';

/** Ein Hornruf: Beginn (s), Töne [Beginn, Dauer, Hz], Blasdruck, Seite, Ferne, Pegel. */
export interface Ruf { t: number; toene: [number, number, number][]; druck: number; pan: number; fern: number; g: number }

export type Auftrag =
  | { art: 'laute'; toene: LautenTon[]; name: string }
  | { art: 'floete'; toene: FloetenTon[]; wie: FloetenArt }
  | { art: 'fiedel'; toene: StrichTon[]; name: string }
  | { art: 'rahmen'; toene: Rahmenschlag[]; name: string }
  | { art: 'harfe'; toene: O.HarfenNote[]; start: number; resonanz: number[] }
  | { art: 'glocke'; toene: O.GlockenNote[]; start: number }
  | { art: 'trommel'; toene: O.Schlag[]; start: number }
  | { art: 'werk'; toene: WerkTon[]; name: string }
  | { art: 'horn'; toene: Ruf[]; name: string }
  | { art: 'streicher'; gruppe: string; toene: O.StreicherNote[]; start: number };

/** Horn in der Ferne: jeder Ruf mit eigener Richtung und Entfernung, Nachhall aus dem Tal. */
function horn(rufe: Ruf[], n: number, name: string): Stereo {
  const aus = { l: new Float32Array(n), r: new Float32Array(n) };
  rufe.forEach((q, i) => {
    const z = new Zufall(`${name}/${i}`), x = hornton(z, q.toene, q.druck), b = new Buehne(x.length);
    b.setze(filter(x, 'tp', 2600, 0.6), 0, { pan: q.pan, fern: q.fern, hall: 1.15 });
    const y = b.fertig(tal(z)), o = Math.round(q.t * 48000);
    for (let k = 0; k < y.l.length && o + k < n; k++) { aus.l[o + k] += y.l[k] * q.g; aus.r[o + k] += y.r[k] * q.g; }
  });
  return aus;
}

/** Rechnet die Stimme über n Abtastwerte. */
export function spiele(a: Auftrag, n: number): Stereo {
  switch (a.art) {
    case 'laute': return laute(a.toene, n, a.name);
    case 'floete': return floete(a.toene, n, a.wie);
    case 'fiedel': return fiedel(a.toene, n, a.name);
    case 'rahmen': return rahmen(a.toene, n, a.name);
    case 'harfe': return O.harfe(a.toene, n, a.start, a.resonanz);
    case 'glocke': return O.glocke(a.toene, n, a.start);
    case 'trommel': return O.trommel(a.toene, n, a.start);
    case 'werk': return werk(a.toene, n, a.name);
    case 'horn': return horn(a.toene, n, a.name);
    case 'streicher': return O.streicher(a.toene, n, a.start, O.GRUPPEN[a.gruppe]);
  }
}
