// Wolken der eigenen Welten, Art „wolke“: Ballen wie im Wald, dazu lang gezogene Federn. `zug` streckt die Bank, `feder` zieht Fäden aus ihr.
import { fbm, glatt, klemme, rausch, zufall, type Ebenen } from '../../../core';
import { pm, Tonbild } from '../../landscape/toneImage';

/** Halbe Breite und Höhe, Ballen, Grundton, Zerrissenheit 0..1, Streckung in x und Zahl der Federstriche. */
export interface Bank { b: number; h: number; ballen: number; seed: number; ton: number; riss: number; zug?: number; feder?: number; flach?: number }
type Ballen = [number, number, number, number];

function haufen(q: Bank, cx: number, cy: number): Ballen[] {
  const r = zufall(q.seed), o: Ballen[] = [], zug = q.zug ?? 1;
  for (let i = 0; i < q.ballen; i++) {
    const t = r() * 2 - 1, hoch = (1 - Math.abs(t) ** 1.7) * (0.55 + 0.75 * rausch(t * 2.4 + 9, q.seed, q.seed));
    if (rausch(t * 5 + 3, q.seed + 2, q.seed) < q.riss * 0.62) continue;
    const ra = q.h * (0.16 + 0.34 * r()) * (0.35 + hoch);
    o.push([cx + t * q.b, cy - r() * q.h * hoch * 0.9, ra * (1.5 + r() * 1.1) * zug, ra]);
  }
  return o;
}

/** Dicke der Bank an jedem Punkt; verwirbelte Koordinaten geben den zausigen Rand. */
function dicke(q: Bank, w: number, h: number, alle: Ballen[]): Float32Array {
  const f = new Float32Array(w * h), zug = q.zug ?? 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + (fbm(x / (60 * zug), y / 30, 3, q.seed) - 0.5) * 46 * zug, Y = y + (fbm(x / (46 * zug), y / 22, 3, q.seed + 4) - 0.5) * 26 + (rausch(x / (9 * zug), y / 8, 6) - 0.5) * 6;
    let s = 0;
    for (const [bx, by, rx, ry] of alle) {
      const dx = (X - bx) / rx, dy = (Y - by) / ry, e = 1 - dx * dx - dy * dy * (Y > by ? (q.flach ?? 2.2) : 1);
      if (e <= 0) continue;
      const v = Math.sqrt(e) * ry;
      s = s > v ? s + v * 0.12 : v + s * 0.12;
    }
    f[y * w + x] = s;
  }
  return f;
}

/** Lange, dünne Federn, die an der Bank entlangziehen. */
function federn(b: Tonbild, q: Bank, cy: number): void {
  const r = zufall(q.seed + 50);
  for (let i = 0; i < (q.feder ?? 0); i++) {
    const u = r() * 2 - 1, v = r() * 2 - 1, l = 40 + r() * 130, x = b.w / 2 + u * q.b * 0.94, y = cy - q.h * 0.3 + v * q.h * 0.8;
    b.strich(x, y, -0.05 + (r() - 0.5) * 0.12, l, 1.4 + r() * 4.2, [0.24 + r() * 0.2 + q.ton, pm((r() - 0.5) * 0.4), pm(-0.25 - r() * 0.3)], (0.25 + r() * 0.5) * (1 - u * u * 0.6), i, { form: 1, kr: 0.25, var: 0.3 });
  }
}

export function wolke(q: Bank): Ebenen {
  const w = Math.ceil(q.b * 2.5 + 80), h = Math.ceil(q.h * 2.3 + 60), cy = q.h * 1.6 + 30, f = dicke(q, w, h, haufen(q, w / 2, cy)), b = new Tonbild(w, h);
  federn(b, q, cy);
  b.fuelle((x, y) => {
    const i = y * w + x, s = f[i], a = b.ton.d[i * 4 + 3];
    if (s <= 0 || x < 1 || y < 1 || x > w - 2 || y > h - 2) return a > 0 ? [b.ton.d[i * 4] / a, b.rest.d[i * 4 + 1] / a, b.rest.d[i * 4 + 2] / a, a] : null;
    const gx = f[i - 1] - f[i + 1], gy = f[i - w] - f[i + w], n = 1 / Math.sqrt(gx * gx + gy * gy + 1.1), ton = 0.3 + q.ton - klemme(s / (q.h * 0.42)) * 0.2 + (fbm(x / 26, y / 14, 3, 8) - 0.5) * 0.22;
    return [klemme(ton), pm(gx * n), pm(gy * n), Math.max(a, glatt(0, 7 + q.h * 0.08, s))];
  });
  const winkel = (x: number, y: number) => {
    const i = klemme(Math.floor(y), 2, h - 3) * w + klemme(Math.floor(x), 2, w - 3), gx = f[i + 2] - f[i - 2], gy = f[i + 2 * w] - f[i - 2 * w];
    // An dünnen Enden stünden die Striche sonst quer und sähen aus wie Gekritzel
    return Math.hypot(gx, gy) < 0.4 ? 0 : Math.atan2(gx, -gy) * glatt(3, 9, f[i]);
  };
  b.uebermale({ abstand: 6, l: 15, b: 3.4, winkel, dreh: 0.4, seed: q.seed, deck: 0.62, ton: 0.2, kr: 0.9, var: 0.38 });
  b.uebermale({ abstand: 5, l: 9, b: 1.7, winkel, dreh: 0.6, seed: q.seed + 1, deck: 0.5, ton: 0.28, kr: 0.9, var: 0.42 });
  return { farbe: b.ebene(), fx: w / 2, fy: h / 2 };
}

/** Dünne Schleier vor der tief stehenden Sonne: `n` Striche, `weit` halbe Breite. */
export function schleier(n: number, seed: number, dick = 3): Ebenen {
  const b = new Tonbild(400, 90), r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1;
    b.strich(200 + u * 110, 40 + (r() - 0.35) * 34, -0.03, 40 + r() * 50, dick * (0.5 + r()), [0.08 + r() * 0.3, 0.5, pm(-0.2)], 0.5 + r() * 0.4, i * 13 + 5, { form: 1, kr: 0.3, var: 0.3 });
  }
  return { farbe: b.ebene(), fx: 200, fy: 40 };
}
