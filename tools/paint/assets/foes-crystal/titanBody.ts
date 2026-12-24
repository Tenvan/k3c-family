// Splitter-Titan: Schliff und Farben seiner Steine und die Reihenfolge, in der sie gemalt werden.
import { hex, klemme, type RGB } from '../../core';
import type { P2 } from '../foes/rig';
import type { Kristallblatt, Steinart } from './bossSheet';
import { bodenglut, bodenkristalle, bodenrisse, spurkristalle, type Wuchs } from './bossGrowth';
import { wurfsplitter, type Teil, type Titan } from './titanPose';
import { KLAUE, SPLITTERSTEIN, STEINE, WURF } from './titanStones';

/** Höhe im Stand in Einheiten. */
export const HOCH = 1485;
/** Nachtblauer Kristall mit violetter Tiefe; die Lichtkanten sind kühl. */
export const NACHT: RGB[] = ['#0b0b22', '#1b1c4c', '#34388a', '#5f78c4', '#a2d0ee', '#f2fdff'].map(hex);

const FERN = new Set<Teil>(['oberarmF', 'unterarmF', 'handF', 'schulterF']);
/** Das Gesicht steht eine Stufe heller als die Platten, die Halsfuge dunkler: So löst es sich vom Leib. */
const KOPFTON: Partial<Record<Teil, [number, number]>> = { schaedel: [0.56, 1.1], braue: [0.62, 1.1], kiefer: [0.52, 1.05], nacken: [0.2, 0.6] };
const art = (t: Teil): Steinart => (KOPFTON[t] ? { reihe: NACHT, ton: KOPFTON[t][0], lk: KOPFTON[t][1], durch: t === 'nacken' ? 0.4 : 0.8, kante: t === 'nacken' ? 0.4 : 1.15 } : FERN.has(t) ? { reihe: NACHT, ton: 0.27, lk: 0.7, durch: 0.7, kante: 0.75 } : { reihe: NACHT, ton: 0.42, lk: 1, durch: 1, gipfel: t.startsWith('dorn') || t.startsWith('horn') ? 0.4 : 0 });
/** Von hinten nach vorn. */
const FOLGE: Teil[] = [
  'oberarmF', 'unterarmF', 'handF', 'schulterF', 'dorn1', 'dorn3', 'dorn2', 'zapfen3', 'zapfen2', 'zapfen1', 'ruecken', 'nacken', 'kern', 'brustF', 'brustN', 'horn3', 'horn2', 'kiefer', 'schaedel', 'horn1', 'braue', 'oberarmN', 'schulterN', 'unterarmN', 'handN',
];
/** Kristalle, die beim Ruf aus dem Boden schießen: Ort, Höhe, Neigung, vor (1) oder hinter (0) dem Titan. */
const WUCHS: [number, number, number, number][] = [[-430, 330, -20, 0], [-330, 210, -9, 1], [-520, 190, -32, 1], [330, 300, 12, 0], [450, 390, 21, 0], [560, 220, 34, 1], [390, 170, 15, 1], [-240, 150, -14, 0]];
/** Mitte und Weite der Bodenrisse, aus denen sie kommen. */
const RISSE: P2[] = [[-400, 190], [440, 210]];
/** Glühender Schlitz im Schädel, Mitte im Kopfkreuz. */
export const AUGE: P2 = [98, 4];

function hand(b: Kristallblatt, g: Titan, t: 'handN' | 'handF', offen: number): void {
  const l = g.lagen[t], a = art(t), m = g.an(t), k = FERN.has(t) ? 0.86 : 1;
  for (const [i, x] of [-62, -22, 22, 62].entries()) {
    const w = l.w + (-(i - 1.5) * (8 + 13 * offen)) - 10 * (1 - offen);
    b.stein(KLAUE, { ort: m(x * k * (1 + 0.25 * offen), (58 + 26 * offen + 8 * g.h.weit + (i % 3 ? 10 : 0)) * k), w, gier: 30 * i, nick: 10 - 30 * (1 - offen), s: k * 1.1 }, { ...a, ton: a.ton + 0.05, ao: 0.5, aoR: 14 });
  }
  b.stein(STEINE[t], l, a);
  b.stein(KLAUE, { ort: m(86 * k, 14 * k), w: l.w - 52 - 26 * offen, gier: 60, s: k }, { ...a, ton: a.ton + 0.05, ao: 0.5, aoR: 14 });
}

