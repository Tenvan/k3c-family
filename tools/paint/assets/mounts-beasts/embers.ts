// Glut des Höllenhunds: Die Haut ist gesprungene Lava, in den Fugen glüht es, am hellsten über dem Herzen. Dazu Rachen, Augen, brennender Kamm und brennende Rute.
import { fbm, glatt, klemme, mix, mix3, zufall, zug, type Gl, type Pt, type RGB } from '../../core';
import { schein } from '../king/cast';
import type { Abb, P2 } from '../king/chain';
import { TAU } from '../king/measures';
import { zuegelAbb, type Haltung } from '../king/pose';
import type { Teil } from '../king/sheet';
import type { Leuchten } from '../mounts-worlds/glow';
import type { Lampe } from './beast';
import type { Hund } from './caninePose';
import { feuer, funken, GLUTTON, type Zunge } from './flame';
import { kopfAbb } from './wolfHead';

/** Kopf größer und tiefer geneigt als beim Wolf. */
export const KOPFMASS: [number, number] = [1.12, 0.2];
/** Rückenlinie des Kamms, wo die Dornen sitzen. */
export const KAMM: P2[] = [[928, 246], [896, 248], [862, 262], [830, 282], [800, 310], [772, 338], [744, 366]];
/** Peitschenrute mit Knochenwülsten, das letzte Drittel brennt. */
export const RUTE: Gl[] = [[272, 470, 26], [222, 494, 22], [178, 556, 18], [148, 640, 15], [112, 712, 12], [66, 756, 9], [18, 764, 5]];
/** Spalt zwischen den Kiefern: Dort glüht der Rachen. */
export const RACHEN: Pt[] = [[84, 62], [108, 48], [150, 36], [182, 36], [174, 90], [130, 96], [94, 86]];

const KERN: RGB = [1, 0.8, 0.4];
const GLUT: RGB = [0.96, 0.36, 0.06];
const ROT: RGB = [0.55, 0.07, 0.02];

/** Atem der Glut: im Stand eine, im Gang zwei Wellen je Umlauf; sie läuft vom Herzen nach außen. */
const puls = (k: Hund, fern: number) => 0.82 + 0.18 * Math.sin(TAU * ((k.h.gang === 'stand' ? 1 : 2) * k.h.phase - fern / 700));

const FELD = 58;
/** Fester Zufallspunkt je Gitterzelle. */
const punkte = new Map<number, P2>();
function punkt(i: number, j: number): P2 {
  const n = (i + 512) * 1024 + j + 512, da = punkte.get(n);
  if (da) return da;
  const r = zufall(n * 7919 + 13), q: P2 = [(i + 0.12 + 0.76 * r()) * FELD, (j + 0.12 + 0.76 * r()) * FELD * 0.86];
  punkte.set(n, q);
  return q;
}
/** Abstand zur nächsten Fuge des Plattenmusters. */
function fuge(x: number, y: number): number {
  const u = x + 46 * (fbm(x / 46, y / 46, 3, 5) - 0.5), v = y + 46 * (fbm(x / 46 + 9, y / 46, 3, 6) - 0.5), i = Math.floor(u / FELD), j = Math.floor(v / (FELD * 0.86));
  let a = 1e9, b = 1e9;
  for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) {
    const [px, py] = punkt(p, q), d = Math.hypot(px - u, py - v);
    if (d < a) [a, b] = [d, a];
    else if (d < b) b = d;
  }
  return (b - a) / 2;
}
/** Herde in Ruhelage: Herz, Kehle, Keule, Schulter, Backe. */
const HERDE: [number, number, number, number][] = [[890, 560, 105, 0.62], [930, 420, 80, 0.2], [350, 600, 110, 0.4], [800, 690, 90, 0.3], [930, 372, 60, 0.26]];
const hitze = (x: number, y: number) => {
  let h = 1.3 * (fbm(x / 120, y / 100, 3, 9) - 0.56);
  for (const [a, b, r, k] of HERDE) h += k * Math.exp(-(((x - a) / r) ** 2) - ((y - b) / r) ** 2);
  // Viele Fugen sind schon erkaltet
  return klemme(h * glatt(0.3, 0.62, fbm(x / 30, y / 30, 2, 12)) * 1.25, 0, 0.85);
};

