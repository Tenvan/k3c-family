// Schild heben: Der Schild kommt aus der Kante hoch und steht vor dem König, das Pferd stemmt sich ein.
import { fbm, hex, klemme, mix, mix3, type Pt } from '../../core';
import type { Zusatz } from './body';
import { frac, type Abb, type P2 } from './chain';
import { handbahn, zuegelLos, type Geste } from './gesture';
import { spur, type Bahn, type Spur } from './keys';
import { GOLD, GOLD_HELL, STOFFE } from './measures';
import { handort, haltung } from './pose';
import type { Figurenblatt } from './sheet';

const HAND: Bahn = [[0, 726, 334], [0.12, 694, 418], [0.16, 700, 410], [0.35, 800, 246], [0.4, 814, 262], [0.47, 802, 268], [0.66, 802, 268], [0.84, 700, 408], [0.9, 696, 412], [1, 726, 334]];
const HUB: Spur = [[0, 0], [0.15, 0], [0.4, 1.06], [0.48, 1], [0.66, 1], [0.88, 0], [1, 0]];
const ANLAUF: Spur = [[0, 0], [0.13, 1], [0.28, 0], [1, 0]];
const STAUCHEN: Spur = [[0, 0], [0.38, 0], [0.43, 1], [0.52, 0], [1, 0]];
const WIND: Spur = [[0, 0], [0.2, 0.1], [0.44, 0.65], [0.6, 0.35], [0.95, 0], [1, 0]];
const VOR: Spur = [[0, 0], [0.14, 0], [0.36, 1], [0.7, 1], [0.9, 0], [1, 0]];
const ZURUECK: Spur = [[0, 0], [0.2, 0], [0.38, 1], [0.74, 1], [0.92, 0], [1, 0]];
/** 0 = Kante, 1 = ganz von vorn. */
const DREHUNG: Spur = [[0, 0], [0.11, 0], [0.3, 0.72], [0.42, 0.92], [0.66, 0.92], [0.8, 0.5], [0.91, 0], [1, 0]];

/** Bogen eines Hufs zwischen den Phasen a und a + l. */
const bogen = (p: number, a: number, l: number) => Math.sin(Math.PI * klemme((p - a) / l));
function koerper(phase: number): ReturnType<Zusatz['koerper']> {
  const q = frac(phase), e = spur(HUB, q), a = spur(ANLAUF, q), s = spur(STAUCHEN, q);
  return { lehn: 0.07 * a + 0.09 * e - 0.03 * s, sy: 5 * a + 11 * e, nick: 0.05 * a + 0.13 * e, dx: -26 * e - 9 * s, dy: 18 * e + 6 * s, neig: -0.02 * e, hals: 0.1 * e, kopf: 0.18 * e };
}
function zusatz(p: number): Zusatz {
  const wind = spur(WIND, p), vor = spur(VOR, p), hub = bogen(p, 0.14, 0.24) + 0.6 * bogen(p, 0.7, 0.2), hubH = bogen(p, 0.2, 0.18) + bogen(p, 0.74, 0.18);
  return {
    koerper, wind, schweif: wind * 0.35, maehne: wind * 0.5, ohr: [-0.32 * klemme(vor), -0.28 * klemme(vor)], hand: handbahn(HAND, p),
    hufV: { x: 64 * vor, y: 60 * hub, w: 0.55 * hub, s: 0.65 * klemme(hub) }, hufH: { x: -44 * spur(ZURUECK, p), y: 26 * hubH, w: 0.4 * hubH, s: 0.4 * klemme(hubH) },
  };
}

