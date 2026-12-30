// Elefant: Haltung im raumgreifenden Schnellgang (beide Beine einer Seite kurz nacheinander, nie im Sprung). Der Reiter bleibt der des Standardpferds, nur höher.
import { glatt, klemme, mix } from '../../core';
import { frac, Kette, knick, um, type Abb, type P2 } from '../king/chain';
import { TAU } from '../king/measures';
import type { Gang } from '../king/body';
import { haltung, type Haltung } from '../king/pose';

/** Bildpunkte im Spiel je Umlauf; so weit läuft der Boden unter dem stehenden Fuß durch. Er springt nie, im Galopp eilt er nur. */
export const WEG: Record<Gang, number> = { stand: 0, schritt: 122, trab: 150, galopp: 150 };
/** Wie weit Kopf, Ohren und Rüssel ausschlagen. */
const WUCHT: Record<Gang, number> = { stand: 0, schritt: 0.75, trab: 1, galopp: 1.45 };
const FAKTOR_SPIEL = 0.17, AM_BODEN = 0.45;
const spanne = (gang: Gang) => (WEG[gang] / FAKTOR_SPIEL) * AM_BODEN;
/** Auffußen je Bein. */
const TAKT = { hn: 0, vn: 0.2, hf: 0.5, vf: 0.7 };

export interface Saeule { kette: Kette; fuss: P2; fw: number; heb: number }
export interface Elefant {
  gang: Gang; phase: number;
  /** Haltung des Königs, schon auf den Rücken gehoben. */
  reiter: Haltung;
  /** Rumpf, Kopf, Ohr. */
  R: Abb; K: Abb; O: Abb;
  /** Rüssel: Mittellinie t = 0..1 und Punkt quer dazu (q = -1..1). */
  ruessel: (t: number, q: number) => P2;
  schwanz: Abb;
  vn: Saeule; vf: Saeule; hn: Saeule; hf: Saeule;
}

interface Fuss { x: number; y: number; w: number }
const LUFT = 1 - AM_BODEN;
/** Fuß in der Luft: weich heben, vorschwingen, mit der Ferse zuerst setzen. */
function schwung(s: number, hub: number, SPANNE: number): Fuss {
  const m = (-SPANNE / AM_BODEN) * LUFT, s2 = s * s, s3 = s2 * s;
  const x = (2 * s3 - 3 * s2 + 1) * (-SPANNE / 2) + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) * (SPANNE / 2) + (s3 - s2) * m;
  return { x, y: hub * Math.sin(Math.PI * s ** 0.8) ** 1.3, w: 0.5 * Math.sin(Math.PI * klemme(s / 0.8)) ** 1.2 - 0.12 * glatt(0.7, 0.9, s) * (1 - glatt(0.93, 1, s)) };
}
function bahn(q: number, hub: number, SPANNE: number): Fuss {
  const t = frac(q) / AM_BODEN;
  return t >= 1 ? schwung((frac(q) - AM_BODEN) / LUFT, hub, SPANNE) : { x: SPANNE / 2 - SPANNE * t, y: 0, w: 0 };
}

export const VORN: P2[] = [[800, 440], [800, 790], [800, 930], [802, 985]];
export const HINTEN: P2[] = [[290, 430], [330, 660], [284, 900], [286, 985]];
/** Standort: x der Sohle, Boden, Versatz des oberen Gelenks. */
interface Ort { x: number; boden: number; dx: number }

function vorderbein(R: Abb, f: Fuss, o: Ort): Saeule {
  const fuss: P2 = [o.x + f.x, o.boden - f.y], heb = klemme(f.y / 80), e = R(800, 440), S: P2 = [e[0] + o.dx + f.x * 0.34, e[1] - 16 * heb], F = um(0, -62, [0, 0], fuss, f.w);
  const W = knick(S, F, 352, 146, -1);
  return { kette: new Kette(VORN, [S, W, F, um(0, -14, [0, 0], fuss, f.w)]), fuss, fw: f.w, heb };
}
function hinterbein(R: Abb, f: Fuss, o: Ort): Saeule {
  const fuss: P2 = [o.x + f.x, o.boden - f.y], heb = klemme(f.y / 60), e = R(290, 430), H: P2 = [e[0] + o.dx + f.x * 0.15, e[1] - 6 * heb], F = um(0, -92, [0, 0], fuss, f.w * 0.8);
  return { kette: new Kette(HINTEN, [H, knick(H, F, 236, 252, -1), F, um(0, -14, [0, 0], fuss, f.w * 0.8)]), fuss, fw: f.w * 0.8, heb };
}
const RUHIG: Fuss = { x: 0, y: 0, w: 0 };

