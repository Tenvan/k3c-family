// Raumgerippe der Fledermaus. Körperachsen: x nach vorn, y nach oben, z zum nahen Flügel. Sie dreht sich halb zum Betrachter, darum sind beide Flügel zu sehen.
import { klemme, mix } from '../../core';
import { kreuz, type Abb, type P2 } from '../foes/rig';

export type P3 = [number, number, number];
/** Haltung in Zahlen, Winkel in Grad. Der Ort ist die Brustmitte in Einheiten ab Fußpunkt, y nach unten. */
export interface Flughaltung extends Record<string, number> {
  x: number; y: number;
  /** Nase hoch (+), Rolle (+ hebt den nahen Flügel), Drehung zum Betrachter. */
  nick: number; roll: number; gier: number;
  /** Schlagwinkel von Arm und Hand des Flügels, + ist hoch; `schief` nimmt der ferne Flügel zusätzlich. */
  arm: number; hand: number; schief: number;
  /** Faltung 0 gestreckt … 1 angelegt, Pfeilung nach hinten, Bauch der Flughaut durch die Luft (+ nach oben). */
  falt: number; pfeil: number; bauch: number;
  /** Kopf gegen den Leib gedreht, Maul, Ohren angelegt, Beine (0 angezogen, 1 ausgestreckt). */
  kw: number; maul: number; ohr: number; bein: number;
  /** Hals nach vorn gestreckt, in Einheiten. */
  hals: number;
}
export const SCHWEBE: Flughaltung = { x: 0, y: -900, nick: 26, roll: 0, gier: 42, arm: 0, hand: 0, schief: 0, falt: 0, pfeil: 0, bauch: 0, kw: 0, maul: 0.25, ohr: 0, bein: 0.2, hals: 0 };

/** `oben` = der Betrachter sieht die Oberseite der Flughaut. */
export interface Fluegel { schulter: P2; ellbogen: P2; gelenk: P2; daumen: P2; spitzen: P2[]; fuss: P2; oben: boolean }
export interface Fluggerippe { h: Flughaltung; ort: (p: P3) => P2; kopf: Abb; kopfW: number; nah: Fluegel; fern: Fluegel; fuesse: P2[] }

const GRAD = Math.PI / 180;
/** Blick leicht von oben. */
const HOEHE = 25 * GRAD;
/** Kopf gegen den Leib vergrößert, damit das Gesicht in Spielgröße zu lesen ist. */
const KOPF = 1.2;
/** Der Flügel in seiner Ebene, gestreckt und angelegt: [nach außen, nach vorn]. */
const GESTRECKT = { ellbogen: [128, -46], gelenk: [262, 66], daumen: [270, 122], spitzen: [[566, 6], [520, -196], [372, -288], [196, -262]] };
const ANGELEGT = { ellbogen: [74, -78], gelenk: [120, 96], daumen: [132, 140], spitzen: [[262, -190], [214, -288], [152, -306], [84, -268]] };
const dreh = (a: number, b: number, w: number): P2 => [a * Math.cos(w * GRAD) - b * Math.sin(w * GRAD), a * Math.sin(w * GRAD) + b * Math.cos(w * GRAD)];

/** So viel der Hauttiefe bleibt zu sehen, wenn der Flügel mit der Kante zum Betrachter steht. */
const MINDEST = 0.42;

/** Körperpunkt → Bild. */
function abbildung(h: Flughaltung): (p: P3) => P2 {
  const cg = Math.cos(h.gier * GRAD), sg = Math.sin(h.gier * GRAD), ck = Math.cos(HOEHE), sk = Math.sin(HOEHE);
  return ([x0, y0, z0]) => {
    const [y1, z] = dreh(y0, -z0, -h.roll), [x, y] = dreh(x0, y1, h.nick), Z = -z, tief = x * sg + Z * cg, s = 1 + tief / 2600;
    return [h.x + (x * cg - Z * sg) * s, h.y + (-y * ck + tief * sk) * s];
  };
}

