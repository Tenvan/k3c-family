// Staub am Boden: Sturz einer Figur, Arbeit an der Baustelle, fertiger Bau. Fußpunkt ist die Mitte auf der Gehlinie.
import { hex, klemme, mix, mix3, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { ballen, bild, ERDE, krumen, leer, LEHM, type Krume } from './common';

const HOLZ = hex('#8a6843'), HOLZ_H = hex('#d0aa74'), HALM = hex('#66803f');

interface Teil { x: number; w: number; r: number; hoch: number; ab: number; a: number }

/** Staubwalze: Ballen wandern vom Ort nach außen, wachsen, steigen und vergehen. `t` 0..1. */
function walze(e: Ebenen, f: number, teile: Teil[], t: number, weit: number, seed: number): void {
  teile.forEach((k, i) => {
    const u = klemme((t - k.ab) / (1 - k.ab));
    if (u <= 0 || u >= 1) return;
    const lauf = 1 - (1 - u) ** 2.8, r = k.r * (0.6 + 0.75 * lauf), x = k.x + k.w * weit * lauf, y = -r * 0.42 - k.hoch * lauf;
    ballen(e, f, { x, y, r, a: k.a * Math.min(1, 0.25 + u * 9) * (1 - u ** 1.5) ** 1.4, seed: seed + i * 3, dreh: Math.sign(k.w || 1) * lauf * 1.5 + i, platt: 0.72 });
  });
}

/** Krumen aus dem Boden: Erde, dazwischen Halme. */
function auswurf(n: number, breit: number, kraft: number, seed: number): Krume[] {
  const z = zufall(seed);
  return Array.from({ length: n }, () => {
    const a = z(), b = z(), c = z(), d = z(), halm = d < 0.25;
    return { x: (a - 0.5) * breit, y: -1, vx: (a - 0.5) * 2 * kraft * (0.4 + 0.6 * b), vy: -kraft * (0.7 + 0.8 * c), g: halm ? 1.1 : 0.8 + 1.3 * b * b, c: halm ? HALM : mix3(ERDE, LEHM, c), lang: halm ? 2.6 : 1.2 };
  });
}

const sturzteile = ((): Teil[] => {
  const z = zufall(31);
  return Array.from({ length: 14 }, (_v, i) => {
    const w = (i / 13) * 2 - 1;
    return { x: w * 9, w: w * (0.65 + 0.35 * z()), r: 8.5 + 5 * z() * (1 - Math.abs(w) * 0.4), hoch: 9 * (1 - Math.abs(w)) * (0.5 + z()), ab: 0.12 * z() + 0.05 * Math.abs(w), a: 0.78 + 0.2 * z() };
  });
})();

function sturz(i: number, n: number): Ebenen {
  const e = leer([-56, 56], -42, 1), t = (i + 0.4) / n, s = (t * n) / 20;
  walze(e, 1, sturzteile, t, 34, 60);
  krumen(e, 1, auswurf(13, 26, 105, 8), s, n / 20);
  return e;
}

/** Späne und Sägemehl fallen vom Gerüst, unten wölkt der Staub. */
const spaene = ((): Krume[] => {
  const z = zufall(77);
  return Array.from({ length: 16 }, () => {
    const a = z(), b = z(), c = z(), k: RGB = mix3(HOLZ, HOLZ_H, c);
    return { x: (a - 0.5) * 92, y: -18 - 40 * b, vx: (z() - 0.5) * 70, vy: -20 - 60 * c, g: 0.9 + 0.8 * b, c: k, lang: 1.8 + 1.6 * c };
  });
})();
const bauteile = ((): Teil[] => {
  const z = zufall(12);
  return Array.from({ length: 18 }, (_v, i) => {
    const w = (i / 17) * 2 - 1;
    return { x: w * 42, w: w * 0.5 + (z() - 0.5) * 0.3, r: 11 + 7 * z(), hoch: 14 + 20 * z(), ab: 0.24 * z(), a: 0.66 + 0.24 * z() };
  });
})();

function baustelle(i: number, n: number): Ebenen {
  const e = leer([-90, 90], -76, 0.85), t = (i + 0.4) / n;
  walze(e, 0.85, bauteile, t, 24, 130);
  krumen(e, 0.85, spaene, (t * n) / 15, n / 15);
  return e;
}

/** Fertiger Bau: Der Staub rollt unter der Wand hervor nach beiden Seiten und steht außen am höchsten. */
const fertigteile = ((): Teil[] => {
  const z = zufall(44);
  return Array.from({ length: 32 }, (_v, i) => {
    const s = i % 2 ? 1 : -1, q = klemme((i >> 1) / 15 + (z() - 0.5) * 0.2), g = z(), mitte = 1 - q;
    return { x: s * mix(2, 54, q), w: s * (0.12 + 0.88 * q) * (0.6 + 0.5 * z()), r: (11 + 9 * q) * (0.6 + 0.95 * g), hoch: (8 + 30 * z() ** 1.4) * (0.7 + 0.5 * mitte), ab: 0.15 * z(), a: 0.95 - 0.34 * g };
  });
})();

function fertig(i: number, n: number): Ebenen {
  const f = 0.75, e = leer([-170, 170], -112, f), t = (i + 0.4) / n;
  walze(e, f, fertigteile, t, 68, 210);
  krumen(e, f, auswurf(30, 120, 165, 21), (t * n) / 15, n / 15);
  return e;
}

export const staubstuecke: Stueck[] = [
  bild('sturz', { idle: { frames: 12, fps: 20, male: sturz } }),
  bild('baustaub', { idle: { frames: 13, fps: 15, male: baustelle } }, 0.85),
  bild('baufertig', { idle: { frames: 17, fps: 15, male: fertig } }, 0.75),
];
