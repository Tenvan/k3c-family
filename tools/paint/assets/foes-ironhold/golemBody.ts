// Lava-Golem: gedrungener Riese aus erstarrter Lava. Auf dem Buckel raucht ein Krater, in den Fugen steht die Glut.
import { klemme, mix, type Gl } from '../../core';
import { plus, richtung, strecke, zwischen, type P2 } from '../foes/rig';
import { gerippe, type Arm, type Bein, type Gerippe, type Haltung, type Mass } from '../foes/skeleton';
import { glutkern, knochen, kruste, scholle, type Glutlage } from './bossRock';
import { teil, type Glutblatt } from './bossSheet';
import { golemkopf } from './golemHead';

/** Einheiten: Kraterrand im Stand. */
export const HOCH = 1390;
export const MASS: Mass = { bein: [250, 230], arm: [390, 400], rumpf: 420, schulterN: [-215, -70], schulterF: [285, -60], huefteN: [-150, 30], huefteF: [150, 24], knoechel: 84, ballen: 140, ferse: 112 };

/** Haltung in Zahlen. Arme ab Schulter: Winkel und Reichweite; zk zieht beide Fäuste zu (zx, zy), die ferne um zb weiter vorn; glut = Hitze im Leib, feuer = Kraft der Kraterflamme, seit = wie weit er die Hüfte beim Gehen zur Seite dreht, pha = Lage des Wallens 0..1. */
export interface Golemhaltung extends Haltung { aw: number; al: number; fw: number; fl: number; zk: number; zx: number; zy: number; zb: number; glut: number; pha: number; offen: number; feuer: number; seit: number }
export type Golem = Gerippe<Golemhaltung>;

/** Setzt beide Hände aus Winkel und Reichweite ab Schulter; auf dem Weg zum Ziel (zk) schwingen sie erst im Bogen aus. */
export function golem(h: Golemhaltung): Golem {
  const m: Mass = { ...MASS, huefteN: [MASS.huefteN[0] + h.seit, MASS.huefteN[1]], huefteF: [MASS.huefteF[0] - h.seit, MASS.huefteF[1]] }, g = gerippe(h, m), zu = klemme(h.zk) ** 2;
  const n = zwischen(plus(g.armN.schulter, richtung(h.aw, h.al)), [h.zx, h.zy], zu), v = zwischen(plus(g.armF.schulter, richtung(h.fw, h.fl)), [h.zx + h.zb, h.zy + 10], zu);
  return gerippe({ ...h, nx: n[0], ny: n[1], vx: v[0], vy: v[1] }, m);
}

const lage = (g: Golem, lk: number, k = 1): Glutlage => ({ k: klemme(g.h.glut * k), phase: g.h.pha, lk });

/** Faust oder offene Pranke: Handrücken aus einem Block, davor vier Fingerbrocken. */
function pranke(b: Glutblatt, a: Arm, q: Glutlage, seed: number, offen: number): void {
  const T = teil(a.hand, (strecke(a.ellbogen, a.hand) * 180) / Math.PI - 90), s = 1.28, S = (p: P2[]): P2[] => p.map(([x, y]) => [x * s, y * s]);
  glutkern(b, T, [[0, -30, 82 * s], [0, 40, 84 * s]], q, seed);
  scholle(b, T, S([[-104, -62], [-40, -104], [54, -100], [106, -50], [104, 26], [30, 44], [-96, 32]]), { seed, lk: q.lk, saum: 0.5 * q.k });
  for (let i = 0; i < 4; i++) {
    const x = -78 + i * 51, l = 62 + 14 * Math.sin(i + seed) + 44 * offen, d = (i - 1.5) * 16 * offen;
    scholle(b, T, S([[x - 25, 32], [x + 20, 28], [x + 27 + d, 32 + l * 0.6], [x + 12 + d * 1.4, 34 + l], [x - 16 + d * 1.4, 34 + l], [x - 28 + d, 36 + l * 0.5]]), { seed: seed + i + 3, lk: q.lk, saum: 0.7 * q.k, ao: 0.75 });
  }
  scholle(b, T, S([[62, -50], [108, -34], [132 + 20 * offen, 16], [116 + 24 * offen, 58], [88, 44], [80, -4]]), { seed: seed + 9, lk: q.lk, saum: 0.5 * q.k });
}

