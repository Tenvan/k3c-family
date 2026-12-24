// Kristallherz-Wächter: Schliff und Farben seiner Prismen und die Reihenfolge, in der sie gemalt werden.
import { hex, klemme, type RGB } from '../../core';
import { kreuz, type P2 } from '../foes/rig';
import { bodenglut, bodenkristalle, bodenrisse, type Sprosse, type Wuchs } from './bossGrowth';
import type { Kristallblatt, Steinart } from './bossSheet';
import type { Teil, Waechter } from './wardenPose';
import { FINGER, KRALLE, STEINE } from './wardenStones';

/** Höhe im Stand in Einheiten. */
export const HOCH = 1830;
/** Blaugrüner Höhlenkristall wie die Prismen der Halle, nur dunkler und schwerer. */
export const TIEFSEE: RGB[] = ['#071421', '#113049', '#235878', '#4c9cb8', '#a8e6ee', '#f6ffff'].map(hex);

const FERN: Partial<Record<Teil, [number, number]>> = { oberarmF: [0.3, 0.74], unterarmF: [0.36, 0.84], faustF: [0.46, 1], schulterF: [0.32, 0.76], schenkelF: [0.27, 0.68], wadeF: [0.31, 0.72], fussF: [0.31, 0.74], turm2: [0.36, 0.86], becken: [0.36, 0.86], rumpf: [0.37, 0.92], nacken: [0.34, 0.85], kiefer: [0.38, 0.9] };
const art = (t: Teil): Steinart => {
  const [ton, lk] = FERN[t] ?? [0.44, 1];
  // Die Türme werden zur Spitze hin dunkler und haben hinten eine dunkle Kante, sonst verlieren sie sich vor hellem Himmel
  const turm = t.startsWith('turm');
  return { reihe: TIEFSEE, ton, lk, durch: 1, gipfel: turm ? -0.2 : t.startsWith('kamm') ? 0.12 : 0, streu: turm ? 0.62 : 0.5, saum: turm ? 0.85 : 0, kante: 0.4 + 0.6 * lk, ao: 0.65, aoR: 30 };
};
/** Von hinten nach vorn. */
const FOLGE: Teil[] = [
  'schenkelF', 'wadeF', 'fussF', 'turm2', 'turm3', 'oberarmF', 'unterarmF', 'faustF', 'schulterF', 'nacken', 'becken', 'turm1', 'rumpf', 'schenkelN', 'wadeN', 'fussN', 'plU', 'plV', 'plO', 'plH', 'herz', 'kiefer', 'kamm3', 'kamm2', 'schaedel', 'kamm1', 'braue', 'oberarmN', 'unterarmN', 'faustN', 'schulterN',
];
/** In diesen Steinen schimmert kaltes Licht aus der Tiefe. */
const KALT: [Teil, number][] = [['schulterN', 330], ['turm1', 420], ['turm2', 330], ['unterarmF', 330], ['unterarmN', 260], ['wadeN', 230], ['kamm2', 260]];
const EISLICHT = hex('#3fc4e6');
/** Glühender Schlitz unter der Braue, Mitte im Kopfkreuz. */
export const AUGE: P2 = [136, 24];

/** Kristalle des Rufs rings um den Wächter und des Schlags unter der Stützfaust. */
/** Mitte und Weite der Bodenrisse. */
const RISSBODEN: P2[] = [[-660, 230], [740, 230]];
const RUFWUCHS: Sprosse[] = [[-700, 420, -22, 0], [-560, 260, -10, 1], [-770, 230, -28, 1], [600, 330, 8, 0], [760, 470, 20, 0], [850, 270, 27, 1], [-420, 200, -6, 0], [690, 200, 14, 1]];
const STOSSWUCHS: Sprosse[] = [[1010, 240, -18, 0], [1150, 420, 4, 0], [1240, 540, 12, 0], [1310, 330, 20, 0], [1210, 220, 8, 1], [1290, 250, 18, 1], [930, 170, -32, 1]];

