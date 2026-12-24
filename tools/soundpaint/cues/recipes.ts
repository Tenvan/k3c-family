// Kurze Signale der Menüs und des Alltags im Spiel: Slot, Dauer, Lautheit und Bau je Klang.
import type { Stereo as Fertig } from '../dsp/core';
import { Zufall, sek, type Stereo } from '../dsp/field';
import { pegle } from '../spells/recipes';
import { abgelehnt, bestaetigen, pause, weiter, zeiger, zurueck } from './menu';
import { aufheben, fertig, geben, pfeil, vorbote } from './play';

export interface Signal {
  /** Slot in data/sounds.json; weitere Fassungen desselben Klangs heißen `<slot>:2`, `<slot>:3` … */ slot: string;
  dauer: number;
  /** lautester Moment (400 ms) in LUFS: Menüs mindestens 4 LU unter dem Menüstück, der Zeiger am leisesten */ laut: number;
  bau: (z: Zufall, dauer: number) => Stereo;
}

const fassung = (slot: string, nr: number): string => (nr === 0 ? slot : `${slot}:${nr + 1}`);
/** Mehrere Fassungen eines Klangs, damit schnelle Folgen nicht rattern. */
const reihe = (name: string, slot: string, zahl: number, dauer: number, laut: number, bau: (nr: number) => Signal['bau']): Record<string, Signal> =>
  Object.fromEntries(Array.from({ length: zahl }, (_, nr) => [`${name}-${nr + 1}`, { slot: fassung(slot, nr), dauer, laut, bau: bau(nr) }]));

export const SIGNALE: Record<string, Signal> = {
  ...reihe('ui-zeiger', 'sfx:uiSelect', 5, 0.36, -31.5, zeiger),
  'ui-bestaetigen': { slot: 'sfx:uiConfirm', dauer: 1.5, laut: -25, bau: bestaetigen },
  'ui-zurueck': { slot: 'sfx:uiBack', dauer: 1.1, laut: -25.5, bau: zurueck },
  'ui-abgelehnt': { slot: 'sfx:uiDenied', dauer: 0.5, laut: -27.5, bau: abgelehnt },
  'ui-pause': { slot: 'sfx:uiPause', dauer: 1.6, laut: -25, bau: pause },
  'ui-weiter': { slot: 'sfx:uiResume', dauer: 1.3, laut: -25, bau: weiter },
  ...reihe('muenze', 'sfx:coin', 3, 0.45, -25.5, aufheben),
  'muenze-geben': { slot: 'sfx:coinGive', dauer: 0.35, laut: -27, bau: geben },
  'bau-fertig': { slot: 'sfx:build', dauer: 1.4, laut: -21, bau: fertig },
  pfeil: { slot: 'sfx:arrow', dauer: 0.42, laut: -33, bau: pfeil },
  vorbote: { slot: 'sfx:windup', dauer: 1.3, laut: -27, bau: vorbote },
};

/** So lange (s) hebt sich ein Signal aus der Stille: unhörbar kurz, aber ohne Kante. */
const ANSATZ = 0.005;

/** Rechnet ein Signal: weicher Ansatz, fertige Lautheit, Spitzen begrenzt. */
export function baueSignal(name: string): Fertig {
  const q = SIGNALE[name];
  if (!q) throw new Error(`unbekanntes Signal ${name}`);
  const s = q.bau(new Zufall(`signal-${name}/1`), q.dauer), an = sek(ANSATZ);
  for (const x of [s.l, s.r]) for (let i = 0; i < an; i++) x[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / an);
  return pegle(s, q.laut);
}
