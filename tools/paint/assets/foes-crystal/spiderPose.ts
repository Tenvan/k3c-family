// Kristallspinne: Haltung und Gerippe. Einheit rund 0,1 Bildpunkt, Boden y = 0, Blick nach rechts. Die Beine rechnen im Raum:
// Sie spreizen sich zum Betrachter hin und von ihm weg, darum stimmt ihre Verkürzung in jeder Lage.
import { klemme, mix } from '../../core';
import { kreuz, type Abb, type P2 } from '../foes/rig';

/** Beine: Paar 1 vorn bis 4 hinten; n = nah, f = fern. */
export const BEINE = ['n1', 'n2', 'n3', 'n4', 'f1', 'f2', 'f3', 'f4'] as const;
export type Bein = (typeof BEINE)[number];
export interface Pose extends Record<string, number> {
  /** Brust: Versatz, Neigung in Grad (+ = vorn tief); Hinterleib und Kopf dazu, Hinterleib gebläht. */
  x: number; y: number; neig: number; leib: number; blaeh: number; kopf: number;
  /** Klingenbeine gehoben 0..1, Winkel ihrer Schenkel und Schienen über der Waagrechten in Grad; das ferne steht um `spreiz` steiler. */
  heb: number; ho: number; hu: number; spreiz: number;
  /** Klauen 0 zu .. 1 gespreizt, Glut 0..1, Phase, Sekunden seit dem Zerspringen. */
  klaue: number; glut: number; ph: number; bruch: number;
}
/** Fußpunkte im Stand: Lage im Bild und Abstand zur Mitte in die Tiefe. */
export const FUSS: Record<Bein, number> = { n1: 760, n2: 80, n3: -290, n4: -730, f1: 610, f2: 260, f3: -420, f4: -810 };
const TIEFE: Record<Bein, number> = { n1: 150, n2: 330, n3: 300, n4: 130, f1: -150, f2: -280, f3: -300, f4: -130 };
/** Ferne Füße stehen etwas höher im Bild. */
export const HOCH = (b: Bein) => (b[0] === 'f' ? -26 : 0);
export const fuss = (b: Bein, dx: number, y = 0): Partial<Pose> => ({ [`${b}x`]: FUSS[b] + dx, [`${b}y`]: HOCH(b) + y });
export const alle = (dx: number): Partial<Pose> => Object.assign({}, ...BEINE.map((b) => fuss(b, dx)));
/** Lässt ein Bein wegknicken: 0 trägt, 1 liegt. */
export const faellt = (b: Bein, k: number): Partial<Pose> => ({ [`${b}f`]: k });
export const STAND = { x: 0, y: 0, neig: 0, leib: 0, blaeh: 0, kopf: 0, heb: 0, ho: 30, hu: 70, spreiz: 25, ...Object.assign({}, ...BEINE.map((b) => faellt(b, 0))), klaue: 0.3, glut: 1, ph: 0, bruch: 0, ...alle(0) } as Pose;

const HUEFTE: Record<Bein, P2> = { n1: [118, 14], n2: [42, 30], n3: [-36, 30], n4: [-104, 12], f1: [106, -30], f2: [34, -36], f3: [-40, -36], f4: [-106, -30] };
/** Schenkel und Schiene je Beinpaar: Die mittleren Paare sind länger, ihre Knie ragen über die äußeren hinaus. */
const LANG: P2[] = [[505, 760], [590, 850], [570, 820], [500, 730]];
/** Wie flach der Schenkel eines weggeknickten Beins liegt (Grad) und wie weit es im Bild ausgreift. */
const LIEGT: P2[] = [[16, 0.68], [30, 0.5], [24, -0.55], [12, -0.68]];
const GRAD = Math.PI / 180;
export interface Glied { huefte: P2; knie: P2; fuss: P2 }
export interface Gerippe { o: Pose; K: Abb; leib: Abb; kopf: Abb; bein: Record<Bein, Glied> }

/** Bein als Winkel in seiner lotrechten Ebene: Schenkel und Schiene über der Waagrechten, dazu die Verkürzung der Ebene im Bild. */
interface Winkel { auf: number; ab: number; kurz: number }
/** Das Knie steht über der Strecke Hüfte → Fuß. */
function winkel([hx, hy]: P2, [fx, fy]: P2, tief: number, [l1, l2]: P2): Winkel {
  const dx = fx - hx, dy = fy - hy, weit = Math.hypot(dx, tief), d = Math.min(Math.hypot(weit, dy), (l1 + l2) * 0.995), auf = Math.atan2(-dy, weit) + Math.acos(klemme((l1 ** 2 + d * d - l2 ** 2) / (2 * l1 * d), -1, 1));
  return { auf, ab: Math.atan2(-dy - Math.sin(auf) * l1, weit - Math.cos(auf) * l1), kurz: dx / weit };
}
const punkt = ([x, y]: P2, w: number, l: number, kurz: number): P2 => [x + Math.cos(w) * l * kurz, y - Math.sin(w) * l];

function glied(o: Pose, b: Bein, huefte: P2): Glied {
  const p = Number(b[1]) - 1, [l1, l2] = LANG[p], boden = Math.min(HOCH(b), o[`${b}y`]), w = winkel(huefte, [o[`${b}x`], boden], TIEFE[b] * 0.85, LANG[p]), faell = o[`${b}f`], heb = p === 0 ? o.heb : 0;
  if (faell > 0) {
    // Weggeknickt: Der Schenkel sinkt, der Fuß rutscht am Boden nach außen
    const [flach, aus] = LIEGT[p], auf = mix(w.auf, flach * GRAD, faell), kurz = mix(w.kurz, aus, faell), knie = punkt(huefte, auf, l1, kurz);
    return { huefte, knie, fuss: punkt(knie, -Math.asin(klemme((HOCH(b) - knie[1]) / l2, -0.98, 0.98)), l2, kurz) };
  }
  const steil = b === 'f1' ? o.spreiz : 0, auf = mix(w.auf, (o.ho + steil * 0.3) * GRAD, heb), ab = mix(w.ab, (o.hu + steil) * GRAD, heb), kurz = mix(w.kurz, 0.95, heb), knie = punkt(huefte, auf, l1, kurz);
  return { huefte, knie, fuss: heb > 0 ? punkt(knie, ab, l2, kurz) : [o[`${b}x`], boden] };
}

export function gerippe(o: Pose): Gerippe {
  const K = kreuz([70 + o.x, -385 + o.y], o.neig), leib = kreuz(K(-120, -26), o.neig * 0.7 + o.leib), kopf = kreuz(K(206, 24), o.neig + o.kopf);
  return { o, K, leib, kopf, bein: Object.fromEntries(BEINE.map((b) => [b, glied(o, b, K(...HUEFTE[b]))])) as Record<Bein, Glied> };
}
/** Mitte des Hinterleibs. */
export const bauch = (g: Gerippe): P2 => g.leib(-262, -74);
/** Herzstein auf der Flanke. */
export const herzort = (g: Gerippe): P2 => g.leib(-232, -52);
