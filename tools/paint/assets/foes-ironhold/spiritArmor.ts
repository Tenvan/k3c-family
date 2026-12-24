// Rumpf des Feuergeists: verkohlter schwarzer Stahl in wenigen großen Schalen. Zwischen ihnen klafft ein gezackter Spalt, darin brennt er.
import { klemme, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { kreuz, type Abb, type P2 } from '../foes/rig';
import { dorn, eisen, kante, platte, riss, SCHWARZ } from './iron';
import { arm } from './spiritArms';
import type { Arm, Gerippe } from './spiritPose';
import { helm } from './spiritHead';

/** Wohin ein Teil fällt, wenn die Rüstung birst: Schwung zur Seite, nach oben, Drehung in Grad je Sekunde, Verzögerung. */
export interface Sturz { vx: number; vy: number; dreh: number; wart: number }
/** Führt die Punkte eines Teils mit Schwerpunkt `m` auf seiner Fallbahn mit; vor dem Bersten bleibt alles, wo es ist. */
export function stuerzt(g: Gerippe, K: Abb, m: P2, s: Sturz): Abb {
  const t = Math.max(0, g.o.bersten - s.wart);
  if (t <= 0) return K;
  const [mx, my] = K(...m), fall = my + s.vy * t + 3800 * t * t, unten = Math.min(-60, fall), liegt = klemme((fall + 60) / 400), D = kreuz([mx + s.vx * Math.min(t, 0.42), unten], s.dreh * Math.min(t, 0.42) * (1 - 0.3 * liegt));
  return (x, y) => {
    const [a, b] = K(x, y);
    return D(a - mx, b - my);
  };
}

/** Eine Schale der Rüstung: Umriss, Schwerpunkt und Sturz, eine helle Kante, dazu höchstens ein Riss. `h` = am Hüftkreuz. */
interface Schale { p: Pt[]; m: P2; s: Sturz; hell: number; rund: number; kante: Gl[]; riss?: Gl[]; h?: boolean }
const SCHALEN: Schale[] = [
  // Hüftplatten, unten spitz: fern, nah
  { h: true, p: [[92, 168, 1], [178, 158, 1], [206, 262], [150, 404, 1], [96, 300]], m: [150, 260], s: { vx: 380, vy: 0, dreh: 170, wart: 0 }, hell: 0.72, rund: 30, kante: [[178, 170, 4], [192, 262, 8], [152, 390, 3]] },
  { h: true, p: [[-190, 150, 1], [22, 172, 1], [10, 286], [-78, 432, 1], [-196, 300]], m: [-90, 270], s: { vx: -380, vy: 0, dreh: -170, wart: 0 }, hell: 1, rund: 40, kante: [[-178, 170, 4], [-182, 298, 9], [-82, 416, 4]], riss: [[4, 214, 11], [-46, 236, 7], [-60, 286, 5], [-104, 306, 2]] },
  // Rippen: Die mittlere schließt den Spalt ganz, die beiden anderen klaffen versetzt
  { h: true, p: [[70, 92, 1], [176, 76, 1], [180, 142, 1], [58, 158, 1]], m: [130, 120], s: { vx: 240, vy: -160, dreh: 300, wart: 0.02 }, hell: 0.75, rund: 18, kante: [[74, 100, 4], [170, 84, 7]] },
  { h: true, p: [[-186, 70, 1], [22, 96, 1], [34, 162, 1], [-180, 138, 1]], m: [-90, 110], s: { vx: -240, vy: -160, dreh: -300, wart: 0.02 }, hell: 1.05, rund: 20, kante: [[-176, 80, 6], [-70, 96, 9], [18, 106, 5]] },
  { h: true, p: [[-196, -10, 1], [40, 16], [184, -4, 1], [184, 56, 1], [40, 82], [-190, 56, 1]], m: [0, 30], s: { vx: -120, vy: -420, dreh: -240, wart: 0.03 }, hell: 1, rund: 20, kante: [[-184, 0, 6], [-60, 16, 9], [60, 24, 9], [174, 6, 5]] },
  { p: [[108, 112, 1], [196, 92, 1], [202, 160, 1], [90, 176, 1]], m: [140, 140], s: { vx: 300, vy: -300, dreh: 260, wart: 0 }, hell: 0.78, rund: 18, kante: [[110, 120, 4], [190, 100, 7]] },
  { p: [[-224, 104, 1], [-110, 158], [52, 122, 1], [36, 184, 1], [-110, 210], [-212, 164, 1]], m: [-100, 150], s: { vx: -300, vy: -300, dreh: -260, wart: 0 }, hell: 1.02, rund: 20, kante: [[-212, 114, 6], [-110, 166, 9], [44, 132, 5]] },
  // Brustschalen mit gezacktem Rand zum Spalt
  { p: [[92, -172, 1], [170, -212], [236, -160, 1], [240, -30], [196, 100, 1], [104, 92, 1], [128, 40, 1], [100, -10, 1], [124, -76, 1]], m: [170, -40], s: { vx: 520, vy: -700, dreh: 210, wart: 0.03 }, hell: 0.85, rund: 52, kante: [[106, -166, 5], [168, -198, 9], [224, -154, 6]] },
  { p: [[46, -176, 1], [-70, -218], [-220, -200], [-272, -90], [-236, 60], [-116, 148, 1], [52, 106, 1], [20, 52, 1], [54, 2, 1], [16, -62, 1], [58, -112, 1]], m: [-110, -40], s: { vx: -520, vy: -700, dreh: -210, wart: 0.03 }, hell: 1.05, rund: 74, kante: [[36, -170, 5], [-70, -204, 10], [-206, -186, 9], [-254, -92, 5]], riss: [[18, 50, 14], [-50, 30, 9], [-84, -30, 8], [-146, -48, 5], [-176, -110, 2]] },
];

function schale(b: Fellblatt, g: Gerippe, o: Schale): void {
  const K = stuerzt(g, o.h ? g.huefte : g.brust, o.m, o.s);
  platte(b, K, o.p, { f: eisen(SCHWARZ, K(...o.m), o.hell), rund: o.rund, win: 1.2, aoR: 24, glanz: 0.8 });
  kante(b, K, o.kante, SCHWARZ, 0.85, o.hell < 0.9 ? 0.7 : 1);
  if (o.riss) riss(b, K, o.riss, SCHWARZ, 0.62);
}

/** Schulterstück aus zwei Lagen mit zwei Dornen; `s` = 1 fern (schmaler, dunkler), -1 nah. */
function schulter(b: Fellblatt, g: Gerippe, a: Arm, s: number): void {
  const fern = s > 0, q = fern ? 0.74 : 1.04, hebt = klemme((a.schulter[1] - a.ellbogen[1] + 120) / 400) * -30 * s, S = kreuz(a.schulter, g.o.bw + hebt), Q: Abb = (x, y) => S(x * s * q, y * (fern ? 0.92 : 1)), K = stuerzt(g, Q, [60, -20], { vx: s * 760, vy: -900, dreh: s * 330, wart: 0.05 }), hell = fern ? 0.8 : 1.08, lk = fern ? 0.75 : 1;
  const f = eisen(SCHWARZ, K(0, 0), hell), stachel = ([x, y]: P2, [ex, ey]: P2, breit: number) => {
    const p = K(x, y), e = K(ex, ey);
    dorn(b, p, [e[0] - p[0], e[1] - p[1]], breit * q, SCHWARZ, hell * 1.15, lk);
  };
  platte(b, K, [[-60, 96], [80, 92], [180, 160, 1], [112, 244], [-30, 210, 1]], { f, rund: 30, glanz: 0.8 });
  kante(b, K, [[-26, 200, 4], [50, 222, 9], [112, 230, 4]], SCHWARZ, 0.7, lk);
  stachel([14, -84], [66, -286], 42);
  stachel([112, -50], [214, -332], 52);
  platte(b, K, [[-112, 74], [-112, -40], [-20, -126], [108, -96], [190, 20], [200, 128, 1], [60, 104], [-60, 114, 1]], { f, rund: 62, win: 0.6 });
  kante(b, K, [[-100, 88, 5], [-10, 92, 10], [70, 88, 10], [186, 112, 5]], SCHWARZ, 0.95, lk);
  if (!fern) riss(b, K, [[40, 88, 11], [18, 48, 7], [54, 18, 5], [46, -26, 2]], SCHWARZ, 0.55);
}

export function male(b: Fellblatt, g: Gerippe): void {
  const kragen = stuerzt(g, g.brust, [40, -220], { vx: -60, vy: -500, dreh: 90, wart: 0.04 }), helmkreuz = stuerzt(g, g.kopf, [0, 0], { vx: 160, vy: -900, dreh: 150, wart: 0.1 }), hinten = g.o.dreh > 0.5;
  // Holt er aus, liegt der ferne Arm hinter Kopf und Brust
  if (hinten) arm(b, g, true);
  schulter(b, g, g.armV, 1);
  for (const o of SCHALEN) schale(b, g, o);
  platte(b, kragen, [[-118, -190, 1], [-50, -262], [130, -258], [182, -186, 1], [66, -150]], { f: eisen(SCHWARZ, kragen(0, 0), 0.6), rund: 22 });
  helm(b, g, helmkreuz);
  if (!hinten) arm(b, g, true);
  arm(b, g, false);
  schulter(b, g, g.armN, -1);
}
