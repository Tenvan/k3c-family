// Schädel des Skeletts, halb zum Betrachter gedreht: hohe Kalotte, zwei Augenhöhlen, Nasenloch, lückige Zähne. K = Kopfkreuz: x zur Nase, y nach unten.
import { glied, hex, kurve, mix3, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import { BLEICH, gebein, HOHL, TIEF } from './skeletonBones';

const ZAHN = hex('#cbb988');
/** Der Kiefer fällt weit herunter: Grad bei `maul` = 1. */
const KLAPP = 30;
const DREHPUNKT: [number, number] = [-22, 34];

/** Unterkiefer mit Zahnreihe; J dreht sich um das Kiefergelenk. */
function kiefer(b: Fellblatt, J: Abb, f: Farbe): void {
  b.feinform(kurve(F([[-40, 26], [-14, 22], [0, 60], [34, 80], [84, 82], [112, 72], [120, 84], [112, 112], [86, 124], [36, 118], [-6, 100], [-32, 66]], J)), { f, rund: 17, ao: 0.5, lk: 0.92, win: 0.3 }, 0.75);
  b.wulst(glied(G([[0, 84, 6], [40, 100, 7], [92, 102, 6]], J)), -0.5, 8, -0.16);
  for (const [i, x] of [30, 46, 62, 78, 93, 106].entries()) if (i !== 2) b.haar(G([[x, 82, 7], [x + 1, 58 + (i % 3) * 3, 4]], J), ZAHN, ZAHN, { fein: 0.8, nk: 0.8 });
}

function schaedel(b: Fellblatt, K: Abb, f: Farbe): void {
  const fein = (p: Pt[], farbe: Farbe | RGB, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f: farbe, rund, ao, lk, win: 0.5 }, 0.8);
  for (const [i, x] of [34, 50, 66, 81, 95, 107].entries()) if (i !== 4) b.haar(G([[x, 46, 7.5], [x + 1, 71 - (i % 2) * 4, 4]], K), ZAHN, ZAHN, { fein: 0.8, nk: 0.8 });
  fein([[-98, -8], [-104, -62], [-74, -112], [-14, -136], [52, -130], [98, -98], [110, -58], [106, -26], [116, 2], [124, 30], [118, 52], [82, 57], [40, 54], [20, 34], [-10, 38], [-34, 44], [-72, 36]], f, 46, 0.6);
  // Schläfe, Jochbogen, Brauen
  b.wulst(glied(G([[-50, -30, 30], [-20, -4, 22]], K)), -0.5, 24, -0.14).wulst(glied(G([[-40, 18, 9], [6, 16, 11], [46, 18, 10], [74, 34, 7]], K)), 0.9, 10, 0.16).wulst(glied(G([[10, -54, 9], [48, -62, 12], [82, -50, 9], [112, -54, 6]], K)), 0.9, 11, 0.2);
  fein([[10, -34], [24, -48, 1], [56, -46], [74, -30], [70, -4], [48, 10], [22, 4], [10, -14]], HOHL, 9, 0, 0.3);
  fein([[92, -40, 1], [108, -40], [111, -22], [106, -2], [94, -6], [89, -22]], HOHL, 7, 0, 0.3);
  fein([[86, 8, 1], [96, 22], [98, 34, 1], [86, 30], [76, 34, 1], [78, 20]], HOHL, 5, 0, 0.35);
  // Sprung in der Kalotte mit ausgebrochenem Splitter, Risse am Jochbein
  fein([[-46, -118, 1], [-26, -124], [-18, -106, 1], [-32, -92], [-44, -102, 1]], HOHL, 6, 0, 0.35);
  for (const p of [[[-30, -96, 4.5], [-18, -76, 4], [-30, -60, 3], [-20, -42, 1]], [[-20, -108, 4], [6, -98, 3.4], [18, -106, 2.6], [34, -96, 0.8]], [[54, 14, 3], [48, 28, 2.6], [54, 42, 0.8]]]) b.strich(G(p as [number, number, number][], K), TIEF, { lk: 0.7 });
}

/** Augen in den Höhlen: nah und fern. */
export const AUGEN = [{ u: 44, v: -20, l: 14 }, { u: 101, v: -22, l: 9 }];

export function kopf(b: Fellblatt, K: Abb, maul: number): void {
  const f = gebein(K(0, 0), 44, mix3(BLEICH, hex('#efe6c8'), 0.45)), g = kreuz(DREHPUNKT, maul * KLAPP), J: Abb = (x, y) => K(...g(x - DREHPUNKT[0], y - DREHPUNKT[1]));
  // Dunkler Rachen zwischen den Kiefern
  b.form(kurve([...F([[-20, 30], [40, 48], [108, 46]], K), ...F([[104, 84], [40, 86], [-14, 56]], J)]), { f: HOHL, rund: 10, ao: 0, lk: 0.3 });
  kiefer(b, J, f);
  schaedel(b, K, f);
}
