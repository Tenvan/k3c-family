// Eisenkäfer: Dreifußgang wie ein echter Käfer, Rammstoß mit zuschnappenden Zangen, Zusammenbruch.
import { klemme } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { BEINE, fuss, STAND, type Bein, type Pose } from './beetlePose';

export function steht(p: number): Pose {
  const a = 0.5 - 0.5 * welle(p), zuck = Math.max(0, welle(p, 1, 0.7)) ** 12;
  return { ...STAND, y: -10 * a, neig: 0.8 * welle(p, 1, 0.3), kopf: 3 * welle(p, 1, 0.45), zange: 0.3 + 0.12 * a + 0.4 * zuck, spalt: 0.12 + 0.3 * a, fuehler: 7 * welle(p, 1, 0.2), glut: 0.86 + 0.14 * a, ph: p };
}

/** Anteil eines Schritts am Boden. */
const BODEN = 0.54;
const HUB = 105;
/** Fuß zur Lage u im Umlauf: am Boden genau so schnell wie der Boden selbst, dann in weichem Bogen nach vorn. */
function schritt(u: number, weg: number): [number, number] {
  const p = ((u % 1) + 1) % 1, s = weg * BODEN;
  if (p < BODEN) return [s / 2 - (s * p) / BODEN, 0];
  const t = (p - BODEN) / (1 - BODEN), q = t * t, c = q * t, zug = -weg * (1 - BODEN) * 0.7;
  return [((2 * c - 3 * q + 1) * -s) / 2 + (c - 2 * q + t) * zug + ((3 * q - 2 * c) * s) / 2 + (c - q) * zug, -HUB * Math.sin(Math.PI * t ** 0.85) ** 1.2];
}
/** Zwei Dreifüße im Wechsel; innerhalb eines Dreifußes setzen die Beine kurz nacheinander auf. */
const TAKT: Record<Bein, number> = { n1: 0, f2: 0.05, n3: 0.1, f1: 0.5, n2: 0.55, f3: 0.6 };
export function laeuft(p: number, weg: number): Pose {
  const h = { ...STAND, y: 6 + 20 * welle(p, 2, 0.12), neig: 1.2 + 2.6 * welle(p, 2, 0.24), kopf: -6 * welle(p, 2, 0.29), zange: 0.42 + 0.2 * welle(p, 1, 0.3), spalt: 0.3 + 0.2 * welle(p, 2, 0.2), fuehler: -14 + 13 * welle(p, 2, 0.4), ph: p } as Pose;
  for (const b of BEINE) {
    // Das vordere Bein schwingt flacher vor: Es soll nie vor dem Kopf stehen
    const [x, y] = schritt(p - TAKT[b], weg);
    Object.assign(h, fuss(b, x, b[1] === '1' ? y * 0.7 : y));
  }
  return h;
}

/** Die Zangen schnappen auf Bild 5 zu. */
export const BISS = 5;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, {}],
  [1.6, { x: -110, y: 50, neig: -3, kopf: 6, zange: 0.6, spalt: 0.6, fuehler: -10, ...fuss('n1', -70), ...fuss('f1', -80) }],
  // Aufgerichtet: Der Vorderleib steht 0,4 Units höher, die Vorderbeine greifen ins Leere
  [3.2, { x: -120, y: -36, neig: -17, kopf: -12, zange: 1.05, spalt: 1, fuehler: -14, ...fuss('n1', 70, -330), ...fuss('f1', 60, -290) }, 'aus'],
  [4, { x: -60, y: -46, neig: -18, kopf: -8, zange: 1.15, ...fuss('n1', 130, -350), ...fuss('f1', 110, -300) }],
  [BISS, { x: 320, y: 34, neig: 9, kopf: 9, zange: 0, spalt: 0.55, fuehler: -52, ...fuss('n1', 330), ...fuss('f1', 330), ...fuss('n2', 130, -60), ...fuss('f2', 100, -50), ...fuss('n3', 90), ...fuss('f3', 100) }, 'gerade'],
  [6.2, { x: 372, y: 52, neig: 8, kopf: 4, zange: 0.05, spalt: 0.1, fuehler: 10, ...fuss('n2', 330), ...fuss('f2', 300), ...fuss('n3', 170, -40), ...fuss('f3', 180, -30) }, 'aus'],
  [7.8, { x: 340, y: 20, neig: 0, kopf: -10, zange: 0, fuehler: -10, ...fuss('n3', 250), ...fuss('f3', 260) }],
  [9.4, { x: 220, y: 20, neig: 1, kopf: 2, zange: 0.25, spalt: 0.3, ...fuss('n1', 180, -70), ...fuss('f2', 130, -70), ...fuss('n3', 100, -60) }],
  [11.2, { x: 80, y: 14, ...fuss('n1', 0), ...fuss('f2', 0), ...fuss('n3', 0), ...fuss('f1', 110, -70), ...fuss('n2', 110, -70), ...fuss('f3', 90, -60) }, 'gerade'],
  [12.8, { ...STAND, y: 12, neig: 1 }, 'aus'],
  [14, STAND],
];
export const beisst = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), ph: i / 14 });

/** Tod: hochgerissen, die Beine rutschen weg, er kracht auf den Bauch und zieht die Beine an. */
const STERBEN: Stuetze<Pose>[] = [
  [0, {}],
  [1.4, { x: -90, y: -40, neig: -15, kopf: -18, zange: 1, spalt: 1, fuehler: -50, ...fuss('n1', 20, -230), ...fuss('f1', -20, -190) }, 'aus'],
  [3.6, { x: -60, y: 60, neig: 3, kopf: 4, zange: 0.5, ...fuss('n1', 130), ...fuss('f1', 120), ...fuss('n2', 160), ...fuss('n3', -130), ...fuss('f3', -120) }, 'wucht'],
  [5.4, { x: -40, y: 176, neig: -3, kopf: -2, zange: 0.5, spalt: 0.7, fuehler: 20, ...fuss('n1', 200), ...fuss('n2', 260), ...fuss('n3', -190) }, 'wucht'],
  [6.6, { y: 164, neig: 0, kopf: -8, spalt: 0.9 }, 'aus'],
  [11, { y: 180, neig: 0, kopf: 0, zange: 0.15, spalt: 0.3, roll: 1, glut: 0.15 }],
  [16, { glut: 0 }],
];
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, i), ph: klemme(i / 16) });
