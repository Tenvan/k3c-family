// Maße und Farben des Königs zu Pferd. Gemalt wird in Einheiten: Boden y = 1000, Kronenspitze um y = 0, y nach unten, Blick nach rechts.
import { fbm, glatt, hex, MASSSTAB, mix3, type RGB } from '../../core';

/** Bildpunkte je Einheit: Der König ist mit Krone 172 Punkte hoch. */
export const FAKTOR = 0.17;
/** Units des Spiels je Einheit. */
export const JE_UNIT = FAKTOR / MASSSTAB;
/** Punkte des Malblatts je Bildpunkt. */
export const FEIN = 4;
/** Fußpunkt: Boden unter der Sattelmitte. */
export const FUSS: [number, number] = [560, 1000];
export const TAU = Math.PI * 2;

export const FELL = hex('#8a5230');
export const FELL_DUNKEL = hex('#5b3320');
const FELL_HELL = hex('#b57442');
export const SCHWARZ = hex('#241a1c');
export const GOLD = hex('#e8b44a');
export const GOLD_HELL = hex('#f6d27a');
export const LEDER = hex('#4a2d1e');
export const RIEMEN = hex('#2a1a14');
export const STIEFEL = hex('#33231f');
export const HANDSCHUH = hex('#7a4f34');
export const PELZ: RGB = [1.02, 0.96, 0.86];
/** Das Bild speichert höchstens 1 je Kanal; heller als hier verlöre die Haut ihren Ton. */
export const HAUT: RGB = [1, 0.84, 0.66];
export const HAAR = hex('#38231a');
export const BART = hex('#4d2f20');
export const EISEN = hex('#8d95a0');

/** Farbpaar eines Stoffs: außen und in den Falten. */
export type Paar = [RGB, RGB];
/** Stoffe in Spielerfarbe: jeweils König (blau) und Spieler 2 (weinrot). */
export const STOFFE = {
  umhang: [[hex('#1d3f94'), hex('#0e1c4e')], [hex('#a6283c'), hex('#5a1628')]],
  rock: [[hex('#33508a'), hex('#1f3158')], [hex('#873648'), hex('#4e1c2a')]],
  schild: [[hex('#2750b4'), hex('#132a6c')], [hex('#a52a3a'), hex('#5a1422')]],
} satisfies Record<string, [Paar, Paar]>;
export type Stoff = keyof typeof STOFFE;
export const UMHANG = STOFFE.umhang[0];
export const TUCH = STOFFE.rock[0][0];
export const SCHABRACKE: Paar = [hex('#74202c'), hex('#471019')];

/** Fell an einer Stelle der Ruhelage; die Beine laufen nach unten ins Schwarz. */
export function fell(x: number, y: number, hell = 1): RGB {
  const n = fbm(x / 60, y / 60, 3, 4) - 0.5, c = mix3(FELL, n > 0 ? FELL_HELL : FELL_DUNKEL, Math.abs(n) * 0.9);
  return mix3([c[0] * hell, c[1] * hell, c[2] * hell], SCHWARZ, glatt(760, 900, y) * 0.85);
}
/** Fell der abgewandten Seite: kühler und dunkler. */
export const fellFern = (x: number, y: number): RGB => mix3(fell(x, y, 0.62), hex('#2a3038'), 0.35);