function arm(b: Glutblatt, a: Arm, q: Glutlage, seed: number, offen: number): void {
  const O = knochen(a.schulter, a.ellbogen), U = knochen(a.ellbogen, a.hand), l1 = Math.hypot(a.ellbogen[0] - a.schulter[0], a.ellbogen[1] - a.schulter[1]), l2 = Math.hypot(a.hand[0] - a.ellbogen[0], a.hand[1] - a.ellbogen[1]);
  glutkern(b, O, [[0, 0, 112], [0, l1 * 0.6, 96], [0, l1, 80]], q, seed);
  kruste(b, O, q, { l: [-40, l1 * 0.92], w: (t) => mix(140, 98, t), reihen: 3, quer: 2, spalt: 15, seed });
  glutkern(b, U, [[0, -10, 88], [0, l2 * 0.5, 118], [0, l2 * 0.95, 108]], q, seed + 1);
  kruste(b, U, q, { l: [-46, l2 * 0.84], w: (t) => 96 + 60 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.72)), reihen: 3, quer: 3, spalt: 17, seed: seed + 1 });
  // Ellbogensporn
  scholle(b, U, [[-90, -60], [-40, -100], [30, -84], [52, -20], [-20, 20], [-104, -6]], { seed: seed + 5, lk: q.lk, saum: 0.3 * q.k, ton: 0.1 });
  pranke(b, a, q, seed + 2, offen);
}

function bein(b: Glutblatt, l: Bein, q: Glutlage, seed: number): void {
  const O = knochen(l.huefte, l.knie), U = knochen(l.knie, l.knoechel), Z = teil(l.knoechel, l.dreh, 1.3), l1 = Math.hypot(l.knie[0] - l.huefte[0], l.knie[1] - l.huefte[1]), l2 = Math.hypot(l.knoechel[0] - l.knie[0], l.knoechel[1] - l.knie[1]);
  glutkern(b, U, [[0, 0, 98], [0, l2 * 0.7, 76]], q, seed + 1);
  // Fuß: Klotz mit drei Zehen, unter der Sohle steht die heißeste Glut
  glutkern(b, Z, [[-46, 36, 34], [40, 36, 34], [96, 46, 24]], { ...q, k: klemme(q.k * 1.35) }, seed + 3);
  for (const [i, x] of [92, 54, 118].entries()) scholle(b, Z, [[x - 32, -2 + i * 5], [x + 14, -6 + i * 4], [x + 42, 28], [x + 36, 62], [x - 22, 64]], { seed: seed + 20 + i, lk: q.lk, saum: 0.8 * q.k });
  scholle(b, Z, [[-92, 0], [-60, -48], [28, -56], [76, -14], [74, 48], [40, 54], [-20, 46], [-84, 60]], { seed: seed + 24, lk: q.lk, saum: 0.6 * q.k });
  glutkern(b, O, [[0, -20, 132], [0, l1, 100]], q, seed);
  kruste(b, O, q, { l: [-30, l1 * 0.95], w: (t) => mix(156, 118, t), reihen: 2, quer: 3, spalt: 15, seed });
  kruste(b, U, q, { l: [-10, l2 * 0.98], w: (t) => mix(112, 122, t), reihen: 2, quer: 2, spalt: 15, seed: seed + 1 });
  scholle(b, U, [[-52, -64], [44, -70], [96, -20], [70, 46], [-10, 62], [-70, 20]], { seed: seed + 6, lk: q.lk, saum: 0.4 * q.k, ton: 0.12 });
}

/** Große Schollen des Rumpfs, im Brustkreuz, von hinten nach vorn. */
const RUECKEN: P2[][] = [
  [[-430, 60], [-476, -90], [-410, -210], [-300, -190], [-276, 0], [-330, 120]], [[-400, 90], [-300, 130], [-250, 250], [-300, 330], [-380, 250]], [[-392, -180], [-330, -290], [-214, -300], [-180, -200], [-280, -140]],
];
const BRUST: P2[][] = [
  [[-190, -150], [-70, -190], [44, -176], [70, -60], [30, 40], [-90, 66], [-196, 10]], [[96, -186], [230, -170], [330, -90], [342, 16], [240, 62], [112, 40], [88, -70]],
  // Flanken und Bauch: dazwischen klafft der Riss, in dem die Glut am hellsten steht
  [[-280, 40], [-120, 84], [-56, 180], [-96, 280], [-170, 372], [-276, 250]], [[122, 66], [306, 50], [336, 160], [286, 290], [180, 340], [104, 214]], [[-50, 262], [54, 222], [112, 312], [70, 388], [-40, 392], [-92, 338]], [[-64, 74], [30, 58], [56, 132], [-16, 168], [-72, 130]],
];
/** Vergrößert eine Scholle um ihre Mitte: So bleiben zwischen ihnen Fugen statt Flächen. */
const weite = (p: P2[], k: number): P2[] => {
  const x = p.reduce((s, q) => s + q[0], 0) / p.length, y = p.reduce((s, q) => s + q[1], 0) / p.length;
  return p.map((q) => [x + (q[0] - x) * k, y + (q[1] - y) * k]);
};
/** Kraterrand auf dem Buckel. */
const KRATER: P2[][] = [
  [[-330, -240], [-372, -330], [-318, -420], [-268, -390], [-262, -280]], [[-60, -300], [-84, -384], [-40, -450], [30, -400], [50, -290], [-10, -240]], [[-276, -262], [-260, -350], [-190, -372], [-110, -356], [-70, -290], [-120, -220], [-220, -210]],
];
/** Mitte der Krateröffnung im Brustkreuz. */
export const SCHLOT: P2 = [-168, -372];

