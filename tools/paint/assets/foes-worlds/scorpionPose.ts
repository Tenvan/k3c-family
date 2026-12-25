// Skorpion: Haltung und Gerippe. Einheit rund 0,1 Bildpunkt, Boden y = 0; der Stachel steht im Stand 774 hoch wie die Ohren des Wolfs. Blick nach rechts.
import { klemme, mix } from '../../core';
import { knick, kreuz, plus, type Abb, type P2 } from '../foes/rig';

/** Beine: Paar 1 vorn .. 4 hinten; n = nah, f = fern. */
export const BEINE = ['n1', 'n2', 'n3', 'n4', 'f1', 'f2', 'f3', 'f4'] as const;
export type Bein = (typeof BEINE)[number];
export interface Pose extends Record<string, number> {
  /** Leib: Versatz und Neigung in Grad (+ = Kopf tief). */
  x: number; y: number; neig: number;
  /** Schweif: Richtung des ersten Glieds in Grad (180 = nach hinten, 90 = hoch), Krümmung je Glied, Zittern der Spitze. */
  sw: number; kr: number; zit: number;
  /** Nahe und ferne Schere: Handgelenk ab Schulter, Winkel (+ = Spitze tief), Öffnung 0..1. */
  nx: number; ny: number; nw: number; nz: number; fx: number; fy: number; fw: number; fz: number;
  /** Glut des Stachels, Mundwerkzeuge 0..1, eingezogene Beine beim Sterben, Phase. */
  glut: number; maul: number; roll: number; ph: number;
}
/** Fußpunkte im Stand; ferne Füße stehen etwas höher im Bild, der Skorpion ist breit. */
export const FUSS: Record<Bein, number> = { n1: 330, n2: 90, n3: -170, n4: -420, f1: 400, f2: 180, f3: -70, f4: -310 };
export const hoch = (b: Bein) => (b[0] === 'f' ? -30 : 0);
export const fuss = (b: Bein, dx: number, y = 0): Partial<Pose> => ({ [`${b}x`]: FUSS[b] + dx, [`${b}y`]: hoch(b) + y });
export const alle = (dx: number, y = 0): Partial<Pose> => Object.assign({}, ...BEINE.map((b) => fuss(b, dx, y)));
export const STAND = { x: 0, y: 0, neig: 0, sw: 148, kr: 33, zit: 0, nx: 250, ny: 60, nw: -6, nz: 0.4, fx: 268, fy: -20, fw: -14, fz: 0.5, glut: 1, maul: 0.2, roll: 0, ph: 0, ...alle(0) } as Pose;

const HUEFTE: Record<Bein, P2> = { n1: [140, 46], n2: [60, 58], n3: [-40, 60], n4: [-130, 50], f1: [170, 10], f2: [96, 16], f3: [0, 16], f4: [-90, 10] };
/** Länge der fünf Schweifglieder und des Stachels. */
export const GLIED = [142, 150, 156, 160, 160];
export const STACHEL = 176;
export interface Glieder { huefte: P2; knie: P2; fuss: P2 }
export interface Schere { schulter: P2; ellbogen: P2; hand: P2; A: Abb; auf: number }
export interface Gerippe { o: Pose; K: Abb; bein: Record<Bein, Glieder>; schweif: P2[]; stich: Abb; spitze: P2; nah: Schere; fern: Schere }

/** Vordere Knie knicken nach vorn, hintere nach hinten; immer über der Hüfte. */
function knie(h: P2, f: P2, paar: number): P2 {
  if (paar === 1 || paar === 4) return knick(h, f, [190, 262], paar === 1 ? 1 : -1);
  const s = paar === 2 ? 1 : -1;
  return [mix(h[0], f[0], 0.45) + s * 46, h[1] - 108 + 0.16 * Math.abs(f[0] - h[0]) + 0.3 * Math.min(0, f[1] + 20)];
}

function schere(K: Abb, s: P2, dx: number, dy: number, w: number, auf: number): Schere {
  // Hand und Ellbogen bleiben über dem Boden, auch wenn er sich duckt oder liegt
  const schulter = K(...s), [x, y] = plus(schulter, [dx, dy]), hand: P2 = [x, Math.min(-96, y)], [u, v] = knick(schulter, hand, [142, 146], -1), ellbogen: P2 = [u, Math.min(-42, v)];
  return { schulter, hand, ellbogen, A: kreuz(hand, w), auf: klemme(auf, 0, 1.2) };
}

export function gerippe(o: Pose): Gerippe {
  const K = kreuz([o.x, -196 + o.y], o.neig), bein = {} as Record<Bein, Glieder>, schweif: P2[] = [K(-262, -34)];
  for (const b of BEINE) {
    const huefte = K(...HUEFTE[b]), paar = Number(b[1]), zu = klemme(o.roll), f0: P2 = [o[`${b}x`], Math.min(hoch(b), o[`${b}y`])];
    const f: P2 = [mix(f0[0], huefte[0] + (2.5 - paar) * 50, zu), mix(f0[1], huefte[1] - 40, zu * 0.45)];
    bein[b] = { huefte, knie: knie(huefte, f, paar), fuss: f };
  }
  let w = o.sw - o.neig;
  for (const [i, l] of GLIED.entries()) {
    const [x, y] = schweif[i], a = (w * Math.PI) / 180;
    schweif.push([x + Math.cos(a) * l, Math.min(-30, y - Math.sin(a) * l)]);
    w -= o.kr + (i > 2 ? o.zit : 0);
  }
  const stich = kreuz(schweif[5], -w);
  return { o, K, bein, schweif, stich, spitze: stich(STACHEL, 62), nah: schere(K, [176, 24], o.nx, o.ny, o.nw, o.nz), fern: schere(K, [214, -16], o.fx, o.fy, o.fw, o.fz) };
}