/** Glutfäden in den Lücken: Sie halten die Platten zusammen. */
function band(b: Kristallblatt, von: P2, bis: P2, w: number, k: number): void {
  const m: P2 = [(von[0] + bis[0]) / 2 + (bis[1] - von[1]) * 0.12, (von[1] + bis[1]) / 2 - (bis[0] - von[0]) * 0.12];
  b.riss([[von[0], von[1], w * 0.5], [m[0], m[1], w], [bis[0], bis[1], w * 0.45]], k);
}

/** Lichtbänder, die die schwebenden Teile hinter dem Leib verbinden. */
const BAENDER: [Teil, Teil, number][] = [['schulterF', 'oberarmF', 9], ['oberarmF', 'unterarmF', 8], ['unterarmF', 'handF', 9], ['zapfen1', 'zapfen2', 15], ['zapfen2', 'zapfen3', 12], ['kern', 'zapfen1', 20], ['nacken', 'schaedel', 12]];
const ARMBAENDER: [Teil, Teil, number][] = [['schulterN', 'oberarmN', 10], ['oberarmN', 'unterarmN', 10], ['unterarmN', 'handN', 10]];
/** Im Zusammenbruch reißen die Bänder. */
function baender(b: Kristallblatt, g: Titan, liste: [Teil, Teil, number][], k: number): void {
  if (g.h.los <= 0) for (const [p, q, w] of liste) band(b, g.lagen[p].ort, g.lagen[q].ort, w, k);
}

/** Der kreisende Splitterring, hinter oder vor der Figur. */
function ringsplitter(b: Kristallblatt, g: Titan, vorn: boolean): void {
  for (const s of g.splitter) if ((s.z >= 0) === vorn && (s.s ?? 1) > 0.42) b.stein(SPLITTERSTEIN, s, { reihe: NACHT, ton: vorn ? 0.52 : 0.34, lk: vorn ? 1 : 0.75, durch: 0.6, ao: vorn ? 0.45 : 0 });
}

/** Weg eines Umlaufs beim Gleiten in Einheiten. */
export const WEG = 640;

export function male(b: Kristallblatt, g: Titan, wach: number): void {
  const k = klemme(g.h.glut, 0, 1.6) * wach, kern = g.lagen.kern.ort, o = (t: Teil) => g.lagen[t].ort;
  b.kerne = [{ ort: kern, r: 420, k: 0.85 * k }, { ort: g.kopf(...AUGE), r: 150, k: 0.4 * k }, { ort: o('zapfen2'), r: 200, k: 0.4 * k }];
  // Der gesammelte Splitter scheint durch die Finger
  if (g.h.wurf > 0) b.kerne.push({ ort: wurfsplitter(g).ort, r: 300, k: 0.8 * g.h.wurf * wach });
  const boden = { reihe: NACHT, ton: 0.4, lk: 1, durch: 1 };
  const w: Wuchs = { seit: g.h.seit, bruch: g.h.bruch };
  if (w.seit > 0) {
    const glut = bodenglut(w, k);
    for (const [x, weite] of RISSE) {
      b.kerne.push({ ort: [x, -30], r: 400, k: 0.62 * glut });
      bodenrisse(b, x, weite * klemme(w.seit * 1.6), glut * 0.9, x + 900);
    }
    bodenkristalle(b, boden, w, WUCHS, false);
  }
  ringsplitter(b, g, false);
  baender(b, g, BAENDER, 0.8 * k);
  for (const t of FOLGE) {
    if (t === 'kern') b.glutstein(STEINE.kern, g.lagen.kern, klemme(k));
    else if (t === 'handN' || t === 'handF') hand(b, g, t, t === 'handN' ? g.h.krn : g.h.krv);
    else {
      if (t === 'oberarmN') baender(b, g, ARMBAENDER, 0.85 * k);
      b.stein(STEINE[t], g.lagen[t], art(t));
      if (t === 'schaedel') auge(b, g, k);
    }
  }
  ringsplitter(b, g, true);
  if (g.h.wurf > 0.05) b.glutsplitter(WURF, wurfsplitter(g), klemme(0.4 + 0.5 * g.h.wurf) * wach);
  if (w.seit > 0) bodenkristalle(b, boden, w, WUCHS, true);
  if (g.h.spur > 0) spurkristalle(b, boden, g.h.phase, WEG);
}

function auge(b: Kristallblatt, g: Titan, k: number): void {
  const p = (x: number, y: number, w: number): [number, number, number] => [...g.kopf(x, y), w];
  b.riss([p(20, 18, 3), p(70, 6, 13), p(126, -3, 15), p(178, 2, 4)], klemme(k * 1.3));
}
