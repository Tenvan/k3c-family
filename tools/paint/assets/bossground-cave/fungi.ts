// Riesenpilze mit fahlem Licht: Die Lamellen leuchten, der Schein liegt auf Stielen und Steinen ringsum.
import { fbm, glatt, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type RGB } from '../../core';
import { Bau } from '../shared/build/sheet';
import { lage } from '../things/common';
import { brocken } from '../things/rock';
import { kalk } from './karst';

const HUT = hex('#6f9c92'), HUT_D = hex('#2b4a4c'), HUT_H = hex('#c9e6d4'), STIEL = hex('#c7cdb8'), STIEL_D = hex('#6d7a70');
const LICHT: RGB = [0.55, 1, 0.82];

/** Pilz: Fuß, Höhe, halbe Hutbreite, Neigung. */
type Pilz = readonly [x: number, y: number, h: number, r: number, w: number, seed: number];

function pilz(b: Bau, [x, y, h, r, w, seed]: Pilz): void {
  const l = lage(x, y, w), d = r * 0.17, H = -h, schein = (k: number) => (X: number, Y: number): RGB => {
    const n = k * (0.7 + 0.5 * Math.abs(Math.sin(((X - x) / r) * 21))) * (0.8 + 0.4 * fbm(X / 6, Y / 6, 2, seed));
    return [LICHT[0] * n, LICHT[1] * n, LICHT[2] * n];
  };
  b.form(glied(l.gl([[0, 6, d * 1.7], [r * 0.1, H * 0.4, d], [0, H * 0.94, d * 1.1]])), { f: (X, Y) => mix3(STIEL, STIEL_D, klemme(fbm(X / 2.4, Y / 26, 3, seed) * 1.5 - 0.3)), rund: d, ao: 0.55, aoR: 6, win: w + 1.57 });
  b.leuchte((_X, Y) => { const k = 0.34 * glatt(y - h * 0.35, y - h * 0.95, Y); return [LICHT[0] * k, LICHT[1] * k, LICHT[2] * k]; });
  b.form(kurve(l.pt([[-d * 1.8, H * 0.8], [0, H * 0.77], [d * 1.9, H * 0.8], [d * 1.1, H * 0.86], [-d * 1.1, H * 0.86]])), { f: STIEL, rund: 3, ao: 0.5, aoR: 3 });
  b.form(kurve(l.pt([[-r, H, 1], [-r * 0.5, H + r * 0.2], [0, H + r * 0.25], [r * 0.5, H + r * 0.2], [r, H, 1], [0, H - r * 0.2]])), { f: hex('#9fd8c4'), rund: 4, flach: 0.3, ao: 0.6, aoR: r * 0.3 }).leuchte(schein(0.95));
  b.form(kurve(l.pt([[-r * 1.05, H + 2, 1], [-r * 0.9, H - r * 0.42], [-r * 0.2, H - r * 0.78], [r * 0.55, H - r * 0.62], [r * 1.05, H + 2, 1], [r * 0.45, H - r * 0.03], [-r * 0.45, H - r * 0.03]])), {
    f: (X, Y) => { const n = fbm(X / (r * 0.22) + seed, Y / (r * 0.18), 3, seed) - 0.5, t = klemme((y + H - Y) / (r * 0.75)); return mix3(mix3(HUT_D, HUT, klemme(t * 2 + n)), HUT_H, klemme((t - 0.5) * 1.2 + n * 0.9)); }, rund: r * 0.4, ao: 0, glanz: 0.55, win: w,
  }).leuchte((X, Y) => { const k = 0.16 * glatt(y + H - r * 0.4, y + H, Y) * (0.6 + 0.8 * fbm(X / 8, Y / 8, 2, seed)); return [LICHT[0] * k, LICHT[1] * k, LICHT[2] * k]; });
  const hut = b.letzte;
  for (let i = 0; i < 9; i++) {
    const u = hash2(i, seed) * 1.5 - 0.75, s = r * (0.05 + 0.07 * hash2(i, seed + 1)), [X, Y] = l.p(u * r, H - r * (0.6 - 0.5 * u * u) * (0.35 + 0.6 * hash2(i, seed + 2)));
    b.form(kurve([[X - s * 1.3, Y], [X, Y - s * 0.8], [X + s * 1.3, Y], [X, Y + s * 0.8]]), { f: HUT_H, rund: 2, ao: 0.2, aoR: 1.5 }).leuchte([LICHT[0] * 0.3, LICHT[1] * 0.3, LICHT[2] * 0.3]);
  }
  b.letzte = hut;
  b.licht(...l.p(0, H + r * 0.3), r * 2.6, 0.55, undefined, LICHT);
}

const PILZE: Pilz[] = [[-22, 4, 208, 66, -0.06, 1], [52, 5, 146, 52, 0.12, 2], [-78, 6, 112, 42, -0.2, 3], [92, 7, 72, 30, 0.28, 4], [10, 8, 78, 33, 0.03, 5], [-46, 9, 46, 21, -0.16, 6], [-108, 9, 40, 18, -0.3, 7], [38, 10, 36, 17, 0.14, 8]];

export function pilze(): Ebenen {
  const b = new Bau(290, 290, 16);
  for (const [x, w, h, s] of [[-70, 74, 34, 1], [64, 82, 38, 2], [0, 90, 28, 3]]) brocken(b, { x, y: 9, b: w, h, n: 14, seed: 810 + s, f: kalk(810 + s, 0.8) });
  for (const p of PILZE) pilz(b, p);
  return b.fertig();
}
