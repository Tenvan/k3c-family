// Kristallspinne: Gang in zwei Vierergruppen, lauernder Stand, Aufbäumen und Zustoßen mit beiden Klingenbeinen, Zerspringen.
import { klemme } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { BEINE, faellt, fuss, STAND, type Bein, type Pose } from './spiderPose';

/** Stand: Der Leib hebt und senkt sich, der Kopf sucht dagegen, die Kiefer klappen einmal weit auf und zu, das nahe Klingenbein tastet. */
export function steht(p: number): Pose {
  const a = 0.5 - 0.5 * welle(p), tast = Math.max(0, welle(p, 1, 0.02)) ** 3, klappt = klemme(1.25 * Math.max(0, welle(p, 1, 0.5)) ** 5);
  return { ...STAND, y: 6 - 44 * a, neig: 1.6 * welle(p, 1, 0.3), leib: 3.6 * welle(p, 1, 0.68), blaeh: welle(p, 1, 0.62), kopf: 1 + 8 * welle(p, 1, 0.42), klaue: 0.12 + 1.1 * klappt, glut: 0.84 + 0.16 * welle(p, 1, 0.6), ph: p, ...fuss('n1', 44 * tast, -110 * tast) };
}

/** Anteil eines Schritts am Boden. */
const BODEN = 0.56;
const HUB = 150;
/** Fuß zur Lage u im Umlauf: am Boden genau so schnell wie der Boden selbst, dann in weichem Bogen nach vorn. */
function schritt(u: number, weg: number): [number, number] {
  const p = ((u % 1) + 1) % 1, s = weg * BODEN;
  if (p < BODEN) return [s / 2 - (s * p) / BODEN, 0];
  const t = (p - BODEN) / (1 - BODEN), q = t * t, c = q * t, zug = -weg * (1 - BODEN) * 0.7;
  return [((2 * c - 3 * q + 1) * -s) / 2 + (c - 2 * q + t) * zug + ((3 * q - 2 * c) * s) / 2 + (c - q) * zug, -HUB * Math.sin(Math.PI * t ** 0.8) ** 1.15];
}
/** Zwei Vierergruppen im Wechsel; innerhalb einer Gruppe setzen die Beine kurz nacheinander auf, von hinten nach vorn. */
const TAKT: Record<Bein, number> = { n4: 0, f3: 0.05, n2: 0.1, f1: 0.15, f4: 0.5, n3: 0.55, f2: 0.6, n1: 0.65 };
export function laeuft(p: number, weg: number): Pose {
  const h = { ...STAND, y: 10 + 19 * welle(p, 2, 0.1), neig: 2 + 2 * welle(p, 2, 0.22), leib: 3.5 * welle(p, 2, 0.36), blaeh: 0.3 * welle(p, 2, 0.4), kopf: -4 * welle(p, 2, 0.28), klaue: 0.45 + 0.25 * welle(p, 2, 0.1), ph: p } as Pose;
  for (const b of BEINE) Object.assign(h, fuss(b, ...schritt(p - TAKT[b], weg)));
  return h;
}

