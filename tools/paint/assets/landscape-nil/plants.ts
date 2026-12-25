// Pflanzen am Nil: Papyrus, Halfagras, Tamarisken, Aloe, Granatapfelbusch und Lotus. Arten „gras“ und „laub“ wie im Wald.
import { Bild, glatt, heller, hex, klemme, mix3, strich, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import type { Knoten } from '../landscape/bark';
import { busch } from '../landscape/bushes';
import { GEH } from '../landscape/common';
import { pm, Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from './kit/world';

/** Papyrusstand, Art „gras“: glatte Stängel, oben ein Schirm feiner Strahlen; `fuss` liefert die Wasserlinie. */
export function papyrus(b: Tonbild, x: number, fuss: (x: number) => number, breit: number, hoch: number, n: number, seed: number): void {
  const r = zufall(seed), stauden = Array.from({ length: n }, () => [r() + r() - 1, r(), r()]).sort((p, q) => q[1] - p[1]);
  for (const [s, tiefe, zahl] of stauden) {
    const X = x + s * breit, h = hoch * (0.55 + zahl * 0.55) * (1 - s * s * 0.35), neig = (s * 0.22 + (zahl - 0.5) * 0.2) * h, y = fuss(X) + tiefe * 3, hell = 0.25 + 0.4 * (1 - tiefe), p: Knoten[] = [];
    for (let i = 0; i <= 8; i++) p.push([X + neig * (i / 8) ** 2, y - h * (i / 8), 1.15 - 0.5 * (i / 8)]);
    b.zug(p, (t) => [0.06, klemme(hell * (0.25 + 0.6 * t)), 0]);
    const [kx, ky] = p[8], g = 5 + h * 0.2;
    for (let i = 0; i < 17; i++) {
      const w = -1.57 + ((i / 16) * 2 - 1) * 1.8 + (r() - 0.5) * 0.2, l = g * (0.7 + r() * 0.45), bogen = Math.abs(w + 1.57) * l * 0.28;
      b.zug([[kx, ky, 0.75], [kx + Math.cos(w) * l * 0.55, ky + Math.sin(w) * l * 0.55 + bogen * 0.2, 0.65], [kx + Math.cos(w) * l, ky + Math.sin(w) * l + bogen, 0.35]], (t) => [0.07, klemme(hell * (0.4 + 0.9 * t)), 0], 0.92);
    }
  }
}

function schilf([breit, h, n, seed]: readonly [number, number, number, number]): Ebenen {
  const b = new Tonbild(breit * 2 + Math.ceil(h * 1.4) + 20, Math.ceil(h * 1.6) + 16, false, true), fx = b.w / 2, fy = b.h - 10;
  papyrus(b, fx, () => fy, breit, h * 1.12, n, seed);
  return { farbe: b.ebene(), fx, fy };
}

/** Halfagras: harte Halme fächern aus einem Punkt, ein Teil ist strohtrocken (Blau = 1). */
function bueschel([h, n, seed]: readonly [number, number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(h * 3) + 12, Math.ceil(h * 1.3) + 14, false, true), r = zufall(seed), fx = b.w / 2, fy = b.h - 8;
  for (let i = 0; i < n; i++) {
    const s = ((i + r()) / n) * 2 - 1, trocken = r() < 0.4 ? 0.9 : 0, licht = 0.6 + r() * 0.5, lang = h * (0.55 + r() * 0.6) * (1 - 0.3 * s * s);
    b.halm(fx + s * h * 0.16, fy + r() * 3, lang, s * h * 0.85 + (r() - 0.5) * h * 0.2, 0.8 + h / 60, (t) => [0.06 + trocken * 0.1, klemme((0.18 + 0.5 * t ** 1.4) * licht), trocken]);
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Sand und Gras am Fuß eines Stamms der Breite `stamm`. */
function fussgras([stamm, seed]: readonly [number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(stamm * 3.6) + 40, 48, false, true), r = zufall(seed), fx = b.w / 2, fy = 32;
  for (let i = 0; i < stamm * 0.7; i++) b.strich(fx + (r() + r() - 1) * stamm * 0.9, fy + 6 + r() * 5, (r() - 0.5) * 0.2, 5 + r() * 10, 1.6 + r() * 1.6, [0.2, 0.36 + r() * 0.2, 0.95], 0.7, i, { form: 2 });
  const halme = Array.from({ length: Math.round(stamm * 2.4) }, () => [(r() + r() + r() - 1.5) * stamm * 1.1, r()]).sort((p, q) => p[1] - q[1]);
  for (const [s, tiefe] of halme) {
    const h = (6 + r() * 14) * (1 - 0.6 * (Math.abs(s) / (stamm * 1.7))), licht = 0.12 + 0.4 * r(), trocken = r() < 0.3 ? 0.8 : 0;
    b.halm(fx + s, fy + 4 + tiefe * 8, h, (r() - 0.5) * 11, 0.9 + r() * 0.7, (t) => [0.06, klemme(licht * (0.6 + 0.8 * t)), trocken], 0.95);
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Aloe: dicke, spitze Blätter im Kranz, hinten dunkel, vorn hell. */
function aloe([hoch, n, seed]: readonly [number, number, number]): Ebenen {
  const b = new Tonbild(Math.ceil(hoch * 2.9) + 20, Math.ceil(hoch * 1.3) + 24), r = zufall(seed), fx = b.w / 2, fy = b.h - 10;
  for (let i = 0; i < n; i++) {
    const vorn = i / (n - 1), s = (i % 2 ? 1 : -1) * ((i * 0.618) % 1), w = -Math.PI / 2 + s * 1.28, l = hoch * (1.05 - 0.38 * vorn) * (0.85 + r() * 0.25), dick = hoch * 0.075, p: Knoten[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, a = w - s * 0.5 * t * t;
      p.push([fx + s * hoch * 0.12 + Math.cos(a) * l * t, fy + Math.sin(a) * l * t, dick * (1 - t) ** 0.8 * (0.7 + 0.8 * t) + 0.4]);
    }
    b.zug(p, (t) => [klemme(0.07 + 0.12 * vorn + t * 0.1), pm(s * 0.6), pm(-0.2)]);
    b.zug(p.map(([x, y, d]): Knoten => [x - d * 0.3 * Math.sign(s), y - d * 0.35, d * 0.34]), (t) => [klemme(0.2 + 0.12 * vorn + t * 0.1), pm(s * 0.3), pm(-0.7)], 0.8);
  }
  return { farbe: b.ebene(), fx, fy };
}

const BEERENBUSCH = { b: 96, h: 54, blatt: 3.8, hell: 0.95, kuppen: 4, seed: 195 };

/** Granatäpfel: wenige große, runde Früchte mit Krönchen. */
function granataepfel(): Ebenen {
  const { farbe: laub, fx, fy } = busch(BEERENBUSCH), b = new Bild(laub.w, laub.h), r = zufall(196), rot = hex('#b8372a'), hell = hex('#f2a06a'), dunkel = hex('#561420');
  for (let i = 0, n = 0; i < 700 && n < 15; i++) {
    const x = r() * laub.w, y = r() * laub.h, k = (Math.floor(y) * laub.w + Math.floor(x)) * 4, s = 3 + r() * 1.3;
    if (laub.d[k + 3] < 0.95 || y > fy - 9) continue;
    n++;
    strich(b, x, y + 0.6, 0, s, s * 0.96, dunkel, 0.95, i, { form: 2, var: 0 });
    strich(b, x, y, 0, s * 0.88, s * 0.86, rot, 0.95, i, { form: 2, var: 0.1 });
    strich(b, x - s * 0.3, y - s * 0.34, 0.5, s * 0.36, s * 0.3, hell, 0.85, i, { form: 2, var: 0 });
    for (const q of [-1, 0, 1]) strich(b, x + q * 1.1, y + s * 0.95, 1.57 - q * 0.4, 1.3, 0.6, rot, 0.9, i + q, { form: 1 });
  }
  return { farbe: b, fx, fy };
}

const W = 900, OBEN = 580, H = 78;
/** Sorten: Blüte, Mitte, Blätter, Größe. Flachs, Kornblume, Mohn, Kamille. */
const SORTEN: [RGB, RGB, number, number][] = [[hex('#8fa4d8'), hex('#4a5aa0'), 5, 0.85], [hex('#4f6fc4'), hex('#2a3270'), 8, 0.9], [hex('#cf4a34'), hex('#30181c'), 4, 1.2], [hex('#efe2c2'), hex('#dca038'), 9, 0.9]];
interface Blume { x: number; y: number; h: number; neig: number; sorte: number; s: number }

function blumen(): Blume[] {
  const r = zufall(715), nester = Array.from({ length: 13 }, () => ({ x: W * (0.1 + 0.8 * r()), t: 0.4 + r() * 0.6, sorte: Math.floor(r() * 4), b: 18 + r() * 44 })), o: Blume[] = [];
  for (let i = 0; i < 360; i++) {
    const n = nester[Math.floor(r() * nester.length)], x = n.x + (r() + r() + r() - 1.5) * n.b * 1.3, t = klemme(n.t + (r() - 0.5) * 0.4);
    if (r() > glatt(0, 150, x) * glatt(W, W - 150, x)) continue;
    o.push({ x, y: 18 + t * 40, h: (8 + r() * 11) * (0.6 + 0.6 * t), neig: (r() - 0.5) * 7, sorte: r() < 0.86 ? n.sorte : Math.floor(r() * 4), s: (0.9 + r() ** 2 * 1.5) * (0.7 + 0.6 * t) });
  }
  return o.sort((a, b) => a.y - b.y);
}

function blumengruen(): Ebenen {
  const b = new Tonbild(W, H, false, true), r = zufall(716);
  for (const f of blumen()) {
    for (let k = 0; k < 3; k++) { const s = (r() - 0.5) * 8, licht = 0.2 + 0.4 * r(); b.halm(f.x + s, f.y + 1, f.h * (0.4 + r() * 0.5), s * 0.8, 0.8 + r() * 0.4, (t) => [0.05 + 0.06 * t, licht * (0.4 + 0.8 * t), 0], 0.95); }
    b.halm(f.x, f.y, f.h, f.neig, 0.65, (t) => [0.07, 0.24 + 0.2 * t, 0]);
  }
  return { farbe: b.ebene(), fx: W / 2, fy: GEH - OBEN };
}

function blueten(): Ebenen {
  const b = new Bild(W, H);
  blumen().forEach((f, i) => {
    const [farbe, mitte, blatt, gross] = SORTEN[f.sorte], g = f.s * gross, r = zufall(i), x = f.x + f.neig, y = f.y - f.h;
    for (let k = 0; k < blatt; k++) {
      const w = (k / blatt) * 6.283 + r() * 0.4, dx = Math.cos(w), dy = Math.sin(w) * 0.62;
      strich(b, x + dx * g, y + dy * g, Math.atan2(dy, dx), g * 0.95, Math.max(0.6, (g * 2.4) / blatt), heller(farbe, 0.82 + 0.18 * (0.5 - dy) + r() * 0.08), 0.95, k, { form: 1, var: 0.08 });
    }
    strich(b, x, y, 0, Math.max(0.7, g * 0.42), Math.max(0.6, g * 0.34), mix3(mitte, farbe, 0.1), 0.95, 1, { form: 2, var: 0 });
  });
  return { farbe: b, fx: W / 2, fy: GEH - OBEN };
}

/** Tamarisken: feine Blätter, lockere Kuppen; Maße wie die Büsche des Waldes. */
const BUESCHE = [
  { b: 52, h: 28, blatt: 2.8, hell: 1, kuppen: 3, seed: 171 }, { b: 84, h: 36, blatt: 3, hell: 0.95, kuppen: 4, seed: 172 }, { b: 118, h: 44, blatt: 3.2, hell: 1, kuppen: 5, seed: 177 }, { b: 68, h: 48, blatt: 3, hell: 1.05, kuppen: 3, seed: 183 }, { b: 150, h: 40, blatt: 3.2, hell: 0.92, kuppen: 7, seed: 191 },
];

export const pflanzen = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'busch', BUESCHE, busch),
  ...reihe(ruhend, 'farn', [[52, 15, 112], [38, 13, 268], [66, 18, 462]] as const, aloe),
  ...reihe(ruhend, 'bueschel', [[14, 15, 716], [17, 17, 1050], [21, 20, 1474], [25, 22, 1632], [32, 27, 1810]] as const, bueschel),
  ...reihe(ruhend, 'fussgras', [[52, 77], [82, 78], [122, 79]] as const, fussgras),
  ...reihe(ruhend, 'schilf', [[26, 42, 11, 81], [40, 56, 17, 82], [22, 70, 12, 83], [58, 48, 22, 84]] as const, schilf),
  ruhend('beerenbusch', () => busch(BEERENBUSCH)), ruhend('beerenbusch-beeren', granataepfel), ruhend('blumen', blumengruen), ruhend('blumen-blueten', blueten),
];
