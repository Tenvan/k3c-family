// Leises Schlagwerk der Tiefe: Balken und Kette (Mine), Amboss (Eisenstollen), Glas (Kristall). Bausteine wie bei den Zaubern.
import type { Stereo as Fertig } from '../dsp/core';
import { Zufall, auf, eins, filter, mono, plus, rosa, sek, type Mono } from '../dsp/field';
import { Buehne, nah } from '../dsp/stage';
import { bums, glas, schlage } from '../spells/parts';

export interface WerkTon {
  t: number;
  art: 'balken' | 'eisen' | 'kette' | 'amboss' | 'glas';
  /** Anschlag 0 bis 1 */ v: number;
  /** Tonhöhe in Hz: Glas und Amboss */ f?: number;
  pan?: number; fern?: number;
}

/** Schlag mit dem Holzhammer an einen dicken Balken: dumpf, kurz, mit etwas Boden darunter. */
export function balken(z: Zufall, f = 118): Mono {
  const holz = schlage(z, 3.2, [[1, 1, 0.24], [1.72, 0.9, 0.17], [2.66, 0.6, 0.12], [4.1, 0.35, 0.08]].map(([r, a, t60]) => ({ f: f * r, a, t60 })));
  return auf(plus(filter(holz, 'tp', 1500, 0.6), bums(z, f * 0.52, 0.22, 0.3), 0, 0.5));
}

/** Kleines Werkzeug auf Eisen, weit weg: heller Kern, sofort gedämpft. */
export const eisen = (z: Zufall, f = 640): Mono => filter(schlage(z, 0.7, [[1, 1, 0.34], [1.83, 0.8, 0.26], [2.76, 0.5, 0.18], [4.3, 0.22, 0.1]].map(([r, a, t60]) => ({ f: f * r, a, t60 }))), 'tp', 2900, 0.6);

/** Schwere Kettenglieder rutschen nacheinander über Holz oder schlagen aneinander. */
export function kette(z: Zufall, glieder: number, takt = 0.085): Mono {
  const x = mono(sek(glieder * takt * 1.5 + 0.7)); let t = 0.01;
  for (let k = 0; k < glieder; k++) {
    const u = k / Math.max(1, glieder - 1), f = z.von(520, 900);
    plus(x, eisen(z, f), sek(t), (0.35 + 0.65 * Math.sin(Math.PI * (0.15 + 0.8 * u))) * z.von(0.35, 1));
    t += takt * z.mal(1.35);
  }
  return auf(filter(x, 'tp', 2500, 0.6));
}

/** Amboss: voller, dunkler Eisenton mit langem Nachklang; der Hammer ist schwer, ganz oben bleibt er weich. */
export function amboss(z: Zufall, f = 293.7, t60 = 2.4): Mono {
  const y = schlage(z, 0.45, [[0.5, 0.3, 0.8], [1, 0.8, 1], [1.503, 0.4, 0.8], [2.74, 1, 0.8], [3.76, 0.75, 0.62], [5.1, 0.5, 0.45], [7.3, 0.28, 0.3]].map(([r, a, k]) => ({ f: f * r, a, t60: t60 * k })));
  return auf(plus(filter(y, 'tp', 3400, 0.6), bums(z, 74, 0.3, 0.4), 0, 0.3));
}

/** Angeschlagenes Kristall: weicher Ansatz, schwebendes Ausklingen, ein Hauch Luft im Anschlag. */
export function kristall(z: Zufall, f: number, t60 = 6.5): Mono {
  const y = glas(z, f, t60, 0.022), l = sek(0.09), luft = eins(filter(rosa(l, z), 'bp', Math.min(3400, f * 3), 1.4));
  for (let i = 0; i < l; i++) y[i] += 0.035 * luft[i] * Math.sin((Math.PI * i) / l) ** 2;
  return y;
}

const KLANG: Record<WerkTon['art'], (z: Zufall, s: WerkTon) => Mono> = {
  balken: (z, s) => balken(z, s.f), eisen: (z, s) => eisen(z, s.f), kette: (z) => kette(z, z.ganz(5, 9)), amboss: (z, s) => amboss(z, s.f), glas: (z, s) => kristall(z, s.f ?? 587.3),
};

/** Spielt das Schlagwerk trocken mit etwas Nähe; den großen Raum gibt das Mischpult. */
export function werk(toene: WerkTon[], n: number, name: string): Fertig {
  const b = new Buehne(n);
  toene.forEach((s, i) => { const z = new Zufall(`${name}/${i}`); b.setze(KLANG[s.art](z, s), sek(s.t), { pan: s.pan ?? 0, fern: s.fern ?? 0.2, g: 10 ** (-1.1 * (1 - s.v)), hall: 0.12 }); });
  const y = b.fertig(nah(new Zufall(name)));
  return { l: Float32Array.from(y.l.subarray(0, n)), r: Float32Array.from(y.r.subarray(0, n)) };
}
