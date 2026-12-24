// Lavaschleim: quillt vor wie eine Raupe, bäumt sich auf und klatscht als glühende Woge herab.
import { klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { RUHE, STAND, type Pose } from './slimePose';

const sohle = (d: number[]): Partial<Pose> => Object.fromEntries(d.map((v, i) => [`b${i}`, RUHE[i] + v]));

export function steht(p: number): Pose {
  const a = 0.5 - 0.5 * welle(p);
  return { ...STAND, ...sohle([-10 * a, -8 * a, 0, 10 * a, 18 * a]), hoch: 1 - 0.035 * welle(p), lehn: 0.03 * welle(p, 1, 0.3), maul: 0.3 + 0.16 * a, glut: 0.9 + 0.1 * welle(p, 1, 0.55), ph: p };
}

/** Zeitfenster, in dem ein Sohlenpunkt vorrückt: vorn zuerst, hinten zuletzt. */
const FENSTER = 0.6;
const weich = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
/** Kriechen: Jeder Sohlenpunkt steht fest, bis die Woge ihn erreicht. `weg` = Einheiten je Umlauf. */
export function kriecht(p: number, weg: number): Pose {
  const vor = (i: number) => weich(klemme((p - (1 - i / 4) * (1 - FENSTER)) / FENSTER)) - p, ruhe = [-560, -290, 10, 300, 590], b = ruhe.map((v, i) => v + weg * vor(i));
  const zieht = Math.sin(Math.PI * klemme(p / FENSTER)) ** 2;
  return { ...STAND, b0: b[0], b1: b[1], b2: b[2], b3: b[3], b4: b[4], hoch: 0.93, lehn: 0.3 * welle(p, 1, 0.2) + 0.1, kopf: 0.26 * zieht, schub: 0.5 * zieht, maul: 0.3 + 0.35 * zieht, atem: 0.6, ph: p, spur: weg };
}

/** Der Leib klatscht auf Bild 5 auf. */
export const SCHLAG = 5;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, {}],
  [2.4, { ...sohle([40, 10, -70, -190, -250]), hoch: 1.08, lehn: -0.35, kopf: 0.95, maul: 0.95, schub: -0.2, atem: 0.5 }],
  [3.2, { ...sohle([50, 20, -60, -170, -210]), hoch: 1.11, lehn: -0.3, kopf: 1.05, maul: 1, schub: 0 }, 'aus'],
  // Er kippt: Der Vorderleib steht schon weit vor den Sohlen
  [4, { ...sohle([60, 40, 0, 20, 90]), hoch: 1.06, lehn: 0.75, kopf: 0.8, schub: 0.95, zieh: 0, atem: 0.2 }, 'wucht'],
  [SCHLAG, { ...sohle([70, 60, 60, 270, 420]), hoch: 0.8, lehn: 0.5, kopf: 0, maul: 0.85, schub: 0.9, zieh: 1, atem: 0, woge: 1 }, 'gerade'],
  [6, { ...sohle([90, 90, 70, 310, 470]), hoch: 0.68, lehn: 0.2, maul: 0.35, schub: 0.5, zieh: 0.45, woge: 0.75 }, 'aus'],
  [7.2, { ...sohle([110, 100, 70, 290, 430]), hoch: 0.8, maul: 0.2, schub: 0.3, zieh: 0, woge: 0.25 }],
  [8.6, { ...sohle([110, 100, 60, 240, 350]), hoch: 0.97, lehn: 0.05, maul: 0.3, schub: 0.2, atem: 0.3, woge: 0 }],
  [10.8, { ...sohle([40, 30, 10, 50, 90]), hoch: 1.05, lehn: -0.12, maul: 0.45, schub: 0, atem: 0.6 }],
  [12.6, { ...sohle([-10, -5, 0, 5, 10]), hoch: 0.97, lehn: 0.05, maul: 0.3, atem: 0.8 }],
  [14, STAND],
];
export const klatscht = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), ph: Math.min(1, i / 14) });

/** Tod: Der Treffer wirft ihn zurück, dann sackt er in sich zusammen und läuft in die Breite, die Glut erlischt von außen nach innen. */
const STERBEN: Stuetze<Pose>[] = [
  [0, {}],
  [1.3, { ...sohle([-30, -80, -130, -220, -260]), hoch: 1, lehn: -0.7, kopf: 0.38, maul: 1, atem: 0.4 }, 'aus'],
  [2.6, { ...sohle([-30, -40, -50, -90, -90]), hoch: 1, lehn: -0.1, kopf: 0.1, maul: 0.8, atem: 0 }],
  [4.2, { ...sohle([-70, -50, -10, 40, 80]), hoch: 0.72, lehn: 0.15, kopf: 0, maul: 0.5, schub: 0.2, kalt: 0.12 }, 'gerade'],
  [5.4, { ...sohle([-110, -60, 0, 80, 130]), hoch: 0.57, lehn: 0.1, maul: 0.3, schub: 0.1, kalt: 0.35 }, 'aus'],
  [8, { ...sohle([-140, -80, 0, 100, 165]), hoch: 0.48, maul: 0.15, kalt: 0.7 }],
  [11, { ...sohle([-150, -90, 0, 105, 180]), hoch: 0.43, maul: 0.1, kalt: 1, glut: 0.4 }],
  [16, { glut: 0 }],
];
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, i), ph: mix(0, 0.9, i / 16) });
