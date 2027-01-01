// Kamel: Haltung aus der des Standardpferds. Rumpf, Takt und Reiter bleiben, Hals, Kopf und Beine sind eigene: Es geht im Passgang, beide Beine einer Seite fast zugleich.
import { glatt, klemme, mix } from '../../core';
import type { Gang } from '../king/body';
import { frac, Kette, knick, um, winkel, type Abb, type P2 } from '../king/chain';
import { beine } from '../king/legs';
import { TAU } from '../king/measures';
import type { Haltung } from '../king/pose';

/** Ein Bein: Gelenkkette, Ballen, Ballenwinkel, wie hoch der Fuß gehoben ist (0..1). */
export interface Kamelbein { kette: Kette; fuss: P2; fw: number; heb: number }
export interface Kamel {
  h: Haltung;
  /** Rumpf, Hals, Kopf, Schweif. */
  R: Abb; N: Abb; K: Abb; W: Abb;
  vn: Kamelbein; vf: Kamelbein; hn: Kamelbein; hf: Kamelbein;
}

/** Halswurzel und Genick in Ruhe. */
const WURZEL: P2 = [868, 610];
const GENICK: P2 = [1034, 262];
/** Vorderbeine folgen dem Hinterbein derselben Seite mit diesem Verzug; beim Pferd sind es 0,25, 0,5 und 0,23 Umläufe. */
const VERZUG: Record<Exclude<Gang, 'stand'>, [soll: number, pferd: number]> = { schritt: [0.12, 0.25], trab: [0.04, 0.505], galopp: [0.23, 0.23] };

/** Drehung einer Abbildung an der Strecke a → b. */
const wendung = (m: Abb, a: P2, b: P2) => {
  const w = winkel(m(...a), m(...b)) - winkel(a, b);
  return Math.atan2(Math.sin(w), Math.cos(w));
};

export const VORN: P2[] = [[806, 600], [800, 806], [806, 938], [810, 978]];
export const HINTEN: P2[] = [[322, 520], [330, 588], [396, 716], [258, 806], [272, 938], [276, 978]];

interface Ort { x: number; boden: number; rel: number; hoch: number; w: number }
const fussAn = (o: Ort): P2 => [o.x + o.rel, o.boden - o.hoch];
/** Fessel über dem Ballen. */
const fessel = ([x, y]: P2, w: number, hinten: boolean): P2[] => {
  const v = hinten ? -6 : -4, m = (u: number, q: number): P2 => [x + u * Math.cos(w) - q * Math.sin(w), y + u * Math.sin(w) + q * Math.cos(w)];
  return [m(v, -62), m(0, -22)];
};

/** Vorderbein: im Stand eine Säule, beim Heben knickt das dicke Vorderfußwurzelgelenk. */
function vorderbein(R: Abb, o: Ort, dx: number): Kamelbein {
  const F = fussAn(o), heb = klemme(o.hoch / 60), [f1, f2] = fessel(F, o.w * 0.8, false), e = R(806, 600), S: P2 = [e[0] + dx + o.rel * 0.22, e[1] - 14 * heb];
  const d = Math.hypot(S[0] - f1[0], S[1] - f1[1]), l = Math.max(d * 1.0015, mix(d * 1.0015, 342, heb));
  return { kette: new Kette(VORN, [S, knick(S, f1, l * 0.61, l * 0.39, -1), f1, f2]), fuss: F, fw: o.w * 0.8, heb };
}
function hinterbein(R: Abb, o: Ort, dx: number): Kamelbein {
  const F = fussAn(o), heb = klemme(o.hoch / 60), [f1, f2] = fessel(F, o.w * 0.7, true), a = R(...HINTEN[0]), b = R(...HINTEN[1]);
  const A: P2 = [a[0] + dx, a[1]], H: P2 = [b[0] + dx + o.rel * 0.06, b[1]], w = 1.095 - klemme(o.rel / 420, -0.6, 0.5) - 0.32 * heb, K: P2 = [H[0] + Math.cos(w) * 144, H[1] + Math.sin(w) * 144];
  return { kette: new Kette(HINTEN, [A, H, K, knick(K, f1, 165, 134, 1), f1, f2]), fuss: F, fw: o.w * 0.7, heb };
}

export function kamel(h: Haltung): Kamel {
  const { R } = h, p = h.phase, steht = h.gang === 'stand', wR = wendung(R, [420, 560], [700, 560]);
  // Der lange Hals pendelt beim Gehen vor und zurück
  const pendel = steht ? 0.012 * Math.sin(TAU * (p - 0.2)) : (h.gang === 'galopp' ? 0.03 : 0.045) * Math.sin(TAU * ((h.gang === 'galopp' ? 1 : 2) * p - 0.3));
  // Beim Grasen reicht der lange Hals auch mit weniger Drehung zum Boden, dafür nickt der Kopf weiter
  const wN = (wendung(h.N, [775, 430], [915, 240]) - wR) * 1.15 * mix(1, 0.67, h.tief) + pendel, wK = wendung(h.K, [915, 240], [1050, 400]) * 0.9 * mix(1, 1.45, h.tief) - pendel * 0.4;
  const N: Abb = (x, y) => {
    const t = glatt(820, 960, x) * glatt(720, 500, y) * mix(0.75, 1.1, glatt(520, 260, y));
    return R(...um(x, y, WURZEL, WURZEL, wN * t));
  };
  const g = N(...GENICK), K: Abb = (x, y) => um(x, y, GENICK, g, wK);
  // Schweif kürzer als beim Pferd und weniger weit im Wind: An der Wurzel dreht er zurück, die Quaste behält ihre Form
  const w0 = h.W(262, 456), senken = (steht ? 0.11 : 0) - 0.6 * klemme((w0[0] - h.W(204, 628)[0]) / 150 - 0.3), W: Abb = (x, y) => {
    const [X, Y] = um(...h.W(x, 456 + (y - 556) * 0.86), w0, w0, senken * glatt(556, 600, y));
    return [X, Y + 100];
  };
  const verz = steht ? 0 : VERZUG[h.gang as Exclude<Gang, 'stand'>][1] - VERZUG[h.gang as Exclude<Gang, 'stand'>][0], vor = steht ? h : beine(h.gang, frac(p + verz), R);
  const ort = (b: Haltung['vf'], x: number, boden: number, null0: number): Ort => ({ x, boden, rel: b ? b.rel : 0, hoch: b ? null0 - b.huf[1] : 0, w: b ? b.hw : 0 });
  return {
    h, R, N, K, W, vn: vorderbein(R, ort(vor.vn, 812, 1000, steht ? 1003 : 1001), 0), vf: vorderbein(R, ort(vor.vf, steht ? 746 : 806, 992, 994), steht ? -30 : 0),
    hn: hinterbein(R, ort(h.hn, 278, 1000, 1001), 0), hf: hinterbein(R, ort(h.hf, steht ? 366 : 312, 992, 994), 34),
  };
}
