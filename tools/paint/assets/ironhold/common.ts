// Gemeinsames des Eisenstollens: Maße, Werkstoffe, Glutfarben, ruhende und bewegte Stücke.
import { hex, klemme, reihe, type Ebenen, type RGB, type Stueck } from '../../core';

/** Gehlinie im Bild 1920 × 1080, zugleich der Fußpunkt aller stehenden Stücke. */
export const GEH = 626;
/** Breite der Panoramen in Punkten; nach ihr wiederholen sie sich ohne Naht. */
export const BREITE = 3840;
/** Oberste Bildzeile von allem, was bis zur Decke reicht: Es ragt über den Bildrand hinaus. */
export const OBEN = -60;
/** Mitte des Hochofens im Vorbild und Lage der Hauptquelle (`light` in data/painted/ironhold.json). */
export const QUELLE = { x: 1235, y: 505 };
/** Halber Maßstab für alles, was im Dunst liegt. */
export const HALB = 22.65;

/** Werkstoffe: Eigenfarbe ohne Licht. */
export const STOFF = { eisen: hex('#74808e'), eisenD: hex('#4c5664'), rost: hex('#8a5638'), stein: hex('#77787f'), steinD: hex('#50535d'), bronze: hex('#a9824a') };
/** Glut von Kruste bis Weißglut. */
const GLUT = ['#2a0a0c', '#6e1a10', '#c23a12', '#f4771e', '#ffb546', '#ffe9ac'].map(hex);
export const glut = (t: number): RGB => reihe(GLUT, klemme(t));
/** Licht der Glut auf Flächen: gewöhnlich und nahe der Weißglut. */
export const GL: RGB = [1, 0.47, 0.15], HEISS: RGB = [1, 0.62, 0.28];

type Rest = Pick<Stueck, 'masstab' | 'ring'>;

/** Ein Stück aus einem einzigen ruhenden Bild. */
export function ruhend(id: string, male: () => Ebenen, rest: Rest = {}): Stueck {
  return { id: `eisen/${id}`, ...rest, bewegungen: { ruhe: { frames: 1, fps: 1, male } } };
}

/** Ein Stück, das als Schleife läuft. */
export function bewegt(id: string, frames: number, fps: number, male: (i: number, n: number) => Ebenen, rest: Rest = {}): Stueck {
  return { id: `eisen/${id}`, ...rest, bewegungen: { ruhe: { frames, fps, male } } };
}

/** Familie gleichartiger Stücke `<name>-1`, `<name>-2` …: Das Spiel wählt daraus nach dem Ort. */
export const familie = <T>(name: string, liste: readonly T[], male: (q: T) => Ebenen, rest: Rest = {}): Stueck[] =>
  liste.map((q, i) => ruhend(`${name}-${i + 1}`, () => male(q), rest));

/** Farbe mit Helligkeit. */
export const getoent = (f: (x: number, y: number) => RGB, k: number) => (x: number, y: number): RGB => {
  const c = f(x, y);
  return [c[0] * k, c[1] * k, c[2] * k];
};
