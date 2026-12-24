// Wolf: Galopp mit Schwebephase, Stand, Heulen, Ansprung mit Biss, Zusammenbruch.
import { glatt, klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from './keys';
import { TAU } from './rig';
import { pfote, STAND, type Bein, type Pose } from './wolfPose';

/** Bahn einer Pfote: Anteil am Boden, Weg dabei, Hub, Mitte des Stands, Falten im Schwung. */
interface Lauf { stand: number; weg: number; hub: number; mitte: number; falt: number }
function bahn(b: Bein, u: number, l: Lauf): Partial<Pose> {
  const q = ((u % 1) + 1) % 1, hinten = b[0] === 'h', [vorn, ab] = hinten ? [-0.42, 0.62] : [-0.5, 0.42], T = l.weg;
  if (q < l.stand) {
    const t = q / l.stand, r = glatt(0.62, 1, t);
    return pfote(b, l.mitte + T / 2 - T * t, -34 * r, mix(vorn, ab, t) + r * 0.25, r * 0.75);
  }
  const s = (q - l.stand) / (1 - l.stand), m = (-T / l.stand) * (1 - l.stand) * 0.75, s2 = s * s, s3 = s2 * s;
  const x = (2 * s3 - 3 * s2 + 1) * (-T / 2) + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) * (T / 2) + (s3 - s2) * m;
  return pfote(b, l.mitte + x, -34 * (1 - s) ** 3 - l.hub * Math.sin(Math.PI * s ** 0.8) ** 1.25, mix(ab + 0.25, vorn, glatt(0, 1, s)) + l.falt * Math.sin(Math.PI * s ** 0.62) ** 1.4, mix(0.75, 0, glatt(0.2, 0.95, s)) + l.falt * 0.75 * Math.sin(Math.PI * s ** 0.7));
}

/** Gestreckter Galopp; `weg` = Einheiten je Umlauf. */
export function lauf(p: number, weg: number): Pose {
  const stand = 0.26, l = { stand, weg: weg * stand };
  return {
    ...STAND, y: 42 - 34 * welle(p, 2, 0.43), neig: -0.085 * welle(p, 1, 0.27), beuge: 0.18 + 0.82 * welle(p, 1, 0.93), tief: 14 + 14 * welle(p, 1, 0.7), hals: -0.2 + 0.13 * welle(p, 1, 0.72), kopf: 0.1 - 0.05 * welle(p, 1, 0.7),
    kiefer: 0.16 + 0.05 * welle(p, 1, 0.2), ohr: 0.85 + 0.1 * welle(p, 1, 0.4), kamm: 0.75, rute: 2.95 + 0.16 * welle(p, 1, 0.55), kruemm: 0.1 * welle(p, 1, 0.8), welle: 0.2, wph: p,
    ...bahn('hf', p, { ...l, hub: 130, mitte: -205, falt: 0.75 }), ...bahn('hn', p - 0.1, { ...l, hub: 140, mitte: -235, falt: 0.75 }),
    ...bahn('vf', p - 0.48, { ...l, hub: 165, mitte: 268, falt: 1.35 }), ...bahn('vn', p - 0.58, { ...l, hub: 175, mitte: 236, falt: 1.35 }),
  } as Pose;
}

/** Stand: Atem, wittern, ein Ohr zuckt, die Rute pendelt. */
export function steht(p: number): Pose {
  const a = 0.5 - 0.5 * welle(p), z = Math.max(0, welle(p, 1, 0.62)) ** 10;
  return { ...STAND, y: 6 * a, tief: 6 * a, hals: STAND.hals + 0.04 * welle(p, 1, 0.3), kopf: STAND.kopf - 0.05 * welle(p, 1, 0.42), kiefer: 0.03 + 0.05 * a, ohr: 0.55 * z, wph: p };
}

/** Heulen: Luft holen, Kopf in den Nacken, langer Ruf, wieder in den Stand. */
export function heult(p: number): Pose {
  const auf = glatt(0.08, 0.3, p) * (1 - glatt(0.76, 0.95, p)), a = 0.5 - 0.5 * welle(p, 2), hol = glatt(0.02, 0.12, p) * (1 - glatt(0.12, 0.25, p)), bebt = auf * Math.sin(TAU * 7 * p) * 0.008;
  return {
    ...STAND, x: -26 * auf, y: 5 * a + 14 * auf, neig: -0.1 * auf + 0.03 * hol, beuge: 0.1 * auf, tief: 8 * hol, hals: mix(STAND.hals, -1.12, auf) + 0.22 * hol + bebt, kopf: mix(STAND.kopf, -1.08, auf) + 0.25 * hol + bebt * 2,
    kiefer: 0.03 + (0.3 + 0.03 * Math.sin(TAU * 5 * p)) * glatt(0.2, 0.32, p) * (1 - glatt(0.7, 0.8, p)), zaehne: mix(1, 0.12, auf), ohr: 0.75 * auf, kamm: 0.6 + 0.4 * auf, rute: 2.12 - 0.1 * auf, wph: p * 2,
  };
}

