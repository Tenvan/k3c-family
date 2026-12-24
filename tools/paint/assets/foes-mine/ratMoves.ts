// Ratte: schnuppernder Stand, flacher Galopp, Sprung mit Biss, Tod auf dem Rücken des Schwungs.
import { glatt, klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { pfote, STAND, type Pfote, type Pose } from './ratPose';

/** Stand: Der Kopf geht schnuppernd hoch, eine Vorderpfote hebt ab, der Schwanz schlägt. */
export function steht(u: number): Pose {
  const auf = glatt(0.16, 0.36, u) * (1 - glatt(0.66, 0.86, u)), a = welle(u, 2, 0.1);
  return {
    ...STAND, y: 5 * a - 10 * auf, neig: -0.2 * auf, beuge: STAND.beuge + 0.05 * a, kopf: STAND.kopf + 0.1 * welle(u, 1, 0) - 0.34 * auf, nase: auf * Math.max(0, welle(u, 6)) + 0.4 * Math.max(0, welle(u, 4, 0.1)), kiefer: 0.05 + 0.12 * auf * Math.max(0, welle(u, 6, 0.08)),
    ohr: 0.12 + 0.12 * welle(u, 1, 0.7), straub: 0.3 + 0.15 * auf, wph: u, ...pfote('vn', 118 + 22 * auf, -58 * auf, 0.7 * auf),
  } as Pose;
}

/** Bahn einer Pfote im Galopp: am Boden läuft sie mit ihm, im Schwung zieht sie an den Leib. */
function bahn(b: Pfote, p: number, weg: number, stand: number, hub: number, mitte: number): Partial<Pose> {
  const q = ((p % 1) + 1) % 1, T = weg * stand;
  if (q < stand) {
    const t = q / stand;
    return pfote(b, mitte + T / 2 - T * t, 0, 0.9 * glatt(0.55, 1, t));
  }
  const s = (q - stand) / (1 - stand), m = -weg * (1 - stand) * 0.5, s2 = s * s, s3 = s2 * s;
  return pfote(b, mitte + (2 * s3 - 3 * s2 + 1) * (-T / 2) + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) * (T / 2) + (s3 - s2) * m, -hub * Math.sin(Math.PI * s ** 0.85) ** 1.2, mix(0.9, -0.15, glatt(0.1, 0.8, s)) + 0.5 * Math.sin(Math.PI * s));
}

/** Galopp: Der Buckel spannt und streckt sich, der Kopf bleibt vorn, der Schwanz peitscht nach. */
export function lauf(u: number, weg: number): Pose {
  return {
    ...STAND, y: 8 - 20 * welle(u, 2, 0.42) - 26 * Math.max(0, welle(u, 1, 0.01)) ** 0.7, neig: -0.09 * welle(u, 1, 0.27), beuge: 0.28 + 0.62 * welle(u, 1, 0.93), kopf: 0.12 - 0.12 * welle(u, 1, 0.7), reck: 14 - 14 * welle(u, 1, 0.93), kiefer: 0.22 + 0.14 * welle(u, 1, 0.2), ohr: 0.75 + 0.1 * welle(u, 2), straub: 0.45,
    sw: 3.04 + 0.2 * welle(u, 1, 0.5), kruemm: 0.015 * welle(u, 1, 0.75), welle: 0.3, wph: u,
    ...bahn('hf', u, weg, 0.2, 40, -90), ...bahn('hn', u - 0.09, weg, 0.2, 44, -76), ...bahn('vf', u - 0.46, weg, 0.18, 52, 172), ...bahn('vn', u - 0.56, weg, 0.18, 56, 138),
  } as Pose;
}

