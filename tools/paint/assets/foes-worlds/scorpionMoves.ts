// Skorpion: Lauern, Krabbeln im Wechsel der Vierergruppen, Stich über den Kopf, Drohgebärde, Zusammenbruch. Bildzahlen und Treffer wie beim Wolf.
import { glatt, klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { TAU } from '../foes/rig';
import { alle, BEINE, fuss, STAND, type Bein, type Pose } from './scorpionPose';

export function steht(p: number): Pose {
  const a = 0.5 - 0.5 * welle(p), zuck = Math.max(0, welle(p, 1, 0.66)) ** 10;
  return {
    ...STAND, y: 9 * a, neig: 0.9 * welle(p, 1, 0.3), sw: STAND.sw + 4 * welle(p, 1, 0.1), kr: STAND.kr + 1.8 * welle(p, 1, 0.3), nx: STAND.nx + 12 * welle(p, 1, 0.4), ny: STAND.ny - 12 * a, nz: 0.34 + 0.2 * a + 0.5 * zuck, nw: -6 + 5 * welle(p, 1, 0.2),
    fy: STAND.fy + 14 * welle(p, 1, 0.55), fz: 0.4 + 0.3 * welle(p, 1, 0.6) ** 2, maul: 0.2 + 0.3 * a, glut: 0.8 + 0.2 * welle(p, 1, 0.2), ph: p,
  };
}

/** Anteil eines Schritts am Boden und Hub. */
const BODEN = 0.52;
const HUB = 96;
function schritt(u: number, weg: number): [number, number] {
  const p = ((u % 1) + 1) % 1, s = weg * BODEN;
  if (p < BODEN) return [s / 2 - (s * p) / BODEN, 0];
  const t = (p - BODEN) / (1 - BODEN), q = t * t, c = q * t, zug = -weg * (1 - BODEN) * 0.6;
  return [((2 * c - 3 * q + 1) * -s) / 2 + (c - 2 * q + t) * zug + ((3 * q - 2 * c) * s) / 2 + (c - q) * zug, -HUB * Math.sin(Math.PI * t ** 0.85) ** 1.2];
}
const TAKT: Record<Bein, number> = { n1: 0, f2: 0.03, n3: 0.06, f4: 0.09, f1: 0.5, n2: 0.53, f3: 0.56, n4: 0.59 };
/** So oft setzt jedes Bein je Umlauf auf: Die Beine sind kurz, der Umlauf ist so lang wie ein Galoppsprung des Wolfs. */
export const SCHRITTE = 2;
export function laeuft(p: number, weg: number): Pose {
  const n = SCHRITTE * 2, h = {
    ...STAND, y: 8 + 13 * welle(p, n, 0.03), neig: 1.4 + 1.8 * welle(p, n, 0.06), sw: 141 + 7 * welle(p, 1, 0.1) + 3 * welle(p, n, 0.08), kr: 31 + 3 * welle(p, 1, 0.35), nx: 262 + 22 * welle(p, 2, 0.1), ny: 34 + 14 * welle(p, 2, 0.2), nw: -12 + 7 * welle(p, 2, 0.15), nz: 0.5 + 0.25 * welle(p, 1, 0.4),
    fx: 272 - 22 * welle(p, 2, 0.1), fy: -36 - 14 * welle(p, 2, 0.2), fw: -20 - 7 * welle(p, 2, 0.15), fz: 0.5 - 0.25 * welle(p, 1, 0.4), maul: 0.4, ph: p,
  } as Pose;
  for (const b of BEINE) Object.assign(h, fuss(b, ...schritt(p * SCHRITTE - TAKT[b], weg / SCHRITTE)));
  return h;
}

/** Der Stachel trifft auf Bild 5. */
export const STICH = 5;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, {}],
  // Er zieht sich zusammen, der Schweif spannt sich nach hinten, die Scheren öffnen sich
  [2, { x: -90, y: 46, neig: -3, sw: 168, kr: 36, nx: 190, ny: 40, nw: -24, nz: 0.9, fx: 210, fy: -50, fw: -34, fz: 1, glut: 1.3, maul: 0.7, ...fuss('n1', -60), ...fuss('f1', -60) }],
  [3.6, { x: 30, y: -14, neig: -10, sw: 138, kr: 27, nx: 210, ny: -40, nw: -6, nz: 1.1, fx: 214, fy: -150, fw: -52, fz: 1.1, glut: 1.7, ...fuss('n1', 90, -150), ...fuss('f1', 80, -130) }, 'aus'],
  // Er wirft sich vor und streckt den Schweif flach über den Kopf; die Scheren weichen nach unten und oben, der Stachel steht frei davor
  [STICH, { x: 424, y: 26, neig: 5, sw: 51, kr: 15.6, nx: 18, ny: 100, nw: 14, nz: 0.7, fx: 84, fy: -196, fw: -78, fz: 1, glut: 2, maul: 1, ...fuss('n1', 420), ...fuss('f1', 410), ...fuss('n2', 350), ...fuss('f2', 200, -70), ...fuss('n3', 170, -60), ...fuss('f3', 300), ...fuss('n4', 230), ...fuss('f4', 150, -40) }, 'gerade'],
  [6.3, { x: 452, y: 44, neig: 8, sw: 48, kr: 15.6, glut: 1.4, ...fuss('f2', 380), ...fuss('n3', 370), ...fuss('f4', 330), ...fuss('n4', 320) }, 'aus'],
  [8, { x: 436, y: 36, neig: 6, sw: 53, kr: 16.6, zit: 3, nz: 0.5, fz: 0.8 }],
  // Der Stachel löst sich, der Schweif schwingt zurück, dann trippelt er in den Stand
  [10.4, { x: 250, y: 8, neig: -4, sw: 134, kr: 29, zit: 0, nx: 230, ny: 30, nw: -10, nz: 0.6, fx: 240, fy: -80, fw: -26, fz: 0.7, glut: 1, maul: 0.3, ...fuss('n1', 220, -70), ...fuss('f2', 190, -70), ...fuss('n3', 170, -70), ...fuss('f4', 150, -60) }, 'aus'],
  [12.2, { x: 96, y: 12, neig: 0, sw: 150, kr: 34, ...fuss('n1', 60), ...fuss('f2', 40), ...fuss('n3', 30), ...fuss('f4', 30), ...fuss('f1', 130, -70), ...fuss('n2', 110, -70), ...fuss('f3', 90, -60), ...fuss('n4', 90, -60) }, 'gerade'],
  [14, { ...STAND, y: 12, sw: 143, kr: 34 }, 'aus'],
  [16, STAND],
];
export const sticht = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), ph: i / 16 });

