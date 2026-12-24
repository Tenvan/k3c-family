// Fledermaus: rüttelnder Schwebeflug, Streckenflug, Sturz auf die Beute mit Biss, Absturz.
import { klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { SCHWEBE, type Flughaltung } from './batPose';

/** Ein Flügelschlag zur Lage u: 0 = Flügel oben, abwärts gestreckt und schnell, aufwärts gefaltet. Die Hand läuft dem Arm nach. */
export function schlag(u: number, weite: number, mitte: number, falt: number): Pick<Flughaltung, 'arm' | 'hand' | 'falt' | 'bauch'> {
  // Abwärts dauert 0,45 des Schlags: Phase verzerren
  const p = ((u % 1) + 1) % 1, v = p < 0.45 ? (p / 0.45) * 0.5 : 0.5 + ((p - 0.45) / 0.55) * 0.5, auf = Math.max(0, Math.sin((v - 0.5) * 2 * Math.PI));
  return { arm: mitte + weite * welle(v), hand: mitte + weite * 1.3 * welle(v, 1, 0.13) - 14 * auf, falt: falt * auf ** 0.8, bauch: 60 * Math.sin(v * 2 * Math.PI) };
}

/** Schweben: Der Leib hebt sich mit jedem Abschlag und sackt, wenn die Flügel hochgehen. */
export function schwebt(u: number): Flughaltung {
  return { ...SCHWEBE, ...schlag(u, 44, 12, 0.5), y: SCHWEBE.y + 26 * welle(u, 1, 0.06), x: 5 * welle(u, 1, 0.3), nick: SCHWEBE.nick + 4 * welle(u, 1, 0.3), kw: 4 * welle(u, 1, 0.5), maul: 0.22 + 0.12 * welle(u, 1, 0.4), ohr: 0.05 + 0.08 * welle(u, 1, 0.2), bein: 0.3 + 0.12 * welle(u, 1, 0.55) };
}

/** Streckenflug: flach gestreckt, weite Schläge, Ohren im Wind. */
export function fliegt(u: number): Flughaltung {
  return { ...SCHWEBE, ...schlag(u, 52, 8, 0.62), y: SCHWEBE.y + 34 * welle(u, 1, 0.08), nick: 4 + 5 * welle(u, 1, 0.32), gier: 36, pfeil: 9 + 6 * welle(u, 1, 0.75), kw: -3 + 4 * welle(u, 1, 0.45), maul: 0.14, ohr: 0.42 + 0.1 * welle(u, 1, 0.3), bein: 0.05 };
}

/** Der Biss sitzt auf Bild 7. */
export const BISS = 7;
export const BISSBILDER = 14;
const STURZ: Stuetze<Flughaltung>[] = [
  [0, { ...schwebt(0) }],
  // Ein einziger langsamer Abschlag trägt sie hoch, dabei bäumt sie sich auf
  [2, { y: -944, x: -30, arm: 14, hand: 32, falt: 0, bauch: 50, nick: 42, bein: 0.6, maul: 0.4, kw: -8 }],
  [4, { y: -1004, x: -52, arm: -30, hand: -24, bauch: 60, nick: 56, bein: 0.9, maul: 0.9, kw: -22, ohr: 0.1 }, 'aus'],
  // Sturz mit angelegten Flügeln; der Rachen reißt auf
  [5, { y: -968, x: -6, arm: 4, hand: 22, falt: 0.7, pfeil: 18, bauch: 20, nick: 4, gier: 36, bein: 0.3, maul: 1.4, kw: -8, ohr: 0.6 }],
  [6, { y: -800, x: 124, arm: 30, hand: 50, falt: 0.85, pfeil: 28, bauch: -20, nick: -34, gier: 34, bein: 0.1, maul: 2, kw: -12, hals: 14, ohr: 0.9 }, 'gerade'],
  [BISS, { y: -596, x: 246, arm: 36, hand: 58, falt: 0.7, pfeil: 20, nick: -26, bein: 0.5, maul: 0.05, kw: 12, hals: 44, ohr: 0.7 }, 'gerade'],
  // Kopf reißt zurück; genau ein kräftiger Bremsschlag trägt sie wieder hinauf
  [8, { y: -566, x: 262, arm: 46, hand: 50, falt: 0.15, pfeil: 0, bauch: 30, nick: 14, bein: 1, maul: 0.1, kw: -14, hals: 10, ohr: 0.4 }],
  [9, { y: -592, x: 246, arm: 16, hand: 36, falt: 0, bauch: 80, nick: 34, gier: 42, bein: 1, maul: 0.3, hals: 0, ohr: 0.1 }, 'gerade'],
  [10, { y: -664, x: 204, arm: -22, hand: -8, bauch: 70, nick: 42, bein: 0.9, kw: -10 }, 'gerade'],
  [11, { y: -752, x: 144, arm: -36, hand: -46, bauch: 10, nick: 40, bein: 0.7, kw: -6 }, 'gerade'],
  [12, { y: -820, x: 80, arm: 2, hand: -30, falt: 0.45, bauch: -40, nick: 34, bein: 0.5, maul: 0.25, kw: -2, ohr: 0.05 }, 'gerade'],
  [13, { y: -858, x: 28, arm: 40, hand: 26, falt: 0.25, bauch: -20, nick: 31, bein: 0.35 }, 'gerade'],
  [14, { ...schwebt(0) }],
];
export const beisst = (i: number): Flughaltung => stuetzen(STURZ, SCHWEBE, i);

/** Bild, bei dem sie den Halt verliert. */
const LOS = 3.2;
/** Dauer des Falls und Bild des Aufpralls; darunter die Höhe der Brustmitte, wenn sie liegt. */
const FALL = 5.6;
export const AUFPRALL = LOS + FALL;
const LIEGT = -78;
const ABSTURZ: Stuetze<Flughaltung>[] = [
  [0, { arm: 40, hand: 40 }],
  [1.4, { x: -70, y: -960, nick: 64, arm: 58, hand: 84, falt: 0.1, maul: 1, kw: -30, bein: 1, ohr: 0.2, roll: -8 }, 'aus'],
  [LOS, { x: -110, y: -930, nick: 24, arm: 30, hand: 70, falt: 0.7, schief: 40, roll: -34, maul: 0.7, kw: 10, ohr: 0.7 }],
];
/** Getroffen bäumt sie sich auf, dann klappen die Flügel zusammen, sie stürzt und schlägt auf. */
export function stirbt(i: number): Flughaltung {
  const h = stuetzen(ABSTURZ, SCHWEBE, i), t = i - LOS;
  if (t <= 0) return h;
  // Im Fall wehen die Flügel nach oben; nach dem Aufprall (l = 0..1) fallen sie schlaff zur Seite
  const f = Math.min(t, FALL), s = f / FALL, l = klemme((t - FALL) / 1.6), hopser = 60 * Math.max(0, Math.sin(Math.PI * klemme((t - FALL) / 1.5))), y = h.y + (LIEGT - h.y) * s * s - hopser;
  return { ...h, x: h.x - 14 * f - 16 * l, y, nick: mix(24 - 52 * s, 6, l), roll: mix(-34 * (1 - s), 0, l), arm: mix(mix(30, 62, s), -6, l), hand: mix(mix(70, 96, s), -14, l), falt: mix(mix(0.7, 0.8, s), 0.55, l), schief: 40 * (1 - s), maul: mix(0.7, 0.5, s), kw: mix(10, 24, l), gier: 42 - 8 * s, bein: 0.7, ohr: 0.7 };
}
