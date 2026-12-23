// Kronendach des alten Waldes: oben geschlossen aus Laubballen, unten hängen Büschel mit Lücken dazwischen, durch die Strahlen fallen.
import { zufall, type Ebenen, type Stueck } from '../../core';
import { ruhend } from './common';
import { ballen, lichtpunkte, zweig } from './foliage';
import { Tonbild } from './toneImage';

/** Breite und Höhe, Blattgröße, Helligkeit, Zahl und Länge der hängenden Büschel (Anteil der Höhe). */
interface Krone { w: number; h: number; blatt: number; seed: number; hell: number; zipfel: number; lang: number }
/** Mitte und Größe eines Ballens. */
type Lage = [number, number, number];

const RAND = 140;

/** Dach: vier versetzte Reihen, zu den Seiten hin kleiner und tiefer, damit Nachbarn ineinandergreifen. */
function dach(k: Krone, r: () => number): Lage[] {
  const o: Lage[] = [], reihen = 4;
  for (let j = 0; j < reihen; j++) {
    const n = Math.round(k.w / 88) + (j % 2);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 + (r() - 0.5) * 0.7) / n, seite = Math.abs(u - 0.5) * 2, s = k.blatt * (9 + r() * 4.5) * (1 - 0.25 * seite ** 3);
      o.push([u * k.w, ((j + 0.55 + (r() - 0.5) * 0.7) / reihen) * k.h * 0.58 + seite ** 2 * 26, s]);
    }
  }
  return o;
}

/** Büschel, die unter das Dach hängen: oben breit und locker, nach unten schmaler; jedes dritte bleibt kurz. */
function buesche(k: Krone, r: () => number): Lage[] {
  const o: Lage[] = [];
  for (let z = 0; z < k.zipfel; z++) {
    const x = ((z + 0.5 + (r() - 0.5) * 0.7) / k.zipfel) * k.w, lang = k.h * k.lang * (z % 3 === 1 ? 0.3 : 0.6 + r() * 0.5), neig = (r() - 0.5) * 70;
    for (let i = 0; i < 6; i++) {
      const t = Math.sqrt(i / 5) * (0.8 + r() * 0.2);
      o.push([x + neig * t + (r() - 0.5) * 150 * (1 - t * 0.8), k.h * 0.5 + t * lang, k.blatt * (10 - 4.4 * t) * (0.8 + r() * 0.4)]);
    }
  }
  return o;
}

function krone(k: Krone): Ebenen {
  const b = new Tonbild(k.w + RAND * 2, k.h + RAND * 2), r = zufall(k.seed), haengend = buesche(k, r);
  haengend.forEach(([x, y, s], i) => {
    if (r() < 0.75) zweig(b, RAND + x + (r() - 0.5) * s * 1.6, RAND + y + s * 0.35, Math.PI / 2 + (r() - 0.5) * 2.4, s * (0.7 + r() * 0.5), k.blatt * 1.1, k.seed + i * 5);
  });
  for (const [x, y, s] of [...dach(k, r), ...haengend].sort((p, q) => q[1] - p[1])) {
    ballen(b, [RAND + x, RAND + y, s * 1.35, s * 0.78], Math.round((s * s * 0.36) / (k.blatt / 5) ** 1.4), k.blatt, Math.floor(x * 7 + y * 3), { hell: k.hell * (0.92 + 0.16 * r()), haengt: 0.75 });
  }
  lichtpunkte(b, Math.round((k.w * k.h) / 100), k.blatt, k.seed + 5);
  return { farbe: b.ebene(), fx: b.w / 2, fy: b.h / 2 };
}

const VORN: Krone[] = [
  { w: 390, h: 320, blatt: 6, seed: 221, hell: 1.05, zipfel: 4, lang: 0.38 }, { w: 370, h: 330, blatt: 6, seed: 232, hell: 1, zipfel: 3, lang: 0.46 },
  { w: 420, h: 300, blatt: 6, seed: 223, hell: 1.08, zipfel: 5, lang: 0.34 }, { w: 360, h: 330, blatt: 6, seed: 224, hell: 0.98, zipfel: 3, lang: 0.48 },
  { w: 400, h: 340, blatt: 6.4, seed: 225, hell: 1.04, zipfel: 4, lang: 0.42 }, { w: 350, h: 310, blatt: 5.6, seed: 236, hell: 1, zipfel: 3, lang: 0.42 },
];

const TIEF: Krone[] = [
  { w: 330, h: 230, blatt: 4.4, seed: 201, hell: 0.9, zipfel: 4, lang: 0.34 }, { w: 300, h: 245, blatt: 4.4, seed: 202, hell: 0.88, zipfel: 3, lang: 0.42 },
  { w: 350, h: 220, blatt: 4.8, seed: 203, hell: 0.92, zipfel: 5, lang: 0.3 },
];

const reihe = (name: string, liste: Krone[]): Stueck[] => liste.map((k, i) => ruhend(`${name}-${i + 1}`, () => krone(k)));

export const kronen = [...reihe('krone', VORN), ...reihe('krone-tief', TIEF)];
