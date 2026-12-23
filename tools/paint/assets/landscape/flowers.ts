// Blumen und Beeren. Blüten und Früchte brauchen eigene Farben: Sie liegen als zweites Bild (Art „farbe“) mit demselben Fußpunkt
// über dem Grün (Art „gras“ oder „laub“).
import { Bild, glatt, heller, hex, klemme, mix3, strich, zufall, type Ebenen, type RGB } from '../../core';
import { busch } from './bushes';
import { GEH } from './common';
import { Tonbild } from './toneImage';

const W = 900;
const OBEN = 580;
const H = 78;

/** Blume: Fuß, Höhe des Stängels, Neigung, Sorte, Größe (hinten kleiner). */
interface Blume { x: number; y: number; h: number; neig: number; sorte: number; s: number }
/** Sorten: Blütenfarbe, Mitte, Zahl der Blütenblätter (0 = Glöckchen), Größe. */
const SORTEN: { f: RGB; mitte: RGB; blatt: number; gross: number }[] = [
  { f: hex('#e6decb'), mitte: hex('#e0a83a'), blatt: 9, gross: 1 }, { f: hex('#dcb04a'), mitte: hex('#b8782a'), blatt: 5, gross: 0.8 },
  { f: hex('#7684be'), mitte: hex('#4d5ba0'), blatt: 0, gross: 0.9 }, { f: hex('#b04a3c'), mitte: hex('#3a2226'), blatt: 4, gross: 1.15 },
];

/** Blumen in Nestern, zu den Enden des Streifens hin dünner; hinten zuerst. */
function blumen(): Blume[] {
  const r = zufall(515), nester = Array.from({ length: 15 }, () => ({ x: W * (0.1 + 0.8 * r()), t: r(), sorte: Math.min(3, Math.floor(r() * 3.25)), b: 20 + r() * 52 })), o: Blume[] = [];
  for (let i = 0; i < 430; i++) {
    const n = nester[Math.floor(r() * nester.length)], x = n.x + (r() + r() + r() - 1.5) * n.b * 1.3, t = klemme(n.t + (r() - 0.5) * 0.5), y = 18 + t * 40;
    if (r() > glatt(0, 150, x) * glatt(W, W - 150, x)) continue;
    o.push({ x, y, h: (7 + r() * 9) * (0.6 + 0.6 * t), neig: (r() - 0.5) * 7, sorte: r() < 0.86 ? n.sorte : Math.floor(r() * 3), s: (0.9 + r() ** 2 * 1.5) * (0.7 + 0.6 * t) });
  }
  return o.sort((a, b) => a.y - b.y);
}

/** Stängel, Blätter und höheres Gras der Blumenwiese. */
export function blumengruen(): Ebenen {
  const b = new Tonbild(W, H, false, true), r = zufall(516);
  for (const f of blumen()) {
    for (let k = 0; k < 3; k++) {
      const s = (r() - 0.5) * 8, licht = 0.2 + 0.4 * r();
      b.halm(f.x + s, f.y + 1, f.h * (0.4 + r() * 0.5), s * 0.8, 0.8 + r() * 0.4, (t) => [0.05 + 0.06 * t, licht * (0.4 + 0.8 * t), 0], 0.95);
    }
    b.halm(f.x, f.y, f.h, f.neig, 0.65, (t) => [0.07, 0.24 + 0.2 * t, 0]);
  }
  return { farbe: b.ebene(), fx: W / 2, fy: GEH - OBEN };
}

/** Eine Blüte von schräg oben: flache Blätter um die Mitte, das vordere Blatt heller. */
function bluete(b: Bild, x: number, y: number, s: number, sorte: number, seed: number): void {
  const { f, mitte, blatt, gross } = SORTEN[sorte], g = s * gross, r = zufall(seed);
  for (let k = 0; k < blatt; k++) {
    const w = (k / blatt) * 6.283 + r() * 0.4, dx = Math.cos(w), dy = Math.sin(w) * 0.62;
    strich(b, x + dx * g, y + dy * g, Math.atan2(dy, dx), g * 0.95, Math.max(0.6, (g * 2.4) / blatt), heller(f, 0.82 + 0.18 * (0.5 - dy) + r() * 0.08), 0.95, k, { form: 1, var: 0.08 });
  }
  if (blatt) strich(b, x, y, 0, Math.max(0.7, g * 0.42), Math.max(0.6, g * 0.34), mitte, 0.95, 1, { form: 2, var: 0 });
  else for (let k = 0; k < 3; k++) strich(b, x + (k - 1) * g * 0.7, y + k * g * 0.8 - g * 0.6, 1.4 + (r() - 0.5) * 0.5, g * 0.8, g * 0.5, mix3(f, mitte, k * 0.25), 0.95, k, { form: 2, var: 0.1 });
}

export function blueten(): Ebenen {
  const b = new Bild(W, H);
  blumen().forEach((f, i) => bluete(b, f.x + f.neig, f.y - f.h, f.s, f.sorte, i));
  return { farbe: b, fx: W / 2, fy: GEH - OBEN };
}

const BEERENBUSCH = { b: 96, h: 50, blatt: 4.2, hell: 0.95, kuppen: 5, seed: 95 };

export const beerenbusch = () => busch(BEERENBUSCH);

/** Rote Beeren in kleinen Trauben, nur dort, wo der Busch Laub hat. */
export function beeren(): Ebenen {
  const { farbe: laub, fx, fy } = busch(BEERENBUSCH), b = new Bild(laub.w, laub.h), r = zufall(96), rot = hex('#a8231f'), hell = hex('#f08a5c'), dunkel = hex('#4a0f18');
  for (let i = 0, n = 0; i < 900 && n < 34; i++) {
    const x = r() * laub.w, y = r() * laub.h, k = (Math.floor(y) * laub.w + Math.floor(x)) * 4;
    if (laub.d[k + 3] < 0.95 || y > fy - 8) continue;
    n++;
    for (let q = 0; q < 2 + Math.floor(r() * 3); q++) {
      const bx = x + (r() - 0.5) * 7, by = y + (r() - 0.2) * 6, s = 1.7 + r() * 0.7;
      strich(b, bx, by + 0.4, 0, s, s * 0.95, dunkel, 0.9, q, { form: 2, var: 0 });
      strich(b, bx, by, 0, s * 0.86, s * 0.84, rot, 0.95, q, { form: 2, var: 0.1 });
      strich(b, bx - s * 0.25, by - s * 0.35, 0.5, s * 0.34, s * 0.3, hell, 0.85, q, { form: 2, var: 0 });
    }
  }
  return { farbe: b, fx, fy };
}
