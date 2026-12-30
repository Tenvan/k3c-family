// Ganz vorn, unscharf, Art „vorn“: Papyrus vom unteren Bildrand und Palmwedel von der Seite.
import { Bild, strich, weich, zufall, zug, type Ebenen, type RGB, type Stueck } from '../../core';
import type { Knoten } from '../landscape/bark';
import { BOGEN, bogen } from '../landscape/foreground';
import { reihe, type Macher } from './kit/world';

const grau = (t: number): RGB => [t, t, t];

/** Papyrusgruppe: halbe Breite, Höhe, Zahl der Stauden. */
interface Gruppe { breit: number; h: number; zahl: number; seed: number }

function staude(b: Bild, x: number, y: number, h: number, neig: number, r: () => number): void {
  const p: Knoten[] = Array.from({ length: 11 }, (_v, i) => [x + neig * (i / 10) ** 2, y - h * (i / 10), 3.4 - 0.16 * i]);
  zug(b, p, (t) => grau(t * 0.5));
  const [kx, ky] = p[10], g = 34 + h * 0.2;
  for (let i = 0; i < 44; i++) {
    const w = -1.57 + ((i / 43) * 2 - 1) * 1.85 + (r() - 0.5) * 0.16, l = g * (0.7 + r() * 0.45), bogen = Math.abs(w + 1.57) * l * 0.27;
    zug(b, [[kx, ky, 1.5], [kx + Math.cos(w) * l * 0.55, ky + Math.sin(w) * l * 0.55 + bogen * 0.2, 1.4], [kx + Math.cos(w) * l, ky + Math.sin(w) * l + bogen, 0.7]], (t) => grau(0.15 + 0.75 * t));
  }
}

function gruppe(q: Gruppe): Ebenen {
  const w = q.breit * 2 + Math.ceil(q.h * 0.9) + 130, b = new Bild(w, Math.ceil(q.h * 1.5) + 90), r = zufall(q.seed), fx = w / 2, fy = b.h - 24;
  for (let i = 0; i < q.zahl; i++) {
    const s = r() * 2 - 1, h = q.h * (0.4 + r() * 0.62) * (1 - s * s * 0.35);
    staude(b, fx + s * q.breit, fy + 20, h, (s * 0.2 + (r() - 0.5) * 0.24) * h, r);
  }
  return { farbe: weich(b, 2), fx, fy };
}

/** Großer Palmwedel vom Bildrand: Winkel, Länge, Fall. */
type Wedel = [number, number, number, number];

function wedel(b: Bild, x: number, y: number, [dy, win, l, fall]: Wedel, seed: number): void {
  const r = zufall(seed), n = 46, p: Knoten[] = [];
  let X = x, Y = y + dy, a = win;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, 4.6 * (1 - i / n) + 1]);
    a -= fall * (0.4 + i / n);
    X += (Math.cos(a) * l) / n;
    Y += (Math.sin(a) * l) / n;
  }
  for (let i = 2; i <= n; i++) for (const s of [-1, 1]) {
    const t = i / n, v = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), fl = l * 0.27 * Math.sin(Math.PI * (0.16 + t * 0.76)) * (0.8 + r() * 0.3), w = v + s * (0.95 - t * 0.35), d = Math.atan2(Math.sin(w) * 0.8 + 0.42, Math.cos(w) * 0.8);
    strich(b, p[i][0] + (Math.cos(d) * fl) / 2, p[i][1] + (Math.sin(d) * fl) / 2, d, fl / 2 + 1, 3 + r() * 1.4, grau(0.15 + 0.7 * r()), 1, i * 2 + s, { form: 1 });
  }
  zug(b, p, (t) => grau(0.2 + t * 0.4));
}

function randwedel(zweige: Wedel[]): Ebenen {
  const lang = Math.max(...zweige.map((z) => z[2])), w = Math.ceil(lang * 1.2) + 110, b = new Bild(w + BOGEN, Math.ceil(lang * 1.5) + 120), fy = Math.round(b.h * 0.34);
  for (const [dy, win] of zweige) bogen(b, w + 8, fy + dy, fy, win, 5.6, 0.2);
  zweige.forEach((z, i) => wedel(b, w + 8, fy, z, 40 + i * 9));
  return { farbe: weich(b, 2), fx: w - 40, fy };
}

export const vordergrund = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'vorn-schilf', [{ breit: 180, h: 330, zahl: 11, seed: 909 }, { breit: 170, h: 370, zahl: 10, seed: 910 }, { breit: 190, h: 150, zahl: 11, seed: 911 }, { breit: 300, h: 74, zahl: 16, seed: 912 }], gruppe),
  ...reihe<Wedel[]>(ruhend, 'vorn-ast', [[[0, 3.1, 390, 0.022], [30, 2.6, 330, 0.02]], [[0, 2.9, 340, 0.026], [-20, 3.3, 260, 0.03]], [[0, 3, 270, 0.024]]], randwedel),
];
