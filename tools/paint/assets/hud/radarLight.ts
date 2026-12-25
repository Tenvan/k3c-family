// Licht der Leiste im Fluss: `licht` ist der sichtbare Ausschnitt als Laternenschein auf dem Wasser, ein Bild, das in x auf die Breite des Ausschnitts
// gedehnt wird; `bahn-*` ist die stille, dunkle Unterlage über die ganze Breite aus zwei Enden und einer Mitte, die in x nahtlos kachelt.
// Alle sind gleich hoch und stehen auf derselben Wasserlinie.
import { Bild, glatt, hex, klemme, mix3, rausch, type Ebenen, type RGB, type Stueck } from '../../core';
import { still } from './common';
import { DICHTE } from './radarKit';

/** Breite der Kachel (= Kern des Lichts) und der Enden, Höhe über und unter der Wasserlinie, in Bildpunkten bei 1080p. */
export const BAND = { mitte: 192, ende: 56, hoch: 52, tief: 16 } as const;
const LATERNE = hex('#f0b95b'), KERN = hex('#ffe3a0'), GRUND = hex('#0a1417'), GOLD = hex('#c8974a');

type Teil = 'links' | 'mitte' | 'rechts' | 'ganz';
/** Farbe und Deckkraft an der Stelle (x, y): x läuft über die Kachel, `rand` = 0 am äußersten Ende … 1 im Band. */
type Pinsel = (x: number, y: number, rand: number) => [RGB, number];

/** Rauschen, das nach einer Kachel wiederkehrt. */
const ring = (x: number, y: number, gx: number, gy: number, seed: number): number => {
  const n = Math.round(BAND.mitte / gx), u = (((x / BAND.mitte) % 1) + 1) % 1, w = u * n;
  return rausch(w, y / gy, seed) * (1 - u) + rausch(w - n, y / gy, seed) * u;
};

/** Laternenschein: an der Wasserlinie satt, nach oben weich auslaufend, von liegenden Wellen durchbrochen; eine helle Linie auf dem Wasser. */
const licht: Pinsel = (x, y, rand) => {
  const h = y < 0 ? -y / BAND.hoch : y / BAND.tief, welle = glatt(0.34, 0.7, ring(x, y, 32, 2.6, 5) * 0.6 + ring(x, y, 12, 1.5, 9) * 0.4), nah = klemme(1 - h) ** 2.2;
  const linie = 0.7 * klemme(1.3 - Math.abs(y - 0.5 - 0.6 * Math.sin((x / BAND.mitte) * 6.2832 * 3)) / 1.1), a = nah * (0.16 + 0.42 * welle) + 0.05 * klemme(1 - h) + linie, ende = glatt(0, 1, rand);
  return [mix3(LATERNE, KERN, klemme(linie + 0.6 * welle * nah + 0.15)), klemme(a) * ende * ende];
};

/** Unterlage: beruhigt das Wasser, darauf ein feiner Goldfaden mit ungleichen Lücken als Wasserlinie. */
const bahn: Pinsel = (x, y, rand) => {
  const m = (y + (BAND.hoch - BAND.tief) / 2) / ((BAND.hoch + BAND.tief) / 2), dunkel = 0.42 * glatt(1, 0.3, Math.abs(m)) * (0.86 + 0.28 * ring(x, y, 24, 5, 3));
  const faden = 0.5 * klemme(1.1 - Math.abs(y - 0.5 - 0.5 * Math.sin((x / BAND.mitte) * 6.2832 * 2)) / 0.9) * glatt(0.2, 0.62, ring(x, 0, 14, 3, 7) * 0.6 + ring(x, 9, 6, 3, 8) * 0.4), a = klemme(dunkel + faden);
  return [mix3(GRUND, GOLD, a > 0 ? faden / (dunkel + faden) : 0), a * glatt(0, 1, rand)];
};

function band(p: Pinsel, teil: Teil): Ebenen {
  const { mitte, ende, hoch, tief } = BAND, breit = { links: ende, mitte, rechts: ende, ganz: mitte + 2 * ende }[teil], farbe = new Bild(breit * DICHTE, (hoch + tief) * DICHTE).fuelle((i, j) => {
    const x = (i + 0.5) / DICHTE, y = (j + 0.5) / DICHTE - hoch, rand = { links: x / breit, mitte: 1, rechts: 1 - x / breit, ganz: klemme(Math.min(x, breit - x) / ende) }[teil];
    const [f, a] = p(teil === 'links' ? x - breit : x, y, rand);
    return a > 0.003 ? [...f, a] : null;
  });
  // Das linke Ende hängt rechts an der Mitte (Fuß am rechten Rand), Mitte und rechtes Ende beginnen links, das Licht steht um seine Mitte
  return { farbe, fx: { links: breit, mitte: 0, rechts: 0, ganz: breit / 2 }[teil] * DICHTE, fy: hoch * DICHTE };
}

export const radarband: Stueck = {
  id: 'anzeige/radar-band', masstab: DICHTE, ring: true,
  bewegungen: { licht: still(() => band(licht, 'ganz')), 'bahn-links': still(() => band(bahn, 'links')), 'bahn-mitte': still(() => band(bahn, 'mitte')), 'bahn-rechts': still(() => band(bahn, 'rechts')) },
};
