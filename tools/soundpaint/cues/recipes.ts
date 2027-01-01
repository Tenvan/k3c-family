// Kurze Signale der Menüs und des Alltags im Spiel: Slot, Dauer, Lautheit und Bau je Klang.
import type { Stereo as Fertig } from '../dsp/core';
import { Zufall, sek, type Stereo } from '../dsp/field';
import { pegle } from '../spells/recipes';
import { angriff, bannerAb, bannerAuf, treppe } from './calls';
import { anwerben, aufheben, beutel, bezahlen, fallen, geben } from './coins';
import { abgelehnt, bestaetigen, pause, weiter, zeiger, zurueck } from './menu';
import { fertig, pfeil, vorbote } from './play';

export interface Signal {
  /** Slot in data/sounds.json; weitere Fassungen desselben Klangs heißen `<slot>:2`, `<slot>:3` … */ slot: string;
  dauer: number;
  /** lautester Moment (400 ms) in LUFS: Menüs mindestens 4 LU unter dem Menüstück, der Zeiger am leisesten */ laut: number;
  bau: (z: Zufall, dauer: number) => Stereo;
  /** Klangfarbe, sonst `WARM` */ farbe?: Grenzen;
}

/** Schwerpunkt (Hz) von bis und höchster Anteil der Energie über 5 kHz. */
export interface Grenzen { von: number; bis: number; hoch: number }
/** Ein Signal klingt warm; nur Münzen dürfen hell sein, sonst klingen sie nicht nach Metall (docs/rules/klang.md). */
export const WARM: Grenzen = { von: 0, bis: 1800, hoch: 0.01 }, METALL: Grenzen = { von: 3000, bis: 5500, hoch: 0.5 };

const fassung = (slot: string, nr: number): string => (nr === 0 ? slot : `${slot}:${nr + 1}`);
/** Mehrere Fassungen eines Klangs, damit schnelle Folgen nicht rattern. */
const reihe = (name: string, slot: string, zahl: number, dauer: number, laut: number, bau: (nr: number) => Signal['bau']): Record<string, Signal> =>
  Object.fromEntries(Array.from({ length: zahl }, (_, nr) => [`${name}-${nr + 1}`, { slot: fassung(slot, nr), dauer, laut, bau: bau(nr) }]));

const metall = (alle: Record<string, Signal>): Record<string, Signal> => Object.fromEntries(Object.entries(alle).map(([n, q]) => [n, { ...q, farbe: METALL }]));

export const SIGNALE: Record<string, Signal> = {
  ...reihe('ui-zeiger', 'sfx:uiSelect', 5, 0.36, -31.5, zeiger),
  'ui-bestaetigen': { slot: 'sfx:uiConfirm', dauer: 1.5, laut: -25, bau: bestaetigen },
  'ui-zurueck': { slot: 'sfx:uiBack', dauer: 1.1, laut: -25.5, bau: zurueck },
  'ui-abgelehnt': { slot: 'sfx:uiDenied', dauer: 0.5, laut: -27.5, bau: abgelehnt },
  'ui-pause': { slot: 'sfx:uiPause', dauer: 1.6, laut: -25, bau: pause },
  'ui-weiter': { slot: 'sfx:uiResume', dauer: 1.3, laut: -25, bau: weiter },
  ...metall({
    ...reihe('muenze', 'sfx:coin', 3, 0.34, -26.5, aufheben),
    'muenze-geben': { slot: 'sfx:coinGive', dauer: 0.34, laut: -27, bau: geben },
    ...reihe('muenze-bezahlen', 'sfx:coinPay', 3, 0.36, -26.5, bezahlen),
    'muenze-anwerben': { slot: 'sfx:coinRecruit', dauer: 0.66, laut: -26, bau: anwerben },
    ...reihe('muenze-wurf', 'sfx:coinDrop', 2, 0.75, -26.5, fallen),
    'muenzen-beutel': { slot: 'sfx:coinPile', dauer: 1, laut: -24, bau: beutel },
  }),
  'banner-auf': { slot: 'sfx:bannerTaken', dauer: 2.9, laut: -20, bau: bannerAuf },
  'banner-ab': { slot: 'sfx:bannerBack', dauer: 2.2, laut: -23, bau: bannerAb },
  angriffsruf: { slot: 'sfx:attackCall', dauer: 2.6, laut: -19.5, bau: angriff },
  'treppe-ab': { slot: 'sfx:stairsDown', dauer: 2.4, laut: -21, bau: treppe(true) },
  'treppe-auf': { slot: 'sfx:stairsUp', dauer: 2.4, laut: -21, bau: treppe(false) },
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