export function glutrisse(l: Leuchten, k: Hund): void {
  const { farbe, glut, imBild, mass, teil } = l, [ox, oy] = imBild(0, 0), ruhe: Partial<Record<Teil, [Abb, number]>> = {
    rumpf: [k.rN, 1], pferdekopf: [k.rK, 0.8], hinterbein: [k.hn.kette.ruhe, 1], vorderbein: [k.vn.kette.ruhe, 1], hinterbeinFern: [k.hf.kette.ruhe, 0.55], vorderbeinFern: [k.vf.kette.ruhe, 0.55],
  };
  for (let v = 0; v < farbe.h; v++) for (let u = 0; u < farbe.w; u++) {
    const t = teil(u, v), m = t && ruhe[t];
    if (!m) continue;
    const [x, y] = m[0]((u + 0.5 - ox) / mass, (v + 0.5 - oy) / mass), h = hitze(x, y) * m[1] * puls(k, Math.hypot(x - 880, y - 520));
    if (h > 0.03) fugenpunkt(l.farbe.d, glut.d, (v * farbe.w + u) * 4, fuge(x, y), h);
  }
  augen(l, k);
}
/** Ein Bildpunkt, über das Fell gelegt: verkohlter Rand, Rotglut, heller Kern je nach Hitze, warmer Hof. */
function fugenpunkt(f: Float32Array, g: Float32Array, i: number, d: number, h: number): void {
  const b = 1.4 + 6.6 * h, innen = glatt(b, b * 0.35, d), rand = glatt(b * 2, b, d) * 0.6, a = Math.max(innen, rand), c = mix3([0.05, 0.02, 0.02], mix3(ROT, mix3(GLUT, KERN, klemme(h * 2.1 - 0.75)), glatt(0.25, 0.95, innen * (0.55 + h))), innen), hof = glatt(b * 4.5, 0, d) * h;
  for (let e = 0; e < 3; e++) {
    f[i + e] = c[e] * a + f[i + e] * (1 - a);
    g[i + e] += GLUT[e] * hof * 0.42;
  }
  f[i + 3] = a + f[i + 3] * (1 - a);
}
function augen(l: Leuchten, k: Hund): void {
  const { farbe, glut, imBild, mass } = l, H = kopfAbb(k, ...KOPFMASS), s = puls(k, 0), [mx, my] = imBild(...H(140, 66));
  schein(glut, mx, my, 70 * mass, GLUT, 0.6 * s);
  schein(glut, mx - 14 * mass, my, 34 * mass, KERN, 0.45 * s);
  const z = (p: Gl[], f: RGB) => zug(farbe, p.map(([x, y, w]): Gl => [...imBild(...H(x, y)), w * KOPFMASS[0] * mass]), () => f);
  z([[62, -28, 2], [76, -32, 6], [92, -25, 6.5], [103, -17, 1.5]], ROT);
  z([[68, -28, 2], [80, -28, 5], [96, -21, 2]], GLUT);
  z([[74, -28, 2], [84, -26, 3.4], [92, -22, 1.5]], KERN);
  const [ax, ay] = imBild(...H(84, -26));
  schein(glut, ax, ay, 46 * mass, GLUT, 0.6);
  schein(glut, ax, ay, 14 * mass, KERN, 0.5);
}

/** Stelle auf einem Linienzug, `t` 0..1. */
const auf = (p: number[][], t: number): P2 => {
  const f = klemme(t, 0, 0.9999) * (p.length - 1), j = Math.floor(f);
  return [mix(p[j][0], p[j + 1][0], f - j), mix(p[j][1], p[j + 1][1], f - j)];
};
export function umglut(l: Leuchten, k: Hund): void {
  const p = k.h.phase, lauf = k.h.gang !== 'stand', r = zufall(93), kamm: Zunge[] = [], rute: Zunge[] = [], n = 40, m = 46;
  for (let i = 0; i < n; i++) {
    const t = (i + r()) / n, u = p * (1 + Math.floor(r() * 2)) + r(), [x, y] = auf(KAMM, t);
    kamm.push({ fuss: k.N(x - 4, y + 12), w: (lauf ? -2.65 : -2.05) - 0.3 * (r() - 0.5), lang: (46 + 62 * r()) * (0.8 + 0.2 * Math.sin(TAU * u)) * (0.75 + 0.5 * Math.sin(Math.PI * t)), breit: 6 + 4 * r(), u, k: 0.4 + 0.5 * r() });
  }
  for (let i = 0; i < m; i++) {
    const t = 0.52 + 0.48 * ((i + r()) / m) ** 0.8, u = p * (1 + Math.floor(r() * 2)) + r(), [x, y] = auf(RUTE, t), auss = (t - 0.52) / 0.48;
    rute.push({ fuss: k.W(x, y), w: (lauf ? -2.8 : -2.35) + 0.8 * (r() - 0.5), lang: (30 + 150 * auss * r()) * (0.8 + 0.2 * Math.sin(TAU * u)), breit: 4 + 6 * auss * (0.4 + 0.6 * r()), u, steig: 0.7, k: 0.45 + 0.55 * r() });
  }
  feuer(l, kamm, GLUTTON);
  feuer(l, rute, GLUTTON);
  const [x, y] = l.imBild(...k.W(RUTE[5][0], RUTE[5][1] - 20));
  schein(l.glut, x, y, 130 * l.mass, GLUT, 0.3);
  funken(l, zufall(95), p, GLUTTON, {
    zahl: 46, weht: lauf ? 170 : 50, steigt: 150, an: (z) => (z() < 0.5 ? k.N(740 + 190 * z(), 240 + 90 * z()) : k.W(20 + 90 * z(), 730 + 20 * z())),
  });
}
/** Zügel über den Fugen: Der Riemen liegt vor der Glut und bekommt von ihr eine warme Kante. */
export function glutzuegel(l: Leuchten, h: Haltung, los: number): void {
  const Z = zuegelAbb(h, los), linie = (d: number, w: number): Gl[] => ([[1006, 408], [900, 396], [800, 366], [742, 338]] as P2[]).map(([x, y]): Gl => { const [X, Y] = l.imBild(...Z(x, y + d)); return [X, Y, w * l.mass]; });
  zug(l.farbe, linie(1.6, 4.6), () => [0.62, 0.24, 0.07]);
  zug(l.farbe, linie(-0.6, 3.6), () => [0.07, 0.045, 0.04]);
}

/** Licht des Feuers: Kamm, sein Ende am Sattel (trifft Arm, Brust und Bart des Königs), Rute, Herz. */
export const glutLampen = (k: Hund): Lampe[] => {
  const [x, y] = k.N(930, 210), [u, v] = k.W(50, 730), [a, b] = k.N(930, 620), [s, t] = k.N(780, 330);
  const f: RGB = [1, 0.46, 0.14];
  return [{ x, y, r: 420, k: 0.62, farbe: f }, { x: s, y: t, r: 300, k: 0.6, farbe: f }, { x: u, y: v, r: 420, k: 0.42, farbe: f }, { x: a, y: b, r: 420, k: 0.32, farbe: f }];
};
