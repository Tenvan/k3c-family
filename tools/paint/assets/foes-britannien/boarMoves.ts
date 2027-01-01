// Wildeber: Galopp des Wolfs mit tiefem Kopf, Scharren, Ansturm mit Hauerstoß nach oben, Sturz. Zeiten wie beim Wolf.
import { glatt, klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { lauf as wolfslauf, stirbt as wolfstod } from '../foes/wolfMoves';
import { pfote, STAND as WOLF, type Pose } from '../foes/wolfPose';

export const STAND = {
  ...WOLF, hals: 0.3, kopf: 0.42, rute: 1.9, kamm: 0.55, kiefer: 0.05,
  ...pfote('vn', 158, 0, -0.04), ...pfote('vf', 246, 0, -0.08), ...pfote('hn', -388, 0, 0.1), ...pfote('hf', -318, 0, 0.06),
} as Pose;

export function lauf(p: number, weg: number): Pose {
  const o = wolfslauf(p, weg);
  // Der schwere Leib federt weniger als der des Wolfs, der Kopf pflügt voran
  return { ...o, y: o.y * 0.7 + 6, beuge: o.beuge * 0.45, hals: 0.3 + 0.09 * welle(p, 1, 0.72), kopf: 0.4 - 0.09 * welle(p, 1, 0.66), kiefer: 0.12, kamm: 0.9 + 0.1 * welle(p, 1, 0.3), rute: 3.3 + 0.2 * welle(p, 1, 0.5) };
}

/** Stand: schwerer Atem, die Schnauze zuckt, der Schwanz schlägt. */
export function steht(p: number): Pose {
  const a = 0.5 - 0.5 * welle(p), z = Math.max(0, welle(p, 1, 0.6)) ** 8;
  return { ...STAND, y: 7 * a, tief: 8 * a, hals: STAND.hals + 0.05 * welle(p, 1, 0.3), kopf: STAND.kopf + 0.05 * welle(p, 1, 0.42) - 0.1 * z, kiefer: 0.05 + 0.08 * z, ohr: 0.7 * z, kamm: 0.55 + 0.15 * a, rute: STAND.rute + 0.35 * welle(p, 2, 0.2), wph: p };
}

/** Scharren: Zweimal reißt der Vorderlauf den Boden auf, dann wirft er den Kopf hoch und schnaubt. */
export function scharrt(p: number): Pose {
  const s = klemme((p - 0.08) / 0.56), u = (s * 2) % 1, an = glatt(0, 0.08, p) * (1 - glatt(0.6, 0.68, p)), zug = s > 0 && s < 1 ? (u < 0.45 ? glatt(0, 0.45, u) : 1 - glatt(0.45, 1, u)) : 0;
  const hoch = s > 0 && s < 1 && u < 0.45 ? Math.sin((Math.PI * u) / 0.45) : 0, wurf = glatt(0.64, 0.74, p) * (1 - glatt(0.86, 0.99, p));
  return {
    ...STAND, x: -14 * an, y: 16 * an, tief: 26 * an, neig: 0.05 * an - 0.05 * wurf, hals: STAND.hals + 0.16 * an - 0.34 * wurf, kopf: STAND.kopf + 0.16 * an - 0.5 * wurf + 0.03 * Math.sin(p * 88) * an, kiefer: 0.05 + 0.3 * wurf, kamm: 0.6 + 0.4 * Math.max(an, wurf), ohr: 0.5 * an,
    rute: STAND.rute + 0.4 * welle(p, 4, 0.2), ...pfote('vn', mix(158, 292, zug), -74 * hoch, mix(-0.04, -0.34, zug) + 0.6 * hoch, 0.9 * hoch), wph: p,
  } as Pose;
}
/** Zeiten, zu denen der Huf die Erde nach hinten schleudert (Anteil des Umlaufs). */
export const WUERFE = [0.206, 0.486];
/** Beginn des Schnaubens. */
export const SCHNAUBT = 0.735;

/** Der Hauerstoß trifft auf Bild 5. */
export const STOSS = 5;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, { kamm: 0.8 }],
  [2.2, { x: -110, y: 96, neig: 0.06, beuge: 0.5, tief: 40, hals: 0.5, kopf: 0.72, kiefer: 0.05, ohr: 1, kamm: 1, rute: 2.8, ...pfote('vn', 176, 0, -0.4), ...pfote('vf', 250, 0, -0.3) }],
  [4, { x: 176, y: 40, neig: 0.07, beuge: -0.2, tief: 30, hals: 0.52, kopf: 0.78, rute: 3.2, ...pfote('vn', 420, -60, -0.2, 0.3), ...pfote('vf', 500, -90, -0.1, 0.3), ...pfote('hn', -250, -10, 0.9, 0.6), ...pfote('hf', -170, -16, 0.9, 0.6) }, 'wucht'],
  // Kopf und Brust reißen nach oben: Die Hauer schlitzen von unten
  [STOSS, { x: 310, y: -24, neig: -0.2, beuge: 0.2, tief: -10, hals: -0.34, kopf: -0.5, kiefer: 0.5, ohr: 0.4, rute: 3.4, ...pfote('vn', 470, -96, 0.1, 0.5), ...pfote('vf', 560, -130, 0.1, 0.5), ...pfote('hn', -96, 0, 0.2), ...pfote('hf', 0, 0, 0.1) }, 'gerade'],
  [6.2, { x: 314, y: -20, neig: -0.24, hals: -0.46, kopf: -0.66, kiefer: 0.6, kamm: 1 }, 'aus'],
  [8, { x: 290, y: 66, neig: 0.03, beuge: 0.3, tief: 44, hals: 0.26, kopf: 0.3, kiefer: 0.14, rute: 2.4, ...pfote('vn', 450, 0, -0.2), ...pfote('vf', 530, 0, -0.25) }, 'wucht'],
  [9.2, { y: 50, hals: 0.34, kopf: 0.5 }],
  [10.8, { x: 140, y: 20, neig: 0, beuge: 0.1, tief: 10, hals: 0.24, ...pfote('vn', 330, -60, 0.2, 0.4), ...pfote('vf', 410, -40, 0.1, 0.3), ...pfote('hn', -170, -10, -0.2, 0.1), ...pfote('hf', -90, -10, -0.2, 0.1) }],
  [12.6, { x: 30, y: 24, ...pfote('vn', 196, -46, 0.1, 0.2), ...pfote('vf', 276, -40, 0.1, 0.2), ...pfote('hn', -350, -40, 0, 0.2), ...pfote('hf', -270, -36, 0, 0.2) }, 'gerade'],
  [14, { ...STAND, y: 44, tief: 20, beuge: 0.1, kamm: 0.8 }, 'aus'],
  [16, STAND],
];
export const stoesst = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), wph: i / 6 });

/** Tod des Wolfs, gedämpft: Der Ebervorderleib bricht ein und schiebt sich noch ein Stück. */
export const stirbt = (i: number): Pose => {
  const o = wolfstod(i), t = glatt(2, 7, i);
  return { ...o, y: o.y * 0.78, neig: o.neig + 0.05 * t, hals: mix(STAND.hals - 0.75 * glatt(0, 1.2, i), 0.28, t), kopf: mix(STAND.kopf - 0.6 * glatt(0, 1.2, i), 0.2, t), kamm: o.kamm * 0.8, rute: 2.2 };
};