function rumpf(b: Glutblatt, g: Golem): void {
  const q = lage(g, 1), B = teil(g.brust(0, 0), g.h.bw), P = teil(g.becken(0, 0), g.h.pw);
  const leib: Gl[] = [[-150, -210, 200], [-60, -40, 330], [-30, 160, 290], [-10, 330, 230]];
  glutkern(b, P, [[-110, 0, 128], [110, 0, 128]], { ...q, k: q.k * 0.8 }, 41);
  // Kraterwand hinten, davor der glühende Schlund
  scholle(b, B, KRATER[0], { seed: 301, lk: 0.7, saum: 0.6 * q.k });
  scholle(b, B, [[-300, -330], [-250, -440], [-160, -470], [-90, -430], [-70, -330]], { seed: 304, lk: 0.6, saum: 0.8 * q.k });
  glutkern(b, B, [[-250, -330, 46], [-168, -340, 62], [-90, -330, 46]], { ...q, k: klemme(q.k * 1.7) }, 44);
  glutkern(b, B, leib, { ...q, k: q.k * 1.12 }, 42);
  for (const [i, p] of RUECKEN.entries()) scholle(b, B, p, { seed: 310 + i, lk: 0.84, saum: 0.45 * q.k });
  for (const [i, p] of BRUST.entries()) scholle(b, B, weite(p, 1.06), { seed: 320 + i, lk: 1, saum: 0.6 * q.k, ton: i < 2 ? 0.12 : 0, rund: i < 2 ? 30 : 22 });
  for (const [i, p] of [KRATER[2], KRATER[1]].entries()) scholle(b, B, p, { seed: 330 + i, lk: 1, saum: 0.75 * q.k, ton: 0.1 });
  // Lendenplatten hängen vor der Hüfte
  for (const [i, x] of [-210, 170, -40].entries()) scholle(b, P, [[x - 104, -70], [x + 92, -76], [x + 108, 50], [x + 20, 142 + 24 * (i % 2)], [x - 96, 76]], { seed: 340 + i, lk: 0.95, saum: 0.6 * q.k });
}

export function male(b: Glutblatt, g: Golem, wach: number): void {
  const w: Golem = { ...g, h: { ...g.h, glut: g.h.glut * wach } }, fern = lage(w, 0.45, 0.5), nah = lage(w, 1);
  arm(b, w.armF, fern, 61, w.h.offen);
  bein(b, w.beinF, fern, 71);
  bein(b, w.beinN, nah, 81);
  rumpf(b, w);
  golemkopf(b, w.kopf, klemme(w.h.maul), nah);
  arm(b, w.armN, nah, 91, w.h.offen);
  schulter(b, w);
}

/** Schulterbrocken über dem nahen Arm. */
function schulter(b: Glutblatt, g: Golem): void {
  const S = teil(g.armN.schulter, g.h.bw * 0.6), q = lage(g, 1);
  for (const [i, p] of ([[[-206, 70], [-226, -60], [-140, -166], [-10, -196], [10, -40], [-60, 80]], [[-14, -200], [110, -166], [190, -60], [170, 60], [40, 80], [4, -30]], [[-140, 94], [-20, 70], [110, 84], [96, 150], [-30, 176], [-124, 160]]] as P2[][]).entries()) scholle(b, S, p, { seed: 350 + i, lk: 1, saum: 0.45 * q.k, ton: 0.14, rund: 22 });
}
