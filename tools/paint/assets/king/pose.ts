// Haltung des Königs zu Pferd in einem Bild: je Körperteil eine Abbildung aus der Ruhelage des Vorbilds.
import { glatt, klemme, mix } from '../../core';
import { halsAbb, koerper, reiterAbb, rumpfAbb, type Gang, type Zusatz } from './body';
import { frac, Kette, knick, um, umkehr, zwischen, type Abb, type P2 } from './chain';
import { umhangAbb, schweifAbb } from './flow';
import { beine, type Beine } from './legs';
import { TAU } from './measures';

export interface Haltung extends Beine {
  gang: Gang; phase: number;
  /** Hals zum Boden gestreckt, 0..1. */
  tief: number;
  /** Rumpf, Hals, Pferdekopf, Oberkörper, Kopf des Königs, Waffenrock, Umhang, Schweif, Schabracke. */
  R: Abb; N: Abb; K: Abb; T: Abb; TK: Abb; Q: Abb; U: Abb; W: Abb; D: Abb;
  arm: Kette; hand: P2; ohr: P2;
  /** Mähne: k = 0 am Kamm, 1 an der Strähnenspitze. */
  maehne: (x: number, y: number, k: number) => P2;
  /** Stärke einer Umhangfalte und Schwung einer Franse. */
  falte: (i: number) => number; franse: (i: number) => number;
  /** Zurück in die Ruhelage, für die Farbmuster: Hals und Rumpf, Pferdekopf, Umhang, Oberkörper, Kopf des Königs, Schabracke. */
  rN: Abb; rK: Abb; rU: Abb; rT: Abb; rTK: Abb; rD: Abb;
}

const GENICK: P2 = [915, 240];
const NACKEN: P2 = [600, 186];
/** Wie stark der Gang Stoff und Mähne bewegt. */
const LAUF: Record<Gang, number> = { stand: 0, schritt: 0.35, trab: 0.7, galopp: 1 };
const MAEHNE: Record<Gang, number> = { stand: 2, schritt: 4, trab: 9, galopp: 15 };
const ARM: P2[] = [[584, 220], [606, 336], [726, 334]];

function maehnenschwung(gang: Gang, p: number, N: Abb, wind: number): Haltung['maehne'] {
  const n = gang === 'trab' || gang === 'schritt' ? 2 : 1, l = LAUF[gang], amp = MAEHNE[gang];
  return (x, y, k) => {
    const [X, Y] = N(x, y), w = Math.sin(TAU * (n * p - 0.25 - x / 700)), flatter = (v: number) => Math.sin(TAU * (3 * p - v - x / 260));
    return [
      X - k * (wind * (58 + 20 * flatter(0)) + l * l * 26 + amp * w),
      Y - k * (wind * (84 + 24 * flatter(0.2)) + l * l * 16 + l * 9 * Math.sin(TAU * (n * p - 0.05 - x / 700))),
    ];
  };
}

/** Arm: Schulter am Oberkörper, Hand zwischen Oberkörper und Pferdehals, wo die Zügel liegen. */
function armkette(T: Abb, N: Abb, geste?: Zusatz): { arm: Kette; hand: P2 } {
  const S = T(...ARM[0]), h1 = T(726, 334), h2 = N(740, 338), zuegel: P2 = zwischen(h1, [h2[0] - 14, h2[1] - 4], 0.55), hand = geste ? geste.hand(zuegel, T) : zuegel;
  const ellbogen = zwischen(knick(S, hand, 118.07, 120.02, -1), knick(S, hand, 118.07, 120.02, 1), ((geste?.seite ?? 1) + 1) / 2);
  return { arm: new Kette(ARM, [S, ellbogen, hand]), hand };
}

function ohren(gang: Gang, p: number): P2 {
  if (gang === 'galopp') return [-0.3, -0.26];
  if (gang !== 'stand') return [0.04 * Math.sin(TAU * p), 0.04 * Math.cos(TAU * p)];
  const zuck = (a: number, b: number, c: number, d: number) => glatt(a, b, p) * (1 - glatt(c, d, p));
  return [0.34 * zuck(0.5, 0.56, 0.62, 0.72) - 0.12 * zuck(0.2, 0.26, 0.3, 0.4), -0.2 * zuck(0.1, 0.16, 0.28, 0.36)];
}