/** Drohgebärde (heißt im Spiel wie das Heulen des Wolfs): Er bäumt sich auf, spreizt die Scheren hoch, der Schweif steht und zittert. */
export function droht(p: number): Pose {
  const auf = glatt(0.08, 0.3, p) * (1 - glatt(0.76, 0.95, p)), z = auf * Math.sin(TAU * 8 * p), klapp = auf * (0.5 + 0.5 * Math.sin(TAU * 4 * p));
  return {
    ...STAND, x: -40 * auf, y: -30 * auf, neig: -15 * auf, sw: mix(STAND.sw, 118, auf) + 1.4 * z, kr: mix(STAND.kr, 17, auf), zit: 2.6 * z, nx: mix(STAND.nx, 214, auf), ny: mix(STAND.ny, -212, auf) + 6 * z, nw: mix(STAND.nw, -58, auf) + 4 * z, nz: mix(0.4, 1.05, auf) - 0.6 * klapp,
    fx: mix(STAND.fx, 286, auf), fy: mix(STAND.fy, -104, auf) - 6 * z, fw: mix(STAND.fw, -24, auf) - 4 * z, fz: mix(0.5, 0.5, auf) + 0.55 * klapp, glut: 1 + auf * (0.7 + 0.3 * Math.sin(TAU * 4 * p)), maul: 0.2 + 0.8 * auf, ph: p, ...fuss('n1', 30 * auf, -120 * auf), ...fuss('f1', 10 * auf, -90 * auf),
  } as Pose;
}

/** Tod: Der Treffer wirft ihn zurück, die Beine geben nach, der Schweif sinkt in einem Zug nach hinten auf den Boden, die Beine ziehen sich ein. */
const STERBEN: Stuetze<Pose>[] = [
  [0, {}],
  [2, { x: -84, y: -40, neig: -15, sw: 150, kr: 25, nx: 190, ny: -170, nw: -60, nz: 1.1, fx: 226, fy: -200, fw: -44, fz: 1.1, glut: 1.6, maul: 1, ...fuss('n1', -20, -190), ...fuss('f1', -30, -170), ...fuss('n2', -20, -80) }, 'aus'],
  [4.2, { x: -56, y: 40, neig: 4, sw: 158, kr: 17, nx: 262, ny: 40, nw: 4, nz: 0.6, fx: 270, fy: 0, fw: 6, fz: 0.5, ...alle(0), ...fuss('n1', 80), ...fuss('n4', -80) }],
  [6.2, { x: -40, y: 118, neig: 3, sw: 167, kr: 9.5, nx: 292, ny: 56, nw: 5, nz: 0.2, fx: 296, fy: 34, fw: 10, ...fuss('n1', 130), ...fuss('n4', -130), glut: 0.9 }, 'gerade'],
  [8, { y: 108, sw: 180, kr: 3.4, neig: 0 }, 'gerade'],
  [9.2, { y: 116, sw: 186, kr: 2, roll: 0.5 }, 'aus'],
  [12, { roll: 1, glut: 0.2, nz: 0.1 }],
  [16, { glut: 0 }],
];
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, i), ph: klemme(i / 16) });
