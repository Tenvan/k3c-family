// Wolkenbänke, Art „wolke“: aus runden Ballen gerechnet, am Rand ausgefranst und mit Pinselstrichen überzogen, die der Wölbung folgen.
import { fbm, glatt, klemme, rausch, zufall, type Ebenen, type Stueck } from '../../core';
import { ruhend } from './common';
import { pm, Tonbild } from './toneImage';

/** Halbe Breite und Höhe der Bank, Zahl der Ballen, Grundton und wie zerrissen sie ist (0 geschlossen, 1 Fetzen). */
interface Bank { b: number; h: number; ballen: number; seed: number; ton: number; riss: number }

/** Ein Ballen: Mitte und Halbmesser. */
type Ballen = [number, number, number, number];

/** Ballen über die Bank verteilt: in der Mitte hoch, zu den Enden flach, unten auf einer Linie. */
function haufen(q: Bank, cx: number, cy: number): Ballen[] {
  const r = zufall(q.seed), o: Ballen[] = [];
  for (let i = 0; i < q.ballen; i++) {
    const t = r() * 2 - 1, hoch = (1 - Math.abs(t) ** 1.7) * (0.55 + 0.75 * rausch(t * 2.4 + 9, q.seed, q.seed));
    if (rausch(t * 5 + 3, q.seed + 2, q.seed) < q.riss * 0.62) continue;
    const ra = q.h * (0.16 + 0.34 * r()) * (0.35 + hoch);
    o.push([cx + t * q.b, cy - r() * q.h * hoch * 0.9, ra * (1.5 + r() * 1.1), ra]);
  }
  return o;
}

/** Dicke der Wolke an jedem Punkt; verwirbelte Koordinaten geben den zausigen Rand. */
function dicke(q: Bank, w: number, h: number, alle: Ballen[]): Float32Array {
  const f = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + (fbm(x / 60, y / 30, 3, q.seed) - 0.5) * 46 + (rausch(x / 11, y / 9, 5) - 0.5) * 9;
    const Y = y + (fbm(x / 46, y / 22, 3, q.seed + 4) - 0.5) * 26 + (rausch(x / 9, y / 8, 6) - 0.5) * 6;
    let s = 0;
    for (const [bx, by, rx, ry] of alle) {
      const dx = (X - bx) / rx, dy = (Y - by) / ry, e = 1 - dx * dx - dy * dy * (Y > by ? 2.2 : 1);
      if (e <= 0) continue;
      const v = Math.sqrt(e) * ry;
      s = s > v ? s + v * 0.12 : v + s * 0.12;
    }
    f[y * w + x] = s;
  }
  return f;
}

function wolke(q: Bank): Ebenen {
  const w = Math.ceil(q.b * 2.5 + 80), h = Math.ceil(q.h * 2.3 + 60), cy = q.h * 1.6 + 30, f = dicke(q, w, h, haufen(q, w / 2, cy)), b = new Tonbild(w, h);
  b.fuelle((x, y) => {
    const i = y * w + x, s = f[i];
    if (s <= 0 || x < 1 || y < 1 || x > w - 2 || y > h - 2) return null;
    const gx = f[i - 1] - f[i + 1], gy = f[i - w] - f[i + w], n = 1 / Math.sqrt(gx * gx + gy * gy + 1.1);
    const ton = 0.3 + q.ton - klemme(s / (q.h * 0.42)) * 0.2 + (fbm(x / 26, y / 14, 3, 8) - 0.5) * 0.22;
    return [klemme(ton), pm(gx * n), pm(gy * n), glatt(0, 7 + q.h * 0.08, s)];
  });
  const winkel = (x: number, y: number) => {
    const i = klemme(Math.floor(y), 2, h - 3) * w + klemme(Math.floor(x), 2, w - 3), gx = f[i + 2] - f[i - 2], gy = f[i + 2 * w] - f[i - 2 * w];
    return Math.hypot(gx, gy) < 0.4 ? 0 : Math.atan2(gx, -gy);
  };
  b.uebermale({ abstand: 6, l: 15, b: 3.6, winkel, dreh: 0.4, seed: q.seed, deck: 0.66, ton: 0.2, kr: 0.9, var: 0.38 });
  b.uebermale({ abstand: 5, l: 9, b: 1.7, winkel, dreh: 0.6, seed: q.seed + 1, deck: 0.52, ton: 0.28, kr: 0.9, var: 0.42 });
  return { farbe: b.ebene(), fx: w / 2, fy: h / 2 };
}

const BAENKE: Bank[] = [
  { b: 500, h: 130, ballen: 72, seed: 11, ton: -0.05, riss: 0 }, { b: 430, h: 112, ballen: 60, seed: 12, ton: -0.03, riss: 0.1 },
  { b: 430, h: 48, ballen: 60, seed: 14, ton: 0, riss: 0.15 }, { b: 380, h: 58, ballen: 54, seed: 15, ton: 0, riss: 0.1 },
  { b: 290, h: 34, ballen: 44, seed: 26, ton: 0.06, riss: 0.5 }, { b: 260, h: 40, ballen: 40, seed: 17, ton: 0.03, riss: 0.6 },
];

/** Dünne Schleier, die sich vor die tief stehende Sonne legen: [x, y, halbe Länge, halbe Breite, Grundton, Deckkraft]. */
const SCHLEIER: [number, number, number, number, number, number][] = [[-28, 12, 62, 3.4, 0.16, 0.85], [12, 17, 88, 4.6, 0.08, 0.9], [50, 11, 44, 2.6, 0.26, 0.8], [-14, 23, 70, 3, 0.28, 0.8],
  [68, 21, 60, 2.6, 0.21, 0.7], [-70, 19, 50, 2, 0.26, 0.6], [12, -11, 34, 1.5, 0.41, 0.5], [-104, 9, 40, 1.6, 0.2, 0.5], [120, 15, 46, 1.8, 0.22, 0.5]];

function schleier(): Ebenen {
  const b = new Tonbild(400, 90), mx = 200, my = 40;
  SCHLEIER.forEach(([x, y, l, breit, ton, deck], i) => b.strich(mx + x, my + y, -0.03, l, breit, [ton, 0.5, pm(-0.2)], deck, i * 13 + 5, { form: 1, kr: 0.3, var: 0.3 }));
  return { farbe: b.ebene(), fx: mx, fy: my };
}

export const wolken: Stueck[] = [...BAENKE.map((q, i) => ruhend(`wolke-${i + 1}`, () => wolke(q))), ruhend('wolke-schleier', schleier)];