/** Hand aus Handrücken, vier Fingern mit Krallen und Daumen. Geschlossen (offen = 0) liegen die Krallen eingerollt dahinter, offen spreizen sie sich. */
function hand(b: Kristallblatt, g: Waechter, t: 'faustN' | 'faustF', offen: number): void {
  const l = g.lagen[t], a = art(t), m = g.an(t), k = t === 'faustN' ? 1 : 1.08;
  for (const [i, x] of [-114, -39, 37, 112].entries()) {
    const fach = -(i - 1.5) * (4 + 15 * offen), f = kreuz(m(x * k, 34 * k), l.w + fach), ton = a.ton + (i % 2 ? 0.24 : 0.13);
    b.stein(KRALLE, { ort: f(0, (52 + 62 * offen) * k), w: l.w + fach, gier: 35 * i, nick: 62 * (1 - offen), s: k }, { ...a, ton: ton + 0.03, ao: 0.6, aoR: 14 });
    b.stein(FINGER, { ort: f(0, (30 + 10 * offen) * k), w: l.w + fach, gier: 25 * i, nick: 24 * (1 - offen), s: k }, { ...a, ton, ao: 0.75, aoR: 16 });
  }
  b.stein(STEINE[t], { ...l, ort: m(0, -42 * k) }, { ...a, ao: 0.8, aoR: 22 });
  b.stein(FINGER, { ort: m((128 + 34 * offen) * k, (14 + 8 * offen) * k), w: l.w - 14 - 38 * offen, gier: 60, nick: 20, s: 0.9 * k }, { ...a, ton: a.ton + 0.06, ao: 0.8, aoR: 18 });
}

/** Bodenkristalle samt Rissen: beim Schlag unter der Faust, beim Ruf ringsum. Glut leuchtet von unten hinein. */
function boden(b: Kristallblatt, g: Waechter, k: number, vorn: boolean): void {
  const w: Wuchs = { seit: g.h.seit, bruch: g.h.bruch }, schlag = g.h.stoss > 0, art0: Steinart = { reihe: TIEFSEE, ton: 0.46, lk: 1, durch: 1 };
  if (w.seit <= 0) return;
  if (!vorn) {
    const glut = bodenglut(w, k);
    for (const [x, weite] of schlag ? [[1220, 0] as P2] : RISSBODEN) {
      b.kerne.push({ ort: [x, -30], r: schlag ? 460 : 420, k: 0.62 * glut });
      if (weite > 0) bodenrisse(b, x, weite * klemme(w.seit * 1.6), glut * 0.9, Math.abs(x));
    }
  }
  bodenkristalle(b, art0, w, schlag ? STOSSWUCHS : RUFWUCHS, vorn);
}

/** Risse laufen vom Herzen über die Platten; sie wandern mit ihrer Platte. */
const RISSE: [Teil, [number, number, number][]][] = [
  ['plO', [[14, 96, 5], [-22, 40, 11], [4, -4, 8], [-30, -66, 2]]], ['plU', [[20, -88, 5], [44, -30, 12], [14, 24, 8], [36, 96, 2]]],
];

export function male(b: Kristallblatt, g: Waechter, wach: number): void {
  const k = klemme(g.h.glut, 0, 1.7) * wach;
  b.kerne = [{ ort: g.lagen.herz.ort, r: 520, k: 0.72 * k }, { ort: g.kopf(...AUGE), r: 200, k: 0.35 * k }, ...KALT.map(([t, r]) => ({ ort: g.lagen[t].ort, r, k: 0.2 * wach * (0.7 + 0.4 * g.h.glut), f: EISLICHT }))];
  boden(b, g, k, false);
  const vorn = g.vorn ?? [];
  for (const t of [...FOLGE.filter((q) => !vorn.includes(q)), ...vorn]) {
    if (t === 'faustN' || t === 'faustF') hand(b, g, t, t === 'faustN' ? g.h.krn : g.h.krv);
    else if (t === 'herz') b.glutstein(STEINE.herz, { ...g.lagen.herz, s: 1 + 0.14 * g.h.offen }, klemme(k));
    else {
      b.stein(STEINE[t], g.lagen[t], art(t));
      for (const [p, zug] of RISSE) if (p === t) b.riss(zug.map(([x, y, w]) => [...g.an(t)(x, y), w] as [number, number, number]), klemme(k));
      if (t === 'schaedel') b.riss(([[66, 40, 4], [112, 26, 17], [158, 22, 19], [212, 32, 5]] as [number, number, number][]).map(([x, y, w]) => [...g.kopf(x, y), w] as [number, number, number]), klemme(k * 1.3));
    }
  }
  boden(b, g, k, true);
}
