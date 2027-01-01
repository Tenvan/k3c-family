// Pilzwald: Riesenpilze statt Säulen, in mehreren Tiefen. Runde Hüte und schlanke Stiele geben der Gegend ihren eigenen Umriss; unter
// den Hüten glimmen die Lamellen, das liegt als addiertes Licht darüber.
import { Bild, fbm, glatt, hash2, mix, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { GEH } from '../cave/common';
import { alsStamm, maleFels } from '../cave/limestone';
import { Relief } from '../cave/relief';
import { fertig, gegend, HALB, kante, panorama, S, WEIT, zeile } from './common';

/** Ein Pilz: Fuß, Höhe, halbe Breite des Huts, Wölbung, Neigung in Punkten. */
export interface Pilz { x: number; y: number; h: number; b: number; hoch: number; neig: number; seed: number; z: number }

/** Baut Stiel, Lamellen und Hut ins Höhenfeld. */
export function pilz(R: Relief, p: Pilz): void {
  const X = p.x + p.neig, Y = p.y - p.h, dick = p.b * 0.13 + 1.6, um = (x: number) => (R.ring ? ((((x - X) % R.w) + R.w * 1.5) % R.w) - R.w / 2 : x - X);
  R.zapfen({ x0: X, y0: Y + p.hoch * 0.2, x1: p.x, y1: p.y + 5, seed: p.seed, z: p.z, k: 4, krumm: 1.5, rillen: 1.2, stufen: 0.2, r: (t) => dick * (0.8 + 0.5 * Math.exp(-t * 9) + 0.75 * t ** 5) });
  // Ring am Stiel
  R.zapfen({ x0: X - p.neig * 0.24, y0: Y + p.h * 0.2, x1: X - p.neig * 0.24, y1: Y + p.h * 0.2 + dick * 1.6, seed: p.seed + 1, z: p.z + dick * 0.6, k: 2, stufen: 0, r: (t) => dick * (1.1 + 0.8 * t) });
  const rand = (dx: number) => Math.sin(dx / (p.b * 0.16) + p.seed) * p.b * 0.025 + (fbm(dx / 11, p.seed, 2, p.seed) - 0.5) * p.b * 0.06;
  // Unterseite: flache dunkle Schale, dahinter
  R.masse((x, y) => {
    const dx = um(x), v = (y - Y) / (p.hoch * 0.3);
    return Math.abs(dx) > p.b ? -9 : Math.min(1 - Math.hypot(dx / (p.b * 0.95), v), 1) * p.hoch * 0.3 + rand(dx);
  }, { rund: 9, amp: 4, sx: 5, sy: 40, seed: p.seed + 2, fac: 0, z: p.z + 1, k: 2, y0: Math.floor(Y - 4), y1: Math.ceil(Y + p.hoch * 0.4) });
  // Hut: oben gewölbt, unten gerade
  R.masse((x, y) => {
    const dx = um(x), u = dx / p.b, dach = p.hoch * (1 - Math.abs(u) ** 2.3) ** 0.62;
    return Math.abs(u) >= 1 ? -9 : Math.min(y - (Y - dach), Y + rand(dx) + p.hoch * 0.07 - y, (1 - Math.abs(u)) * p.b);
  }, { rund: p.hoch * 0.8, amp: p.hoch * 0.16, sx: p.b * 0.3, sy: p.hoch * 0.4, seed: p.seed + 3, fac: 0.15, kipp: -0.2, z: p.z + p.hoch * 0.5, k: 1, y0: Math.floor(Y - p.hoch - 2), y1: Math.ceil(Y + p.hoch * 0.3) });
}

/** Verteilt Pilze auf einer Bodenkante, große und kleine in Gruppen. */
function hain(boden: Float32Array, n: number, [klein, gross]: readonly [number, number], seed: number): Pilz[] {
  const r = zufall(seed), w = WEIT * S;
  return Array.from({ length: n }, (_v, i): Pilz => {
    const x = ((i + 0.15 + r() * 0.7) / n) * w, h = mix(klein, gross, r() ** 1.5) * S, b = h * (0.3 + 0.2 * r());
    return { x, y: boden[Math.floor(x)] + 3, h, b, hoch: b * (0.45 + 0.4 * r()), neig: (r() - 0.5) * h * 0.22, seed: seed + i * 11, z: 3 + (i % 4) * 9 };
  });
}

/** Feste Lage je Bild, damit Fels und Glut dieselben Pilze meinen. */
const bodenFern = () => kante(572, [[320, 260, -30], [1100, 280, -46], [1900, 300, 6], [2500, 220, -36]], 18, 1601);
const bodenNah = () => kante(604, [[260, 200, -40], [980, 240, -14], [1660, 200, -48], [2340, 230, -22]], 16, 1631);
const FERN = () => hain(bodenFern(), 17, [110, 380], 1610);
const NAH = () => hain(bodenNah(), 7, [170, 470], 1640);

function fern(): Ebenen {
  const decke = kante(40, [[500, 420, 90], [1300, 300, -50], [2000, 380, 80], [2700, 240, -30]], 30, 1600);
  return fertig(panorama({
    seed: 1602, decke, boden: bodenFern(), tiefe: 0.7, ruhe: 0.72, strich: 0.42, moos: 0.3, dunkel: (_x, y) => 0.75 + 0.35 * glatt(0, 300, y),
    dunst: (_x, y) => 0.4 + 0.42 * glatt(120, 560, y), mehr: (R) => FERN().forEach((p) => pilz(R, p)),
  }));
}

function nah(): Ebenen {
  return fertig(panorama({
    seed: 1632, boden: bodenNah(), tiefe: 1, ruhe: 0.85, strich: 0.55, moos: 0.4, dunkel: (_x, y) => 0.85 + 0.2 * glatt(0, 400, y),
    dunst: (_x, y) => 0.08 + 0.36 * glatt(120, 590, y),
    mehr: (R) => [...NAH(), ...hain(bodenNah(), 26, [16, 70], 1660)].forEach((p) => pilz(R, p)),
  }));
}

/** Glimmen unter den Hüten und Sporen darüber; weich, darum ein Viertel des Maßstabs. Läuft mit dem Panorama um. */
function glut(pilze: Pilz[], seed: number, k: number): Ebenen {
  const q = 0.5, w = WEIT * S * q, h = Math.ceil(zeile(GEH + 14) * q), b = new Bild(w, h), r = zufall(seed), farben: RGB[] = [[0.5, 0.95, 0.9], [0.86, 0.5, 1], [0.45, 0.7, 1]];
  const fleck = (x: number, y: number, rx: number, ry: number, c: RGB, a: number) => {
    for (let j = Math.max(0, Math.floor(y - ry)); j < Math.min(h, y + ry); j++) for (let i = Math.floor(x - rx); i < x + rx; i++) {
      const d = Math.hypot((i + 0.5 - x) / rx, (j + 0.5 - y) / ry);
      if (d < 1) b.punkt(((i % w) + w) % w, j, c, a * (1 - d) ** 2);
    }
  };
  pilze.forEach((p, i) => {
    const X = (p.x + p.neig) * q, Y = (p.y - p.h) * q, c = farben[Math.floor(hash2(i, seed) * 3)];
    fleck(X, Y + p.hoch * 0.16 * q, p.b * 1.05 * q, p.hoch * 0.34 * q + 2, c, 0.75 * k);
    fleck(X, Y + p.hoch * 0.7 * q, p.b * 1.7 * q, p.h * 0.55 * q + 4, c, 0.24 * k);
  });
  for (let i = 0; i < 170; i++) {
    const a = r();
    fleck(r() * w, (0.2 + 0.75 * r()) * h, 1.4 + a, 1.4 + a, farben[i % 3], (0.25 + 0.5 * a) * k);
  }
  return { farbe: b, fx: 0, fy: zeile(GEH) * q };
}

/** Einzelner Riesenpilz der Spielebene in drei Wuchsformen, Art „stamm“. */
const GROSS = [{ h: 470, b: 176, hoch: 92, neig: 26, seed: 1701 }, { h: 380, b: 138, hoch: 104, neig: -30, seed: 1722 }, { h: 300, b: 156, hoch: 66, neig: 14, seed: 1743 }] as const;
function gross(q: (typeof GROSS)[number]): Ebenen {
  const k = 0.7, w = Math.ceil((q.b * 2 + 150) * k), h = Math.ceil((q.h + q.hoch + 40) * k), R = new Relief(w, h), m = w / 2, fuss = h - 12;
  pilz(R, { x: m - q.neig * k * 0.5, y: fuss, h: q.h * k, b: q.b * k, hoch: q.hoch * k, neig: q.neig * k, seed: q.seed, z: 12 });
  const r = zufall(q.seed);
  for (let i = 0; i < 6; i++) {
    const l = (26 + 74 * r() ** 1.5) * k, e = i % 2 ? 1 : -1;
    pilz(R, { x: m + e * (26 + r() * 74) * k, y: fuss + r() * 5, h: l, b: l * 0.42, hoch: l * 0.3, neig: e * l * 0.2, seed: q.seed + 5 + i * 3, z: 22 + i * 4 });
  }
  const b = maleFels(R, { seed: q.seed + 2, moos: 0.42, blaettchen: 9, strich: 0.6, form: 0.7, werte: alsStamm });
  return { farbe: b.ebene(), fx: m, fy: fuss - 4 };
}

export const pilzwald: Stueck[] = [
  gegend('pilz-fern', fern, { ...HALB, ring: true }), gegend('pilz-nah', nah, { ...HALB, ring: true }),
  gegend('pilz-fern-glut', () => glut(FERN(), 1650, 0.8), { masstab: 45.3 / 4, ring: true }), gegend('pilz-nah-glut', () => glut(NAH(), 1651, 1), { masstab: 45.3 / 4, ring: true }),
  ...GROSS.map((q, i) => gegend(`riesenpilz-${i + 1}`, () => gross(q), { masstab: 45.3 * 0.7 })),
];
