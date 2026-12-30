// Bewegung des Körpers je Gang und die Abbildungen von Pferderumpf, Hals und Oberkörper des Reiters.
import { glatt, klemme, mix } from '../../core';
import { um, type Abb, type P2 } from './chain';
import { TAU } from './measures';

export type Gang = 'stand' | 'schritt' | 'trab' | 'galopp';

/** Winkel in rad, + = nach vorn unten; dy + = tiefer. bieg = Rücken, lehn und nick = Oberkörper und Kopf des Reiters, sy = Reiter im Sattel, tief 0..1 = Hals zum Boden gestreckt: Er knickt
 * schon an der Schulter und wird länger. */
export interface Koerper { dx: number; dy: number; neig: number; bieg: number; hals: number; kopf: number; lehn: number; sy: number; nick: number; tief: number }
/** Hufstellung im Stand: Versatz, Höhe, Hufwinkel, Beugung des Beins 0..1. */
export interface Hufstellung { x: number; y: number; w: number; s: number }
/** Zusatz einer Geste über der Haltung `stand`: Körper, Wind in Umhang, Schweif und Mähne, Hand, Hufe, Ohren. */
export interface Zusatz {
  koerper: (p: number) => Partial<Koerper>; wind: number; schweif: number; maehne: number; hand: (h: P2, T: Abb) => P2;
  /** 1 = Ellbogen unten, -1 = oben. */
  seite?: number; hufV?: Hufstellung; hufH?: Hufstellung; ohr?: P2;
}

/** Mittelwert, Ausschlag, Schwünge je Umlauf, Lage des höchsten Werts. */
type Welle = [number, number, number, number];
const KOERPER: Record<Gang, Partial<Record<keyof Koerper, Welle>>> = {
  stand: { dy: [0, 2.2, 1, 0.2], hals: [0, 0.012, 1, 0.35], kopf: [0, 0.02, 1, 0.6], lehn: [0, 0.006, 1, 0.4], sy: [0, 1.6, 1, 0.32], nick: [0, 0.012, 1, 0.55] },
  schritt: {
    dx: [0, 5, 2, 0.3], dy: [0, 6, 2, 0.12], neig: [0, 0.012, 2, 0.62], bieg: [0, 0.01, 2, 0.4], hals: [0.03, 0.05, 2, 0.72], kopf: [-0.02, -0.03, 2, 0.82],
    lehn: [0.012, 0.018, 2, 0.4], sy: [0, 2, 2, 0.2], nick: [0, 0.02, 2, 0.55],
  },
  trab: {
    dy: [-3, 15, 2, 0.4], neig: [0, 0.008, 2, 0.1], bieg: [0, 0.012, 2, 0.3], hals: [0.02, 0.022, 2, 0.52], kopf: [-0.02, 0.03, 2, 0.62],
    lehn: [0.05, 0.02, 1, 0.7], sy: [-8, -9, 1, 0.72], nick: [0, 0.025, 2, 0.55],
  },
  galopp: {
    dx: [0, 6, 1, 0.7], dy: [-4, 25, 1, 0.36], neig: [0, 0.062, 1, 0.6], bieg: [0, 0.07, 1, 0.86], hals: [0.12, 0.075, 1, 0.42], kopf: [-0.13, -0.05, 1, 0.5],
    lehn: [0.13, 0.035, 1, 0.45], sy: [-6, 7, 1, 0.5], nick: [0, 0.03, 1, 0.5],
  },
};

export function koerper(gang: Gang, p: number, geste?: Zusatz): Koerper {
  const k: Koerper = { dx: 0, dy: 0, neig: 0, bieg: 0, hals: 0, kopf: 0, lehn: 0, sy: 0, nick: 0, tief: 0 }, dazu = geste?.koerper(p) ?? {};
  for (const n of Object.keys(k) as (keyof Koerper)[]) {
    const [m, a, takt, lage] = KOERPER[gang][n] ?? [0, 0, 1, 0];
    k[n] = m + a * Math.cos(TAU * (takt * p - lage)) + (dazu[n] ?? 0);
  }
  return k;
}

/** Rumpf: verschieben, neigen und den Rücken biegen; über Kruppe und Brust hinaus geradeaus weiter. */
export const rumpfAbb = (k: Koerper): Abb => (x, y) => {
  const X = x - 560, Y = y - 560, w = k.neig + (k.bieg * klemme(X, -330, 300)) / 350;
  let t = X * X;
  if (X < -330) t = X * -660 - 108900;
  else if (X > 300) t = X * 600 - 90000;
  return [x - w * Y + k.dx, y + k.neig * X + (k.bieg * t) / 700 + k.dy];
};

const HALSWURZEL: P2 = [775, 430];
const SITZ: P2 = [600, 430];
/** 0 im Rumpf, 1 am Genick. */
const halsLage = (x: number, y: number) => glatt(-0.18, 1.04, ((x - 770) * 140 - (y - 440) * 190) / 55700);
/** Lage längs des Halses in Halslängen: 0 an der Wurzel, 1 am Genick. */
const halsweit = (x: number, y: number) => ((x - 770) * 140 - (y - 440) * 190) / 55700;
/** So viel länger ist der ganz gestreckte Hals. */
const STRECKUNG = 0.42;
/** Der gesenkte Hals dreht sich weiter unten und streckt sich in seiner Richtung. */
function gestreckt(k: Koerper, x: number, y: number): P2 {
  const t = halsweit(x, y), lage = mix(halsLage(x, y), glatt(-0.3, 0.62, t), k.tief), lang = STRECKUNG * k.tief * klemme(t, 0, 1.2) ** 1.3;
  return um(x + 140 * lang, y - 190 * lang, HALSWURZEL, HALSWURZEL, k.hals * lage);
}
export const halsAbb = (k: Koerper, R: Abb): Abb => (x, y) => R(...(k.tief ? gestreckt(k, x, y) : um(x, y, HALSWURZEL, HALSWURZEL, k.hals * halsLage(x, y))));
export const reiterAbb = (k: Koerper, R: Abb): Abb => {
  const [sx, sy] = R(...SITZ);
  return (x, y) => um(x, y, SITZ, [sx, sy + k.sy], k.lehn + k.neig * 0.4);
};
