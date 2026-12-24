// Kristallherz-Wächter: ein Koloss aus großen Prismen, vorn auf einen Arm gestützt. Die Haltung sagt, wo Leib, Kopf, Hände und Füße sind; hier wird daraus die Lage jedes Steins.
// Einheiten: Spitze des großen Rückenturms bei rund 1830, Ursprung = Fußpunkt, Blick nach rechts.
import { welle } from '../foes/keys';
import { knick, kreuz, lot, plus, zwischen, type Abb, type P2 } from '../foes/rig';
import type { Lage } from './bossSheet';

export interface Haltung extends Record<string, number> {
  /** Leibmitte und Neigung, Atem 0..1. */
  hx: number; hy: number; bw: number; atem: number;
  /** Kopf im Leibkreuz, Drehung, Kiefer, Hörner angelegt (Grad nach hinten). */
  kx: number; ky: number; kw: number; maul: number; horn: number;
  /** Nahe Faust und Stützfaust (Weltlage), Drehung; Knick des Stützarms 1 = nach vorn, -1 = nach hinten. */
  nx: number; ny: number; nd: number; vx: number; vy: number; vd: number; ev: number;
  /** Finger der nahen Hand und der Stützhand geöffnet 0..1; Nachhängen des Schulterblocks (Versatz und Drehung). */
  krn: number; krv: number; sx: number; sy: number; sw: number;
  /** Füße nah (vorn) und fern (hinten). */
  anx: number; any: number; afx: number; afy: number;
  /** Brustplatten geöffnet 0..1, Licht des Herzens, Lage im Umlauf, Kraft des Wogens. */
  offen: number; glut: number; phase: number; wog: number;
  /** Bodenkristalle: Bilder seit dem Riss (0 = keine) und seit dem Zerspringen; stoss = 1 unter der Stützfaust, sonst ringsum. */
  seit: number; bruch: number; stoss: number;
  /** Zittern. */
  beben: number;
}

export type Teil =
  | 'rumpf' | 'becken' | 'nacken' | 'turm1' | 'turm2' | 'turm3' | 'herz' | 'plO' | 'plU' | 'plV' | 'plH' | 'schulterN' | 'schulterF' | 'oberarmN' | 'oberarmF' | 'unterarmN' | 'unterarmF' | 'faustN' | 'faustF'
  | 'schenkelN' | 'schenkelF' | 'wadeN' | 'wadeF' | 'fussN' | 'fussF' | 'schaedel' | 'braue' | 'kiefer' | 'kamm1' | 'kamm2' | 'kamm3';

/** Verzug im Atem (Bilder von 12), Hub in Einheiten; Füße, Stützfaust und Waden stehen. */
const NACH: Record<Teil, [number, number]> = {
  rumpf: [0, 8], becken: [0, 3], nacken: [1, 8], turm1: [1, 14], turm2: [1.7, 17], turm3: [2.4, 13], herz: [0, 5], plO: [0.6, 9], plU: [1.4, 8], plV: [1, 10], plH: [0.8, 9], schulterN: [1.3, 16], schulterF: [1.6, 8],
  oberarmN: [2, 11], oberarmF: [1.8, 3], unterarmN: [2.6, 9], unterarmF: [0, 0], faustN: [3, 9], faustF: [0, 0], schenkelN: [0, 2], schenkelF: [0, 2], wadeN: [0, 0], wadeF: [0, 0], fussN: [0, 0], fussF: [0, 0],
  schaedel: [2.2, 9], braue: [2.6, 9], kiefer: [3, 7], kamm1: [2.7, 10], kamm2: [3.1, 11], kamm3: [3.5, 10],
};
export const TEILE = Object.keys(NACH) as Teil[];

/** Ort im Leibkreuz, Drehung, Weg beim Öffnen der Brust. */
const LEIB: Partial<Record<Teil, [P2, number, P2]>> = {
  rumpf: [[-30, -20], 0, [0, 0]], becken: [[-90, 262], 4, [0, 0]], nacken: [[196, -286], 70, [0, 0]], turm1: [[-232, -306], -14, [-24, -40]], turm2: [[-388, -190], -44, [-24, -26]], turm3: [[-20, -330], 6, [10, -36]],
  herz: [[122, 4], 4, [26, 0]], plO: [[104, -214], -8, [20, -76]], plU: [[84, 250], 6, [10, 70]], plV: [[290, 8], 0, [92, 10]], plH: [[-96, 30], 0, [-100, 8]], schulterN: [[-196, -226], -6, [-40, -30]], schulterF: [[238, -196], 0, [40, -20]],
};
/** Im Kopfkreuz. */
const KOPF: Partial<Record<Teil, [P2, number]>> = { schaedel: [[0, 0], 0], braue: [[96, -30], 4], kamm1: [[34, -128], 12], kamm2: [[-60, -112], -20], kamm3: [[-128, -52], -48] };