const mitte = (hand: P2): P2 => [hand[0] + 6, hand[1] + 6];
/** Maße auf dem Schild (Mitte 0, 0) in die Haltung; `versatz` schiebt den Rücken hinter die Vorderseite. */
function schildAbb(hand: P2, p: number, versatz = 0): Abb {
  const e = klemme(spur(HUB, p)), [cx, cy] = mitte(hand), kipp = mix(0.5, 0.06, e), c = Math.cos(kipp), s = Math.sin(kipp), gr = mix(0.9, 1.08, e), dreh = spur(DREHUNG, p);
  return (u, v) => {
    const x = (u * dreh + versatz) * gr, y = v * gr;
    return [cx + x * c - y * s, cy + x * s + y * c];
  };
}
const umrissmal = (k: number): Pt[] => [
  [-92 * k, -116 * k, 1], [-46 * k, -124 * k], [0, -132 * k], [46 * k, -124 * k], [92 * k, -116 * k, 1], [94 * k, -20 * k], [74 * k, 66 * k], [36 * k, 122 * k], [0, 152 * k, 1], [-36 * k, 122 * k],
  [-74 * k, 66 * k], [-94 * k, -20 * k],
];
const KRONE: Pt[] = [[-50, 34, 1], [-58, -34, 1], [-30, -8, 1], [-17, -54, 1], [0, -12, 1], [17, -62, 1], [30, -8, 1], [58, -34, 1], [50, 34, 1], [0, 44]];
const NAEGEL: [number, number][] = [[-80, -104], [80, -104], [-86, -10], [86, -10], [-54, 84], [54, 84]];

function schild(b: Figurenblatt, hand: P2, p: number): void {
  const dreh = spur(DREHUNG, p), V = schildAbb(hand, p), cy = mitte(hand)[1], [hell, dunkel] = STOFFE.schild;
  if (dreh < 0.03) return;
  b.teil('geraet').flaeche(umrissmal(1), schildAbb(hand, p, -11 * (1 - dreh * 0.6)), { f: hex('#4a3320'), rund: 14, ao: 0.55, aoR: 22 });
  b.flaeche(umrissmal(1), V, { f: (x, y) => mix3(GOLD, hex('#a8712a'), fbm(x / 22, y / 22, 2, 6) * 0.7), rund: 15, ao: 0.2, aoR: 6, glanz: 0.9, win: 1.5 });
  b.flaeche(umrissmal(0.87), V, { stoff: 'schild', f: (x, y) => mix3(hell, dunkel, klemme(fbm(x / 46, y / 60, 3, 12) * 1.1 - 0.15)), rund: 52, ao: 0.4, aoR: 5, win: 1.45, glanz: 0.35 });
  b.falte([[0, -104, 10], [0, 20, 12], [0, 120, 4]], V, 0.55, 24, 0.1);
  if (dreh <= 0.15) return;
  if (b.tracht.wappen) {
    b.tracht.wappen(b, V);
    for (const [u, v] of NAEGEL) b.knopf(u, v, 5, V, GOLD_HELL);
    return;
  }
  // Krone als Wappen
  b.flaeche(KRONE, V, { f: (_x, y) => mix3(GOLD_HELL, hex('#c98a30'), klemme((y - cy + 50) / 110)), rund: 10, ao: 0.45, aoR: 7, glanz: 1, win: 1.4 }, 5);
  b.zug([[-46, 22, 5], [0, 31, 5], [46, 22, 5]], V, hex('#ffe6a0'), { glanz: 1 });
  for (const [u, v] of [[-58, -36], [-17, -58], [17, -66], [58, -36]]) b.knopf(u, v, 6, V, hex('#ffe6a0'));
  b.zug([[-2, 6, 7], [2, 7, 7]], V, hex('#b0202c'), { glanz: 1 });
  for (const [u, v] of NAEGEL) b.knopf(u, v, 5, V, GOLD_HELL);
}

export const schildheben: Geste = {
  frames: 30, sekunden: 1.8,
  szene: (p) => {
    const z = zusatz(p), h = haltung('stand', p, z);
    return { h, bei: { los: zuegelLos(p), flug: klemme(z.maehne) * 0.7, wellen: 3, geraet: schildAbb(h.hand, p), vorn: (b) => schild(b, h.hand, p) } };
  },
  punkte: (p) => {
    const { hand } = handort(p, zusatz(p));
    return { hand, spitze: mitte(hand) };
  },
};
