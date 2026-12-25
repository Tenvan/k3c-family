// Das Kristallherz: ein geschliffener Stein, der weich pulsiert und schwebt, umkreist von acht gleichen Splittern.
import { glatt, hash2, hex, klemme, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { fertig as backe, kippe } from '../things/common';
import { Glut } from '../things/glow';
import { Bau, type Zug } from '../shared/build/sheet';
import { EIS, edel, ROSA } from './gem';

/** Mitte des Herzens über dem Fußpunkt und Größe in Punkten; dieselbe Mitte hat der Ring der Druse. */
export const MITTE = { x: 0, y: -262 } as const;
const R = 76, DICHTE = 34, SPLITTER = 8;
/** Halber Umriss vom Fuß über rechts zur Kerbe, Einheit R. */
const RAND: [number, number][] = [[0, 1.42], [0.36, 0.86], [0.72, 0.24], [0.9, -0.3], [0.78, -0.82], [0.46, -1.16], [0.16, -0.94], [0, -0.58]];
const TON = ['#26093f', '#5c1263', '#b3216f', '#f0528f', '#ffb9d0'].map(hex);
const farbton = (t: number): RGB => { const u = klemme(t) * (TON.length - 1), i = Math.min(TON.length - 2, Math.floor(u)); return mix3(TON[i], TON[i + 1], u - i); };

/** Schlag des Herzens: ein kräftiger, ein schwacher Schwung je Umlauf, beide weich. */
const schlag = (t: number): number => { const g = (m: number, b: number) => { const d = Math.abs(((t - m + 1.5) % 1) - 0.5); return Math.exp(-((d / b) ** 2)); }; return g(0.3, 0.13) + 0.45 * g(0.62, 0.11); };

function facetten(b: Bau, x: number, y: number, r: number): void {
  const ganz: [number, number][] = [...RAND, ...RAND.slice(1, -1).reverse().map(([u, v]): [number, number] => [-u * 0.96, v * 0.95 + 0.02])], n = ganz.length;
  const A = (i: number): [number, number] => { const [u, v] = ganz[(i + n) % n]; return [x + u * r, y + v * r]; }, I = (i: number): [number, number] => { const [u, v] = ganz[(i + n) % n]; return [x + u * r * 0.56, y + (v * 0.54 - 0.03) * r]; };
  b.form(ganz.map((_q, i) => A(i)), { f: TON[1], rund: r * 0.1, ao: 0, glanz: 0.9 });
  const flaeche = (p: Zug, i: number) => {
    const mx = p.reduce((s, q) => s + q[0], 0) / p.length - x, my = p.reduce((s, q) => s + q[1], 0) / p.length - y, l = Math.hypot(mx, my) || 1, innen = l < r * 0.42, t = 0.36 - (mx * 0.3 + my * 0.62) / r * 0.42 + (hash2(i, 3) - 0.5) * 0.62 + (innen ? 0.2 : -0.05);
    b.form(p, { f: (X, Y) => farbton(t + 0.16 * Math.sin((X * 0.6 - Y) / (r * 0.16) + i) * 0.5), rund: 0.8, ao: 0, nur: true, glanz: 0.9 });
    kippe(b, (mx / l) * (innen ? 0.3 : 0.75), (my / l) * (innen ? 0.3 : 0.75), 0.92);
  };
  for (let i = 0; i < n; i++) { flaeche([A(i), A(i + 1), I(i + 1)], i * 2); flaeche([A(i), I(i + 1), I(i)], i * 2 + 1); }
  for (let i = 0; i < n; i++) flaeche([I(i), I(i + 1), [x, y - r * 0.06]], 60 + i);
  const kante = (p: [number, number], q: [number, number], d: number, a: number) => b.strich([[...p, d * 0.5], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d], [...q, d * 0.5]], hex('#ffe0ea'), { nur: true, a, lk: 1.2 });
  for (let i = 0; i < n; i++) { kante(A(i), I(i), 1.1, 0.7); kante(I(i), I(i + 1), 1.3, 0.85); kante(A(i), I(i + 1), 0.8, 0.5); kante(I(i), [x, y - r * 0.06], 0.7, 0.4); kante(A(i), A(i + 1), 1, 0.6); }
}

/** Splitter auf der Bahn; `vorn` wählt die Hälfte vor oder hinter dem Herzen. */
function bahn(b: Bau, t: number, vorn: boolean): void {
  for (let i = 0; i < SPLITTER; i++) {
    const w = ((i + t) / SPLITTER) * 6.2832, z = Math.sin(w), x = MITTE.x + Math.cos(w) * 128, y = MITTE.y + z * 30 + Math.cos(w) * 22, g = 1 + 0.32 * z;
    if (z > 0 !== vorn) continue;
    edel(b, [x, y + 15 * g, 30 * g, 10.5 * g, 0.25 * Math.cos(w), 7], EIS, 0.75, 0.5);
  }
}

function herz(i: number, n: number): Ebenen {
  const t = i / n, s = schlag(t), r = R * (0.965 + 0.045 * s), y = MITTE.y - 5 * Math.sin(t * 6.2832), b = new Bau(330, 390, 0, 2);
  bahn(b, t, false);
  facetten(b, MITTE.x, y, r);
  bahn(b, t, true);
  const e = backe(b, DICHTE / 45.3), g = new Glut(e, DICHTE / 45.3), k = 0.42 + 0.5 * s;
  g.eigen((X, Y) => (0.34 + 0.5 * k) * klemme(1.15 - Math.hypot(X - MITTE.x, Y - y) / (r * 1.05)), [1, 0.62, 0.8]);
  g.schein(MITTE.x, y, r * 1.75, ROSA, 0.42 * k + 0.12, 1.7).schein(MITTE.x, y - r * 0.08, r * 0.62, [1, 0.72, 0.84], 0.75 * k, 1.5).schein(MITTE.x, y - r * 0.08, r * 0.26, [1, 0.95, 0.96], 0.8 * k, 1.2);
  // Eigenlicht der Splitter
  for (let q = 0; q < SPLITTER; q++) { const w = ((q + t) / SPLITTER) * 6.2832, z = Math.sin(w), hinten = glatt(-0.1, -0.3, z) * glatt(1.05, 0.7, Math.abs(Math.cos(w)) * 128 / R); g.schein(MITTE.x + Math.cos(w) * 128, MITTE.y + z * 30 + Math.cos(w) * 22, 20 * (1 + 0.32 * z), EIS.licht, 0.5 * (1 - hinten), 1.8); }
  e.glut = g.bild;
  return e;
}

export const kristallherz: Stueck = { id: 'bossplatz/crystal-herz', masstab: DICHTE, bewegungen: { idle: { frames: 12, fps: 5, male: herz } } };
