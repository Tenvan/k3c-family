// Hufe auf den Böden unter Tage: nasser Fels (Höhle), Bohlen (Mine), Eisen und Schlacke (Eisenstollen), Kristallkies.
// Trocken gebaut: Den Nachhall der Ebene gibt das Spiel (data/sounds.json › mischung › raeume).
import { Zufall, type Mode, type Mono, auf, filter, huelle, mal, moden, mono, plus, sek, stoss, weiss } from '../dsp/field';

export type Tiefe = 'fels' | 'bohlen' | 'eisen' | 'kristall';

interface Boden {
  /** Dauer des Aufsetzens in ms; kürzer klingt härter */ kontakt: number;
  /** Eigentöne des Bodens unter dem Huf */ moden: Mode[];
  /** Körner: Zahl, Tonlage, Länge in ms, Pegel */ korn: [number, [number, number], [number, number], number];
  /** leises Nachklingen von Platte oder Kristall */ nach?: { moden: Mode[]; g: number; oft: number };
  /** Rauschen beim Aufsetzen (Nässe, Staub): Tonlage und Pegel */ hauch: [number, number];
  /** oberste Frequenz */ hoch: number;
}
/**
 * Das Klacken des Hufs liegt zwischen 700 und 1700 Hz: Dort schwingt das Horn hohl, darüber das Eisen. Was unter 300 Hz klingt, hört man als
 * Trommel (B-1560); darum steht dort nur ein kurzer Stoß.
 */
const BODEN: Record<Tiefe, Boden> = {
  fels: {
    kontakt: 0.42, moden: [{ f: 165, t60: 0.025, a: 0.3 }, { f: 410, t60: 0.03, a: 0.45 }, { f: 760, t60: 0.05, a: 1 }, { f: 1120, t60: 0.042, a: 0.95 }, { f: 1690, t60: 0.034, a: 1.15 }, { f: 2480, t60: 0.024, a: 0.95 }, { f: 3450, t60: 0.014, a: 0.6 }],
    korn: [14, [1400, 3600], [1, 6], 0.1], hauch: [2100, 0.13], hoch: 5600,
  },
  bohlen: {
    kontakt: 0.95, moden: [{ f: 150, t60: 0.05, a: 0.4 }, { f: 290, t60: 0.06, a: 0.65 }, { f: 480, t60: 0.065, a: 0.95 }, { f: 790, t60: 0.05, a: 1 }, { f: 1180, t60: 0.032, a: 0.7 }, { f: 1850, t60: 0.018, a: 0.4 }],
    korn: [10, [700, 2200], [2, 7], 0.08], hauch: [900, 0.14], hoch: 4200,
  },
  eisen: {
    kontakt: 0.55, moden: [{ f: 170, t60: 0.03, a: 0.3 }, { f: 390, t60: 0.04, a: 0.5 }, { f: 720, t60: 0.05, a: 0.95 }, { f: 1180, t60: 0.045, a: 1 }, { f: 1870, t60: 0.038, a: 1 }, { f: 2760, t60: 0.026, a: 0.7 }],
    korn: [34, [900, 3200], [1, 5], 0.2], nach: { moden: [{ f: 668, t60: 0.2, a: 0.7 }, { f: 1105, t60: 0.22, a: 1 }, { f: 1690, t60: 0.14, a: 0.6 }, { f: 2630, t60: 0.08, a: 0.3 }], g: 0.16, oft: 0.55 }, hauch: [900, 0.18], hoch: 5200,
  },
  kristall: {
    kontakt: 0.5, moden: [{ f: 180, t60: 0.025, a: 0.3 }, { f: 430, t60: 0.028, a: 0.5 }, { f: 820, t60: 0.045, a: 1 }, { f: 1290, t60: 0.036, a: 0.8 }, { f: 2050, t60: 0.028, a: 0.95 }, { f: 3150, t60: 0.014, a: 0.5 }],
    korn: [46, [1900, 4500], [1, 5], 0.2], nach: { moden: [{ f: 1480, t60: 0.2, a: 1 }, { f: 2215, t60: 0.16, a: 0.55 }, { f: 3310, t60: 0.1, a: 0.25 }], g: 0.08, oft: 0.5 }, hauch: [1600, 0.14], hoch: 6000,
  },
};

/** Ein Huftritt; `huf` 0..3 färbt jedes Bein eigen, der Einsatz liegt wie auf Gras 30 ms nach dem Anfang. */
export function trittTief(z: Zufall, art: Tiefe, huf: number, kraft: number): Mono {
  const b = BODEN[art], h = new Zufall(`huf${huf}`).von(0.93, 1.08) * z.mal(1.03), x = mono(sek(0.55)), an = sek(0.03);
  const schlag = (ms: readonly Mode[], n: number) => moden(stoss((b.kontakt * z.mal(1.12)) / kraft ** 0.35, z, 0.22), ms.map((m) => ({ f: m.f * h * z.mal(1.04), t60: m.t60 * z.mal(1.12), a: m.a * z.mal(1.2) })), sek(n));
  plus(x, auf(schlag(b.moden, 0.4)), an, kraft);
  const [f, pegel] = b.hauch;
  plus(x, auf(filter(mal(weiss(sek(0.12), z), huelle(sek(0.12), 0.003, 0.07)), 'bp', f * h * z.mal(1.1), 0.7)), an, pegel * kraft);
  const [zahl, lage, ms, korn] = b.korn, k = mono(sek(0.2));
  for (let i = 0; i < zahl; i++) {
    const n = Math.round((z.von(...ms) / 1000) * 48000);
    plus(k, filter(mal(weiss(n + 200, z), huelle(n + 200, 0.0004, n / 48000)), 'bp', z.von(...lage), 1.3), sek(0.14 * z.roh() ** 1.8), z.roh() ** 2);
  }
  plus(x, auf(k), an, korn * z.mal(1.3) * kraft);
  if (b.nach && z.roh() < b.nach.oft) plus(x, auf(schlag(b.nach.moden, 0.45)), an, b.nach.g * z.mal(1.4) * kraft);
  // Abrollen über die Zehe: ein zweiter, leiser und weicherer Kontakt
  plus(x, auf(moden(stoss(b.kontakt * 2.6, z, 0.3), b.moden.slice(0, 4).map((m) => ({ ...m, f: m.f * h * 1.06 })), sek(0.25))), an + sek(z.von(0.07, 0.11)), 0.15 * z.mal(1.3));
  return filter(filter(x, 'tp', b.hoch, 0.6), 'hp', 110, 0.7);
}