/** Abstand des Punkts q von der Linie a → b im Bild, mit Vorzeichen. */
const quertiefe = (a: P2, b: P2, q: P2) => ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]));

function fluegel(h: Flughaltung, ort: (p: P3) => P2, seite: number): Fluegel {
  const arm = h.arm + (seite < 0 ? h.schief : 0), hand = h.hand + (seite < 0 ? h.schief : 0), k = klemme(h.falt), lage = (g: number[], a: number[]): P2 => dreh(mix(g[1], a[1], k), mix(g[0], a[0], k), h.pfeil).reverse() as P2;
  const uw = lage(GESTRECKT.gelenk, ANGELEGT.gelenk)[0];
  // Die Spitzen biegen sich über die Hand hinaus nach: Sie laufen dem Schlag hinterher
  const raum = ([u, v]: P2, luft: number): P2 => {
    const innen = Math.min(u, uw), aussen = Math.max(0, u - uw), a = arm * GRAD, b = (hand + (hand - arm) * 0.3 * (aussen / 300)) * GRAD, hoch = luft * klemme(-v / 280, 0, 1.2);
    return ort([26 + v, 34 + innen * Math.sin(a) + aussen * Math.sin(b) + hoch, seite * (40 + innen * Math.cos(a) + aussen * Math.cos(b))]);
  };
  const schulter = ort([26, 34, seite * 34]), fuss = ort([-168, -14, seite * 40]);
  // Steht der Flügel mit der Kante zum Betrachter, dreht er sich um den Unterarm, bis wieder Haut zu sehen ist
  const tiefe = (luft: number) => quertiefe(raum(lage(GESTRECKT.gelenk, ANGELEGT.gelenk), luft), raum(lage(GESTRECKT.spitzen[0], ANGELEGT.spitzen[0]), luft), raum(lage(GESTRECKT.spitzen[2], ANGELEGT.spitzen[2]), luft));
  const roh = tiefe(h.bauch), soll = MINDEST * 288 * klemme(1 - k * 1.3), seh = Math.sign(roh) || 1, luft = Math.abs(roh) < soll ? h.bauch + ((seh * soll - roh) / ((tiefe(h.bauch + 40) - roh) / 40 || 1)) : h.bauch;
  const gelenk = raum(lage(GESTRECKT.gelenk, ANGELEGT.gelenk), luft), spitzen = GESTRECKT.spitzen.map((s, i) => raum(lage(s, ANGELEGT.spitzen[i]), luft));
  // Umlaufsinn von Schulter, Spitze und Fuß im Bild sagt, welche Seite der Flughaut zu sehen ist
  const kreuzung = (spitzen[1][0] - schulter[0]) * (fuss[1] - schulter[1]) - (spitzen[1][1] - schulter[1]) * (fuss[0] - schulter[0]);
  return { schulter, ellbogen: raum(lage(GESTRECKT.ellbogen, ANGELEGT.ellbogen), luft), gelenk, daumen: raum(lage(GESTRECKT.daumen, ANGELEGT.daumen), luft), spitzen, fuss, oben: kreuzung * seite < 0 };
}

export function fluggerippe(h: Flughaltung): Fluggerippe {
  const ort = abbildung(h), hals = ort([150 + h.hals, 34, 0]), vorn = ort([250 + h.hals, 34, 0]), w = Math.atan2(vorn[1] - hals[1], vorn[0] - hals[0]) / GRAD;
  // Der Kopf nickt weniger als der Leib: Sie behält die Beute im Blick
  const kopfW = w * 0.45 + h.kw, K = kreuz(hals, kopfW), l = mix(40, 110, h.bein);
  return { h, ort, kopf: (x, y) => K(x * KOPF, y * KOPF), kopfW: kopfW * GRAD, nah: fluegel(h, ort, 1), fern: fluegel(h, ort, -1), fuesse: [1, -1].map((s) => ort([-190 - l * 0.35 * (1 - h.bein), -30 - l, s * 34])) };
}
