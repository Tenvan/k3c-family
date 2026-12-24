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
const BODEN: Record<Tiefe, Boden> = {
  fels: {
    kontakt: 1.7, moden: [{ f: 118, t60: 0.06, a: 0.7 }, { f: 235, t60: 0.05, a: 0.9 }, { f: 610, t60: 0.045, a: 1 }, { f: 985, t60: 0.04, a: 0.95 }, { f: 1540, t60: 0.028, a: 0.5 }, { f: 2350, t60: 0.016, a: 0.22 }],
    korn: [14, [900, 2600], [2, 9], 0.1], hauch: [1900, 0.16], hoch: 4200,
  },
  bohlen: {
    kontakt: 3, moden: [{ f: 92, t60: 0.16, a: 1 }, { f: 148, t60: 0.17, a: 1.15 }, { f: 236, t60: 0.13, a: 0.95 }, { f: 355, t60: 0.09, a: 0.75 }, { f: 545, t60: 0.055, a: 0.55 }, { f: 860, t60: 0.03, a: 0.3 }],
    korn: [10, [500, 1700], [2, 7], 0.08], hauch: [520, 0.2], hoch: 2800,
  },
  eisen: {
    kontakt: 2.4, moden: [{ f: 104, t60: 0.08, a: 0.9 }, { f: 205, t60: 0.07, a: 0.95 }, { f: 390, t60: 0.06, a: 0.8 }, { f: 720, t60: 0.04, a: 0.55 }, { f: 1180, t60: 0.02, a: 0.3 }],
    korn: [34, [700, 2500], [1, 5], 0.24], nach: { moden: [{ f: 412, t60: 0.24, a: 1 }, { f: 668, t60: 0.2, a: 0.7 }, { f: 1105, t60: 0.14, a: 0.4 }, { f: 1690, t60: 0.09, a: 0.2 }], g: 0.13, oft: 0.55 }, hauch: [640, 0.24], hoch: 3600,
  },
  kristall: {
    kontakt: 2.8, moden: [{ f: 110, t60: 0.07, a: 1 }, { f: 215, t60: 0.055, a: 0.9 }, { f: 420, t60: 0.035, a: 0.6 }, { f: 890, t60: 0.02, a: 0.3 }],
    korn: [56, [1700, 4300], [1, 5], 0.26], nach: { moden: [{ f: 1480, t60: 0.2, a: 1 }, { f: 2215, t60: 0.16, a: 0.55 }, { f: 3310, t60: 0.1, a: 0.25 }], g: 0.05, oft: 0.5 }, hauch: [1300, 0.18], hoch: 5200,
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
  return filter(filter(x, 'tp', b.hoch, 0.6), 'hp', 55, 0.7);
}
