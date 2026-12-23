// Stützbilder: Haltungen zu festen Zeitpunkten, dazwischen weich, wuchtig oder auslaufend gemischt.
import { klemme, mix } from '../../core';
import type { Haltung } from './pose';

export type Schwung = 'weich' | 'wucht' | 'aus' | 'gerade';
/** Zeitpunkt 0..1, Haltung, Art des Übergangs dorthin. */
export type Stuetze = [number, Haltung, Schwung?];

const KURVE: Record<Schwung, (t: number) => number> = {
  weich: (t) => t * t * (3 - 2 * t),
  wucht: (t) => t ** 2.1,
  aus: (t) => 1 - (1 - t) ** 2.3,
  gerade: (t) => t,
};

export function mische(a: Haltung, b: Haltung, t: number): Haltung {
  const o = { ...a };
  for (const k of Object.keys(b)) o[k] = mix(a[k] ?? b[k], b[k], t);
  return o;
}

/** Haltung zum Zeitpunkt t. */
export function stuetzen(k: Stuetze[], t: number): Haltung {
  for (let i = 1; i < k.length; i++) {
    const [ende, ziel, art] = k[i], [anfang, von] = k[i - 1];
    if (t <= ende) return mische(von, ziel, KURVE[art ?? 'weich'](klemme((t - anfang) / (ende - anfang))));
  }
  return k[k.length - 1][1];
}