/** Ruhelage des Rüssels: Mitte und halbe Breite. */
const RUESSEL: [number, number, number][] = [[1080, 318, 66], [1124, 420, 56], [1148, 530, 45], [1154, 640, 36], [1144, 744, 28], [1144, 834, 22], [1172, 896, 17], [1216, 902, 12]];
export const ruesselbreite = (t: number): number => {
  const g = klemme(t) * (RUESSEL.length - 1), i = Math.min(RUESSEL.length - 2, Math.floor(g));
  return mix(RUESSEL[i][2], RUESSEL[i + 1][2], g - i);
};
/** Der Rüssel pendelt: Jedes Glied dreht sich etwas weiter und etwas später als das davor. */
function ruesselbahn(K: Abb, biege: (i: number) => number): Elefant['ruessel'] {
  const z: P2[] = [K(RUESSEL[0][0], RUESSEL[0][1])];
  let w = 0;
  for (let i = 1; i < RUESSEL.length; i++) {
    w += biege(i);
    const [a, b] = [RUESSEL[i - 1], RUESSEL[i]], p = um(b[0] - a[0], b[1] - a[1], [0, 0], z[i - 1], w);
    z.push(p);
  }
  return (t, q) => {
    const g = klemme(t) * (z.length - 1), i = Math.min(z.length - 2, Math.floor(g)), f = g - i, hole = (j: number) => z[klemme(j, 0, z.length - 1)];
    // Catmull-Rom, damit die Haut nicht knickt
    const an = (c: 0 | 1) => {
      const [p0, p1, p2, p3] = [hole(i - 1)[c], hole(i)[c], hole(i + 1)[c], hole(i + 2)[c]];
      return [0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3), 0.5 * (p2 - p0 + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * f + 3 * (3 * p1 - p0 - 3 * p2 + p3) * f * f)];
    };
    const [x, dx] = an(0), [y, dy] = an(1), l = Math.hypot(dx, dy) || 1, r = ruesselbreite(t) * q;
    return [x + (dy / l) * r, y - (dx / l) * r];
  };
}

/** Sitzfläche des Pferds und die des Tragsitzes. */
const SITZ: P2 = [600, 430];
export const HOCH: P2 = [590, 84];
/** Hebt den Reiter samt Umhang und Arm auf den Tragsitz. */
function gehoben(h: Haltung, R: Abb, gebiss: P2): Haltung {
  const a = h.R(...SITZ), b = R(...HOCH), d: P2 = [b[0] - a[0], b[1] - a[1]], auf = (m: Abb): Abb => (x, y) => {
    const [X, Y] = m(x, y);
    return [X + d[0], Y + d[1]];
  }, ab = (m: Abb): Abb => (X, Y) => m(X - d[0], Y - d[1]);
  const hoch = (p: P2): P2 => [p[0] + d[0], p[1] + d[1]], arm = new Kette(h.arm.r, h.arm.z.map(hoch)), T = auf(h.T);
  // Loser Zügel hängt über dem Sitzrand; das Gebissende liegt am Ring des Kopfputzes
  return { ...h, T, TK: auf(h.TK), Q: auf(h.Q), U: auf(h.U), arm, hand: hoch(h.hand), rU: ab(h.rU), rT: ab(h.rT), rTK: ab(h.rTK), N: T, K: (x, y) => [gebiss[0] + x - 1006, gebiss[1] + y - 408] };
}

const GENICK: P2 = [930, 260];
/** Ring am Kopfputz, an dem der Zügel endet. */
export const RING: P2 = [968, 104];
/** Elefant unter der Haltung `h` des Reiters; im Gang wiegt er sich immer im Takt des Schritts. */
export function elefant(gang: Gang, phase: number, h = haltung(gang === 'stand' ? gang : 'schritt', phase)): Elefant {
  const p = frac(phase), geht = gang !== 'stand', wucht = WUCHT[gang], tief = h.tief, w1 = (lage: number, n = 1) => Math.sin(TAU * (n * p - lage));
  const R: Abb = (x, y) => {
    const [X, Y] = h.R(x, y);
    return [X, Y + (geht ? 14 + 5 * wucht * w1(0.3, 2) : 0)];
  };
  const nick = geht ? 0.035 + 0.045 * wucht * w1(0.35, 2) : 0.012 * w1(0.3) + 0.1 * tief, g0 = R(...GENICK), K: Abb = (x, y) => um(x, y, GENICK, g0, nick);
  // Ohr klappt um seinen Ansatz und schlägt am Rand nach
  const klapp = geht ? 0.32 + 0.3 * Math.min(1.2, wucht) * w1(0.1) : 0.16 + 0.26 * Math.max(0, w1(0.15, 2)) ** 2, O: Abb = (x, y) => {
    const t = klemme((950 - x) / 210), v = klapp + 0.12 * Math.sin(TAU * ((geht ? 1 : 2) * p - 0.35) + y / 90) * t;
    return K(950 + (x - 950) * Math.cos(v * 1.5 * mix(0.6, 1, t)), y + 34 * t * Math.sin(v) * (y > 300 ? -1 : 0.6));
  };
  const biege = (i: number) => (geht ? 0.012 * wucht * i * w1(0.2 + i * 0.05) + 0.012 : 0.006 * i * w1(0.1 + i * 0.06) + (i > 4 ? 0.05 * w1(0.4 + i * 0.05, 2) : 0) + tief * (i > 4 ? 0.34 + 0.2 * w1(0.1, 2) : 0.05 * w1(0.3)));
  const schwanz: Abb = (x, y) => {
    const a = R(182, 262), t = klemme((y - 262) / 330);
    return [a[0] + x - 182 + (geht ? 46 : 20) * t * t * w1(0.1 + 0.25 * t) - (geht ? 26 * t : 0), a[1] + y - 262];
  };
  const f = (n: keyof typeof TAKT) => (geht ? bahn(p - TAKT[n], n[0] === 'v' ? 104 : 62, spanne(gang)) : RUHIG);
  return {
    gang, phase: p, R, K, O, schwanz, ruessel: ruesselbahn(K, biege), reiter: gehoben(h, R, K(...RING)),
    vn: vorderbein(R, f('vn'), { x: 802, boden: 1000, dx: 0 }), hn: hinterbein(R, f('hn'), { x: 286, boden: 1000, dx: 0 }),
    vf: vorderbein(R, f('vf'), { x: geht ? 822 : 866, boden: 990, dx: geht ? 22 : 40 }), hf: hinterbein(R, f('hf'), { x: geht ? 330 : 392, boden: 990, dx: geht ? 40 : 66 }),
  };
}