export interface Waechter { h: Haltung; lagen: Record<Teil, Lage>; leib: Abb; kopf: Abb; an: (t: Teil) => Abb; /** Steine, die aus der Reihe fallen und vor allen anderen liegen. */ vorn?: Teil[] }

const ARM_N: P2 = [360, 330], ARM_F: P2 = [400, 500], BEIN: P2 = [290, 270];
/** Abstand der Faustmitte vom Handgelenk, Höhe des Knöchels. */
const GELENK = 118;
export const KNOECHEL = 84;

function glieder(h: Haltung, lagen: Record<Teil, Lage>, B: Abb): void {
  const arm = (s: 'N' | 'F', hand: P2, dreh: number, laenge: P2, seite: number) => {
    const S = plus(lagen[`schulter${s}`].ort, s === 'N' ? [-30, 70] : [20, 30]), g = kreuz(hand, dreh)(0, -GELENK), e = knick(S, g, laenge, seite), w1 = -lot(S, e), w2 = -lot(e, g);
    lagen[`oberarm${s}`] = { ort: zwischen(S, e, 0.55), w: w1 };
    lagen[`unterarm${s}`] = { ort: zwischen(e, g, 0.52), w: w2 };
    lagen[`faust${s}`] = { ort: hand, w: dreh };
  };
  arm('N', [h.nx, h.ny], h.nd, ARM_N, -1);
  arm('F', [h.vx, h.vy], h.vd, ARM_F, h.ev);
  for (const [s, x, fuss] of [['N', 40, [h.anx, h.any]], ['F', -236, [h.afx, h.afy]]] as ['N' | 'F', number, P2][]) {
    const H = B(x, 300), k = knick(H, fuss, BEIN, 1);
    lagen[`schenkel${s}`] = { ort: zwischen(H, k, 0.5), w: -lot(H, k) };
    lagen[`wade${s}`] = { ort: zwischen(k, fuss, 0.48), w: -lot(k, fuss) };
    lagen[`fuss${s}`] = { ort: plus(fuss, [26, 34]), w: 0 };
  }
}

export function waechter(h: Haltung): Waechter {
  const B = kreuz([h.hx, h.hy], h.bw), K = kreuz(B(h.kx, h.ky), h.kw), lagen = {} as Record<Teil, Lage>, an = (t: Teil) => kreuz(lagen[t].ort, lagen[t].w);
  for (const [t, [o, d, aus]] of Object.entries(LEIB) as [Teil, [P2, number, P2]][]) lagen[t] = { ort: B(o[0] * (1 + 0.02 * h.atem) + aus[0] * h.offen, o[1] * (1 + 0.03 * h.atem) + aus[1] * h.offen), w: h.bw + d };
  for (const [t, [o, d]] of Object.entries(KOPF) as [Teil, [P2, number]][]) lagen[t] = { ort: K(...o), w: h.kw + d - (t.startsWith('kamm') ? h.horn : 0) };
  lagen.kiefer = { ort: kreuz(K(-40, 74), h.kw + 24 * h.maul)(104, 66 + 46 * h.maul), w: h.kw + 4 + 24 * h.maul };
  // Der Schulterblock kommt der Bewegung des Leibs später nach, Arm und Turm nimmt er mit
  for (const [t, zug] of [['schulterN', 1], ['turm1', 0.5]] as [Teil, number][]) lagen[t] = { ort: plus(lagen[t].ort, [h.sx * zug, h.sy * zug]), w: lagen[t].w + h.sw * zug };
  glieder(h, lagen, B);
  for (const [n, t] of TEILE.entries()) {
    const [verzug, hub] = NACH[t], a = h.wog * welle(h.phase, 1, verzug / 12), b = h.wog * welle(h.phase, 1, verzug / 12 + 0.25), z = h.beben * Math.sin(n * 91.7 + h.phase * 60), l = lagen[t], k = hub > 0 ? 1 : 0;
    lagen[t] = { ...l, ort: [l.ort[0] + 0.3 * hub * b + 8 * z, l.ort[1] + hub * a + 6 * h.beben * Math.cos(n * 57)], w: l.w + k * 1.4 * b + 1.4 * z, gier: 7 * a * k + 3 * z, nick: 4 * b * k };
  }
  return { h, lagen, leib: B, kopf: an('schaedel'), an };
}
