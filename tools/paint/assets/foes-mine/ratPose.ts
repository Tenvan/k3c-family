// Ratte: Haltung und Gerippe. Ursprung = Boden unter der Leibesmitte, y nach unten, Blick nach rechts; Ohrspitze im Stand rund 330 hoch. Winkel im Bogenmaß, + = nach unten.
import { klemme, type Gl } from '../../core';
import { kreuz, TAU, type Abb, type P2 } from '../foes/rig';

export type Pfote = 'vn' | 'vf' | 'hn' | 'hf';
/** Je Pfote x, y (Ballen) und a = Neigung der Sohle (+ = Ferse hoch). */
export interface Pose extends Record<string, number> {
  /** Rumpf: Lage, Neigung, Krümmung des Buckels, 1 = platt am Boden. */
  x: number; y: number; neig: number; beuge: number; platt: number;
  /** Kopf: Neigung, Vorstrecken, Kiefer (0 zu .. 1 auf), Ohren (1 angelegt), Nase (Schnuppern), Sträuben des Fells. */
  kopf: number; reck: number; kiefer: number; ohr: number; nase: number; straub: number;
  /** Schwanz: Richtung am Ansatz, Krümmung je Glied, Wellenhub und Phase. */
  sw: number; kruemm: number; welle: number; wph: number;
  vnx: number; vny: number; vna: number; vfx: number; vfy: number; vfa: number; hnx: number; hny: number; hna: number; hfx: number; hfy: number; hfa: number;
}
export const pfote = (b: Pfote, x: number, y = 0, a = 0): Partial<Pose> => ({ [`${b}x`]: x, [`${b}y`]: y, [`${b}a`]: a });

export const STAND = {
  x: 0, y: 0, neig: 0, beuge: 0.35, platt: 0, kopf: 0.16, reck: 0, kiefer: 0.05, ohr: 0, nase: 0, straub: 0.3, sw: 2.9, kruemm: 0.02, welle: 0.16, wph: 0,
  ...pfote('vn', 118), ...pfote('vf', 176), ...pfote('hn', -96), ...pfote('hf', -38),
} as Pose;

export interface Gerippe {
  o: Pose;
  /** Mittellinie mit Breite oben und unten, von der Kruppe zum Genick. */
  rumpf: [number, number, number, number][];
  schwanz: Gl[];
  kopf: Abb; kopfW: number;
  /** Vorn: Schulter, Ellbogen, Handgelenk, Ballen. Hinten: Hüfte, Knie, Ferse, Ballen. */
  bein: Record<Pfote, P2[]>;
}
const GRAD = 180 / Math.PI;

/** Mittelgelenk zwischen a und b; seite +1 knickt nach vorn. Liegen beide dicht beieinander, schieben sich die Knochen zusammen, statt umzuschlagen. */
function knick(a: P2, b: P2, [l1, l2]: P2, seite: number): P2 {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.hypot(dx, dy)), s = Math.max(d / ((l1 + l2) * 0.998), Math.min(1, 0.45 + d / ((l1 + l2) * 1.4))), m = l1 * s, n = l2 * s, u = klemme((m * m - n * n + d * d) / (2 * d), -m * 0.4, m), h = Math.sqrt(m * m - u * u) * seite;
  return [a[0] + (dx * u + dy * h) / d, a[1] + (dy * u - dx * h) / d];
}

function schwanz(o: Pose, ansatz: P2, w: number): Gl[] {
  const p: Gl[] = [];
  let [x, y] = ansatz;
  for (let i = 0; i < 9; i++) {
    const v = w + o.kruemm * i + o.welle * (0.25 + i * 0.22) * Math.sin(TAU * (o.wph - i * 0.12));
    p.push([x, y, 21 - i * 1.9]);
    x += Math.cos(v) * 54;
    y = Math.min(y + Math.sin(v) * 54, -13);
  }
  return p;
}

export function gerippe(o: Pose): Gerippe {
  const M: P2 = [o.x, -176 + o.y], b = o.beuge, H = kreuz(M, (o.neig - 0.46 * b) * GRAD), V = kreuz(M, (o.neig + 0.4 * b) * GRAD), flach = 1 - 0.35 * o.platt;
  const teil = (A: Abb, x: number, y: number, oben: number, unten: number): [number, number, number, number] => [...A(x, y - 26 * b), oben * flach, unten * flach];
  const K = kreuz(V(196 + o.reck, 10 - 26 * b), (o.kopf + o.neig * 0.35) * GRAD), hinten = (n: 'hn' | 'hf', dx: number): P2[] => {
    const ballen: P2 = [o[`${n}x`], o[`${n}y`] - 12], a = o[`${n}a`], ferse: P2 = [ballen[0] - Math.cos(a) * 66, ballen[1] - Math.sin(a) * 66 - 6], h = H(-118 + dx, 24);
    return [h, knick(h, ferse, [84, 80], 1), ferse, ballen];
  }, vorn = (n: 'vn' | 'vf', dx: number): P2[] => {
    const ballen: P2 = [o[`${n}x`], o[`${n}y`] - 11], a = o[`${n}a`], gelenk: P2 = [ballen[0] - Math.cos(a + 0.9) * 26, ballen[1] - Math.sin(a + 0.9) * 26], s = V(112 + dx, 46);
    return [s, knick(s, gelenk, [62, 62], -1), gelenk, ballen];
  };
  return {
    o, kopf: K, kopfW: o.kopf + o.neig * 0.35, schwanz: schwanz(o, H(-226, 44), o.sw + o.neig * 0.4),
    rumpf: [teil(H, -232, 40, 22, 26), teil(H, -188, 14, 66, 72), teil(H, -108, -2, 92, 80), teil(kreuz(M, o.neig * GRAD), -6, -4, 92, 78), teil(V, 86, 4, 80, 74), teil(V, 150, 10, 62, 66), teil(V, 204 + o.reck * klemme(0.7), 14, 48, 46)],
    bein: { vn: vorn('vn', 0), vf: vorn('vf', 22), hn: hinten('hn', 0), hf: hinten('hf', 24) },
  };
}
