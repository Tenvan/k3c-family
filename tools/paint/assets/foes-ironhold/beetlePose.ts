// Eisenkäfer: Haltung und Gerippe. Einheit 0,1 Bildpunkt, Boden y = 0; der Panzer ist 770 hoch. Blick nach rechts.
import { klemme, mix } from '../../core';
import { knick, kreuz, TAU, type Abb, type P2 } from '../foes/rig';

/** Beine: Paar 1 vorn, 2 Mitte, 3 hinten; n = nah, f = fern. */
export const BEINE = ['n1', 'n2', 'n3', 'f1', 'f2', 'f3'] as const;
export type Bein = (typeof BEINE)[number];
export interface Pose extends Record<string, number> {
  /** Leib: Versatz und Neigung in Grad (+ = Nase tief), Kopf dazu, Zangen 0 zu .. 1 offen, Platten 0 dicht .. 1 gespreizt. */
  x: number; y: number; neig: number; kopf: number; zange: number; spalt: number;
  /** Fühler in Grad, Glut 0..1, Phase, eingerollte Beine beim Sterben. */
  fuehler: number; glut: number; ph: number; roll: number;
}
/** Fußpunkte im Stand. */
export const FUSS: Record<Bein, number> = { n1: 430, n2: -20, n3: -700, f1: 560, f2: 130, f3: -560 };
/** Ferne Füße stehen etwas höher im Bild: Der Käfer ist breit. */
export const HOCH: Record<Bein, number> = { n1: 0, n2: 0, n3: 0, f1: -26, f2: -26, f3: -26 };
export const fuss = (b: Bein, dx: number, y = 0): Partial<Pose> => ({ [`${b}x`]: FUSS[b] + dx, [`${b}y`]: HOCH[b] + y });
export const alle = (dx: number): Partial<Pose> => Object.assign({}, ...BEINE.map((b) => fuss(b, dx)));
export const STAND = { x: 0, y: 0, neig: 0, kopf: 0, zange: 0.35, spalt: 0.2, fuehler: 0, glut: 1, ph: 0, roll: 0, ...alle(0) } as Pose;

/** Hüften im Leibkreuz. */
const HUEFTE: Record<Bein, P2> = { n1: [110, 30], n2: [-130, 40], n3: [-380, 30], f1: [190, 0], f2: [-40, 6], f3: [-300, 0] };
/** Schenkel und Schiene. */
export const LANG: P2 = [325, 420];
export interface Glied { huefte: P2; knie: P2; fuss: P2 }
export interface Gerippe { o: Pose; K: Abb; kopf: Abb; bein: Record<Bein, Glied> }

/** Gliederwinkel der Fühler je nach Phase. */
export const wedel = (o: Pose, i: number) => o.fuehler + 9 * Math.sin(TAU * (o.ph + i * 0.31));

/** Das mittlere Bein spreizt sich auf den Betrachter zu: Sein Knie steht immer über der Hüfte, ein gehobener Fuß hebt es mit. */
const mittelknie = (h: P2, f: P2): P2 => [mix(h[0], f[0], 0.5) + 40, h[1] - 178 + 0.2 * Math.abs(f[0] - h[0]) + 0.34 * Math.min(0, f[1] + 20)];

export function gerippe(o: Pose): Gerippe {
  const K = kreuz([o.x, -250 + o.y], o.neig), kopf = kreuz(K(560, -70), o.neig + o.kopf), bein = {} as Record<Bein, Glied>;
  for (const b of BEINE) {
    const huefte = K(...HUEFTE[b]), paar = Number(b[1]), seite = paar === 3 ? -1 : 1, ziel: P2 = [o[`${b}x`], Math.min(HOCH[b], o[`${b}y`])];
    const einrollen = klemme(o.roll), f: P2 = [ziel[0] + (huefte[0] + (paar - 2) * -60 - ziel[0]) * einrollen, ziel[1] + (huefte[1] - 30 - ziel[1]) * einrollen * 0.5];
    bein[b] = { huefte, knie: paar === 2 ? mittelknie(huefte, f) : knick(huefte, f, LANG, seite), fuss: f };
  }
  return { o, K, kopf, bein };
}