/** Die Klingenbeine schlagen auf Bild 6 ein. */
export const STOSS = 6;
export const STOSSBILDER = 14;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, {}],
  [1.5, { x: -110, y: 80, neig: 7, leib: -8, kopf: -6, klaue: 0.7, heb: 0, ...fuss('n1', -150, -30), ...fuss('f1', -90) }],
  // Aufgebäumt: Vier Beine tragen, die Klingen stehen steil und gespreizt über dem Kopf
  [3, { x: -190, y: -150, neig: -30, leib: 16, blaeh: 0.8, kopf: 10, klaue: 1.2, heb: 1, ho: 32, hu: 70, spreiz: 14, ...fuss('f2', -60), ...fuss('n2', -120) }, 'aus'],
  [4.3, { x: -205, y: -225, neig: -44, leib: 27, blaeh: 1.6, kopf: 18, ho: 22, hu: 70, spreiz: 27 }],
  // Die Klingen kippen schon nach vorn, der Leib kommt nach
  [5, { x: -150, y: -200, neig: -36, leib: 26, kopf: 10, ho: 24, hu: 58, spreiz: 25 }],
  [STOSS, { x: 230, y: 66, neig: 13, leib: 15, blaeh: -0.4, kopf: -12, klaue: 0.1, heb: 0, ...fuss('n1', 260), ...fuss('f1', 300), ...fuss('n2', 200, -50), ...fuss('f2', 140, -50) }, 'gerade'],
  [7.2, { x: 275, y: 92, neig: 12, leib: 2, blaeh: 0.6, kopf: -4, ...fuss('n2', 290), ...fuss('f2', 230), ...fuss('n4', 70, -60) }, 'aus'],
  [8.6, { x: 255, y: 40, neig: 4, leib: -3, blaeh: 0, kopf: 0, klaue: 0.6, ...fuss('n4', 170), ...fuss('f4', 80, -70) }],
  [10.4, { x: 150, y: 14, neig: -2, leib: 3, ...fuss('n1', 120, -120), ...fuss('f2', 110, -90), ...fuss('f4', 120), ...fuss('n3', 60, -60) }],
  [12, { x: 50, y: 6, neig: 0, leib: 0, klaue: 0.3, ...fuss('n1', 0), ...fuss('f1', 130, -120), ...fuss('n2', 90, -90), ...fuss('f2', 0), ...fuss('n3', 0), ...fuss('n4', 60, -60), ...fuss('f4', 40) }],
  [STOSSBILDER, { ...STAND, y: 6 }, 'aus'],
];
export const stoesst = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), ph: i / STOSSBILDER });

/** Der Tod läuft in 17 Schritten ab, gemalt werden 14 davon. Schritt, in dem der Herzstein platzt, und in dem der Leib am Boden zerspringt. */
export const PLATZT = 4.6;
export const BRICHT = 7.7;
const beine = (k: [n1: number, n2: number, n3: number, n4: number], dx = 0): Partial<Pose> => Object.assign({}, ...BEINE.map((b) => faellt(b, klemme(k[Number(b[1]) - 1] + (b[0] === 'f' ? dx : 0)))));
const STERBEN: Stuetze<Pose>[] = [
  [0, {}],
  [1.3, { x: -100, y: -70, neig: -15, leib: 12, kopf: -16, klaue: 1.3, ...fuss('n1', 40, -330), ...fuss('f1', 0, -240) }, 'aus'],
  [2.6, { x: -70, y: 30, neig: 5, leib: -8, kopf: 8, klaue: 0.6, blaeh: 1, ...fuss('n1', 30), ...fuss('f1', 40) }],
  [PLATZT - 0.6, { x: -60, y: 4, neig: -4, leib: 6, blaeh: 2, kopf: -14, klaue: 1.2 }],
  // Der Stein ist geplatzt: Die Beine knicken von vorn nach hinten weg, der Leib schlägt auf
  [5, { y: 60, neig: 9, leib: -2, blaeh: 0.4, kopf: 4, ...beine([0.45, 0.16, 0, 0]) }, 'wucht'],
  [6.2, { x: -40, y: 176, neig: 13, leib: -4, kopf: -6, klaue: 0.4, ...beine([0.9, 0.62, 0.3, 0.12], 0.08) }, 'gerade'],
  [7.3, { x: -30, y: 268, neig: 3, leib: 2, blaeh: -0.8, kopf: 10, klaue: 0.1, ...beine([1, 1, 1, 1]) }, 'gerade'],
  [BRICHT, { y: 262, kopf: 6 }],
];
/** Nach dem Bruch steht die Haltung still: Von da an fliegen die Stücke. Der Stein glüht bis zum Platzen immer heller. */
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, Math.min(i, BRICHT)), bruch: Math.max(0, (i - BRICHT) / 16), glut: i < PLATZT ? 1 + 1.1 * klemme(i / 3.6) ** 1.5 : 0, ph: i / 16 });