/** Der Biss schnappt auf Bild 5 zu. */
export const BISS = 5;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, { y: 40, kamm: 1, ohr: 0.5, kiefer: 0.15 }],
  [2.2, { x: -95, y: 165, neig: -0.05, beuge: 0.7, tief: 60, hals: 0.02, kopf: 0.08, kiefer: 0.12, ohr: 1, rute: 2.75, ...pfote('vn', 186, 0, -0.5), ...pfote('vf', 250, 0, -0.3) }],
  [3.7, { x: 120, y: -40, neig: -0.34, beuge: -0.5, tief: 0, hals: -0.35, kopf: -0.1, kiefer: 1, rute: 2.9, ...pfote('vn', 470, -330, 0.3, 0.6), ...pfote('vf', 540, -380, 0.2, 0.5), ...pfote('hn', -350, -10, 0.95, 0.7), ...pfote('hf', -280, -16, 0.95, 0.7) }, 'wucht'],
  [BISS, { x: 290, y: 40, neig: 0.14, beuge: 0.25, tief: 40, hals: 0.1, kopf: 0.14, kiefer: 0.1, rute: 3.1, ...pfote('vn', 520, 0, -0.4), ...pfote('vf', 600, 0, -0.45), ...pfote('hn', -90, -90, 0.5, 0.6), ...pfote('hf', -10, -60, 0.4, 0.5) }, 'gerade'],
  [6.4, { x: 300, y: 115, neig: 0.08, beuge: 0.5, tief: 55, hals: 0.2, kopf: 0.3, kiefer: 0.06, rute: 2.5, ...pfote('hn', -30, 0, -0.05), ...pfote('hf', 50, 0, -0.15) }, 'aus'],
  [7.6, { x: 285, y: 105, hals: 0.02, kopf: -0.12 }],
  [8.8, { x: 262, y: 130, hals: 0.14, kopf: 0.2, kiefer: 0.1 }],
  [10.6, { x: 140, y: 30, neig: -0.08, beuge: 0.1, tief: 10, hals: -0.2, kopf: 0.12, kiefer: 0.25, ...pfote('vn', 350, -90, 0.3, 0.4), ...pfote('vf', 430, -70, 0.2, 0.3), ...pfote('hn', -170, -10, -0.3, 0.1), ...pfote('hf', -90, -10, -0.35, 0.1) }],
  [12.4, { x: 20, y: 34, neig: 0.02, hals: -0.35, ...pfote('vn', 210, -50, 0.1, 0.2), ...pfote('vf', 280, -56, 0.1, 0.2), ...pfote('hn', -370, -46, 0, 0.2), ...pfote('hf', -290, -40, 0, 0.2) }, 'gerade'],
  [14, { ...STAND, y: 74, tief: 26, beuge: 0.2, kamm: 0.9, ohr: 0.3 }, 'aus'],
  [16, STAND],
];
export const beisst = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), wph: i / 6 });

/** Tod: Der Treffer reißt den Kopf hoch, die Vorderläufe knicken ein, er bricht über die Brust zusammen. */
const STERBEN: Stuetze<Pose>[] = [
  [0, { hals: -0.6 }],
  [1.2, { x: -50, y: -16, neig: -0.12, beuge: 0.3, hals: -1, kopf: -0.35, kiefer: 0.8, ohr: 1, kamm: 1, rute: 2.6, ...pfote('vn', 210, -90, 0.5, 0.6), ...pfote('vf', 290, -60, 0.4, 0.5) }, 'aus'],
  [3.2, { x: -20, y: 90, neig: 0.12, beuge: 0.2, tief: 60, hals: -0.4, kopf: 0.1, kiefer: 0.6, ...pfote('vn', 250, 0, -0.7), ...pfote('vf', 340, 0, -0.8) }],
  [6, { x: 40, y: 270, neig: 0.16, beuge: 0.1, tief: 70, hals: 0.22, kopf: 0.25, kiefer: 0.25, platt: 0.5, rute: 2.7, ...pfote('vn', 470, -6, -1.15), ...pfote('vf', 540, -4, -1.2), ...pfote('hn', -330, 0, 0.9, 0.2), ...pfote('hf', -270, 0, 0.8, 0.2) }, 'wucht'],
  [7.4, { y: 330, neig: 0.06, hals: 0.3, kopf: 0.05, platt: 1, kamm: 0.4, rute: 2.95 }, 'aus'],
  [16, { y: 340 }],
];
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, i), wph: klemme(i / 16) });
