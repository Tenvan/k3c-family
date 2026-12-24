// Gemeinsames der Höhle: Maße, ruhende Stücke und Rauschen, das auf Panoramen ohne Naht umläuft.
import { fbm, ringfbm, type Ebenen, type Stueck } from '../../core';

/** Gehlinie im Bild 1920 × 1080, zugleich der Fußpunkt aller stehenden Stücke. */
export const GEH = 626;
/** Breite der Panoramen in Punkten; nach ihr wiederholt sich die Höhle ohne Naht. */
export const BREITE = 3840;
/** Oberste Bildzeile von allem, was bis zur Decke reicht: Es ragt über den Bildrand hinaus. */
export const OBEN = -60;

type Rest = Pick<Stueck, 'masstab' | 'ring'>;

/** Ein Stück aus einem einzigen ruhenden Bild. */
export function ruhend(id: string, male: () => Ebenen, rest: Rest = {}): Stueck {
  return { id: `hoehle/${id}`, ...rest, bewegungen: { ruhe: { frames: 1, fps: 1, male } } };
}

/** Familie gleichartiger Stücke `<name>-1`, `<name>-2` …: Das Spiel wählt daraus nach dem Ort. */
export const familie = <T>(name: string, liste: readonly T[], male: (q: T) => Ebenen, rest: Rest = {}): Stueck[] =>
  liste.map((q, i) => ruhend(`${name}-${i + 1}`, () => male(q), rest));

/** Rauschen 0..1 mit Zellgröße in Punkten; `breite` > 0 läuft in x nach so vielen Punkten um. */
export const rauschen = (x: number, y: number, breite: number, sx: number, sy: number, oktaven: number, seed: number): number =>
  breite ? ringfbm(x, y, breite, sx, sy, oktaven, seed) : fbm(x / sx, y / sy, oktaven, seed);

/** Buckel einer Linie: Mitte, halbe Breite, Höhe (nach unten positiv). */
export type Buckel = readonly [mitte: number, breite: number, tief: number];

/** Unterkante einer Decke oder Oberkante eines Bodens: Grundhöhe, Buckel und Unruhe, je Spalte. */
export function linie(breite: number, grund: number, buckel: readonly Buckel[], amp: number, seed: number, ring = false): Float32Array {
  const um = ring ? breite : 0;
  return new Float32Array(breite).map((_v, x) => {
    const schwung = buckel.reduce((s, [m, b, t]) => s + t * Math.exp(-((abstand(x, m, um) / b) ** 2)), 0);
    return grund + schwung + (rauschen(x, 3, um, 120, 1, 3, seed) - 0.5) * amp + (rauschen(x, 7, um, 22, 1, 3, seed + 2) - 0.5) * amp * 0.35;
  });
}

/** Abstand in x, auf dem Ring der kürzeste. */
export const abstand = (a: number, b: number, breite: number): number => (breite ? ((((a - b) % breite) + breite * 1.5) % breite) - breite / 2 : a - b);