/** Auf Bild 6 schlagen die Nagezähne ins Ziel, auf Bild 7 ist das Maul zu. */
export const BISS = 6;
export const BISSBILDER = 15;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, {}],
  // Ducken, Fell sträuben, Schwanz hoch
  [2.4, { x: -58, y: 20, neig: -0.06, beuge: 0.9, kopf: 0.02, reck: -16, kiefer: 0.2, ohr: 0.9, straub: 1, sw: 3.5, kruemm: 0.06 }, 'aus'],
  [3.4, { x: -66, y: 24, kiefer: 0.35 }],
  // Sprung mit weit offenem Maul
  [5, { x: 84, y: -96, neig: -0.36, beuge: -0.15, kopf: -0.16, reck: 26, kiefer: 1, straub: 0.8, sw: 2.75, kruemm: -0.04, ...pfote('vn', 270, -190, -0.3), ...pfote('vf', 318, -214, -0.3), ...pfote('hn', -96, -26, 1.1), ...pfote('hf', -40, -40, 1.1) }, 'wucht'],
  [BISS, { x: 190, y: -52, neig: 0.04, beuge: 0.05, kopf: 0.1, reck: 46, kiefer: 0.58, sw: 2.95, ...pfote('vn', 348, -62, 0.1), ...pfote('vf', 396, -74, 0.1), ...pfote('hn', 10, -78, 0.9), ...pfote('hf', 66, -84, 0.9) }, 'gerade'],
  // Zuschnappen: Der Kopf ruckt nach unten, die Vorderpfoten landen
  [7, { x: 210, y: 8, neig: 0.14, beuge: 0.35, kopf: 0.46, reck: 34, kiefer: 0.02, ...pfote('vn', 340, -8), ...pfote('vf', 392, -10), ...pfote('hn', 66, -34, 0.5), ...pfote('hf', 122, -40, 0.5) }, 'gerade'],
  // Festhalten, schütteln
  [8.3, { x: 214, y: 12, neig: 0.02, beuge: 0.5, kopf: 0, reck: 22, kiefer: 0.08, ...pfote('vn', 338), ...pfote('vf', 392), ...pfote('hn', 92, 0, 0.1), ...pfote('hf', 150, 0, 0.1) }, 'aus'],
  [9.4, { y: 10, kopf: 0.34, neig: 0.05 }],
  [10.6, { x: 170, y: -22, neig: -0.1, beuge: 0.2, kopf: 0.1, kiefer: 0.3, reck: 0, straub: 0.7, ...pfote('vn', 250, -64, 0.3), ...pfote('vf', 306, -58, 0.3), ...pfote('hn', 52, -30, 0.5), ...pfote('hf', 110, -36, 0.5) }],
  [12.2, { x: 44, y: 8, neig: 0.04, beuge: 0.5, ohr: 0.4, ...pfote('vn', 146, -14, 0.1), ...pfote('vf', 204, -18, 0.1), ...pfote('hn', -60, 0, 0.1), ...pfote('hf', -4, 0, 0.1) }],
  [15, STAND, 'aus'],
];
export const beisst = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), wph: i / 7 });

/** Tod: Der Treffer wirft sie zurück und hoch, sie kippt in der Luft, schlägt auf, federt einmal nach und bleibt gestreckt liegen. Gemalt wird etwa jedes 1,23. Bild. */
const JE = 16 / 13;
/** Bild des Aufpralls in der gemalten Zählung. */
export const AUFPRALL = 4;
const STERBEN: Stuetze<Pose>[] = [
  [0, {}],
  [JE, { x: -64, y: -88, neig: -0.5, beuge: -0.3, kopf: -0.5, kiefer: 1, ohr: 1, straub: 1, sw: 2.5, kruemm: 0.1, ...pfote('vn', 60, -200, 0.8), ...pfote('vf', 116, -216, 0.8), ...pfote('hn', -120, -40, 1), ...pfote('hf', -60, -60, 1) }, 'aus'],
  // Sie kippt: Kopf und Vorderleib sinken schon, die Hinterläufe treten ins Leere
  [2 * JE, { x: -112, y: -78, neig: -0.16, beuge: 0.25, kopf: -0.12, kiefer: 0.9, sw: 2.75, ...pfote('vn', 40, -150, 0.9), ...pfote('vf', 92, -172, 0.9), ...pfote('hn', -196, -92, 0.9), ...pfote('hf', -142, -104, 0.9) }],
  [3 * JE, { x: -134, y: -2, neig: 0.12, beuge: 0.4, platt: 0.4, kopf: 0.22, kiefer: 0.7, sw: 2.7, kruemm: 0.05, ...pfote('vn', 46, -64, 0.5), ...pfote('vf', 92, -76, 0.5), ...pfote('hn', -250, -66, 0.6), ...pfote('hf', -204, -72, 0.6) }, 'gerade'],
  [AUFPRALL * JE, { x: -146, y: 52, neig: 0.05, beuge: -0.05, platt: 1, kopf: 0.26, kiefer: 0.5, sw: 3.1, kruemm: 0, straub: 0.3, ...pfote('vn', 34, -8, 0.1), ...pfote('vf', 82, -6, 0.1), ...pfote('hn', -290, -10, 0.2), ...pfote('hf', -250, -8, 0.2) }, 'gerade'],
  [5 * JE, { y: 32, kopf: 0.1, neig: 0.02, sw: 3 }, 'aus'],
  [6 * JE, { y: 53, kopf: 0.26, neig: 0.04, kiefer: 0.25, sw: 3.1, welle: 0.04 }, 'wucht'],
  [16, { y: 55, x: -148 }],
];
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, i), wph: klemme(i / 12) });