export function haltung(gang: Gang, phase: number, geste?: Zusatz): Haltung {
  const p = frac(phase), k = koerper(gang, p, geste), l = LAUF[gang], R = rumpfAbb(k), N = halsAbb(k, R), T = reiterAbb(k, R), g0 = N(...GENICK), n0 = T(...NACKEN);
  const kw = k.neig + k.hals + k.kopf, tw = (k.lehn + k.neig * 0.4) * 0.35 + k.nick, K: Abb = (x, y) => um(x, y, GENICK, g0, kw), TK: Abb = (x, y) => um(x, y, NACKEN, n0, tw);
  const Q: Abb = (x, y) => {
    const t = glatt(340, 500, y), [X, Y] = zwischen(T(x, y), R(x, y), t);
    return [X - l * 7 * t * (1 + Math.sin(TAU * (p * 2 - 0.1) + x / 60)) * glatt(620, 520, x), Y];
  };
  const D: Abb = (x, y) => {
    const [X, Y] = R(x, y), t = glatt(430, 640, y);
    return [X - l * 6 * t * (1 + Math.sin(TAU * (2 * p - 0.2))), Y - l * 3 * t * Math.sin(TAU * 2 * p + x / 50)];
  };
  const U = umhangAbb(gang, p, geste), W = schweifAbb(gang, p, geste);
  return {
    gang, phase: p, tief: k.tief, R, N, K, T, TK, Q, U, W, D, ...armkette(T, N, geste), ...beine(gang, p, R, geste),
    ohr: geste?.ohr ?? ohren(gang, p), maehne: maehnenschwung(gang, p, N, geste?.maehne ?? 0),
    falte: (i) => 1 + l * 0.28 * Math.sin(TAU * (p + i * 0.19)), franse: (i) => (gang === 'stand' ? 0.5 : 5 * l + 1) * Math.sin(TAU * (2 * p - 0.3) + i * 0.35),
    rN: umkehr(N, [150, 100, 1080, 800]), rK: (x, y) => um(x, y, g0, GENICK, -kw), rU: umkehr(U, [-340, 80, 640, 760]),
    rT: umkehr(T, [440, 0, 760, 560], 6), rTK: (x, y) => um(x, y, n0, NACKEN, -tw), rD: umkehr(D, [440, 360, 760, 700], 10),
  };
}

/** Nur Hand und Arm im Stand mit Geste, ohne den Rest der Haltung (für Merkpunkte und Bahnen). */
export function handort(p: number, geste: Zusatz): { arm: Kette; hand: P2; T: Abb } {
  const k = koerper('stand', p, geste), R = rumpfAbb(k), T = reiterAbb(k, R);
  return { ...armkette(T, halsAbb(k, R), geste), T };
}

/** Rock und Knie: am Reiter die Hüfte, ab dem Knie das Pferd. */
export const beinAbb = (h: Haltung): Abb => (x, y) => zwischen(h.T(x, y), h.R(x, y), glatt(560, 700, x));
/** Abgewandte Standbeine: oben am Rumpf, die Hufe bleiben stehen. */
export const standbeinAbb = (h: Haltung): Abb => (x, y) => zwischen([x, y], h.R(x, y), glatt(900, 640, y));
/** Haar: im Nacken bleibt es auf dem Kragen liegen. */
export const haarAbb = (h: Haltung): Abb => (x, y) => zwischen(h.TK(x, y), h.T(x, y), glatt(130, 190, y) * 0.6);
/** Zügel zwischen Hand und Gebiss; `los` = 1 löst sie von der Hand und legt sie auf den Hals. */
export function zuegelAbb(h: Haltung, los: number): Abb {
  const hand = zwischen(h.arm.punkt(738, 338, 1), h.N(760, 330), los), gebiss = h.K(1006, 408);
  return (x, y) => {
    const t = klemme((x - 738) / 268);
    return [x + mix(hand[0] - 738, gebiss[0] - 1006, t), y + mix(hand[1] - 338, gebiss[1] - 408, t)];
  };
}
