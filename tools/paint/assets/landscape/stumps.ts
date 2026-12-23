// Baumstumpf eines gefällten Baums, Art „stamm“: Rinde mit Wurzeln, helle Schnittfläche mit Jahresringen und ein Bruchkamm hinten.
import { fbm, glatt, klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { holz, rohr, type Knoten } from './bark';
import { ruhend } from './common';
import { pm, Tonbild } from './toneImage';

/** Durchmesser und Höhe des Stumpfs, Schräge des Schnitts, Moos 0..1. */
interface Stumpf { b: number; h: number; schraeg: number; moos: number; seed: number }

/** Schnittfläche: Ringe um den Kern, dunkler Rindenrand, Risse vom Kern nach außen. */
function schnitt(b: Tonbild, q: Stumpf, fx: number, oben: (x: number) => number): void {
  const rx = q.b / 2, ry = q.b * 0.19;
  for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) {
    const u = i / rx, v = j / ry, d = Math.hypot(u, v), w = Math.atan2(v, u);
    if (d > 1.04) continue;
    const ring = Math.sin((Math.hypot(u + 0.14, v + 0.1) + (fbm(Math.cos(w) + 4, Math.sin(w) + 4, 2, q.seed) - 0.5) * 0.2) * q.b * 0.62), riss = glatt(0.06, 0, Math.abs(Math.sin(w * 1.5 + q.seed) * d)) * glatt(0.1, 0.5, d);
    const ton = 0.6 + ring * 0.06 - (d > 0.9 ? 0.36 : 0) - riss * 0.2 + (fbm((fx + i) / 6, j / 2, 2, 5) - 0.5) * 0.12 + v * 0.05;
    b.punkt(fx + i, oben(fx + i) + j, [klemme(ton), 0.5, 0], klemme((1.04 - d) * rx * 0.6));
  }
}

function stumpf(q: Stumpf): Ebenen {
  const w = Math.ceil(q.b * 3.4), h = Math.ceil(q.h + q.b * 0.5) + 40, b = new Tonbild(w, h), r = zufall(q.seed), fx = w / 2, fy = h - 14;
  const oben = (x: number) => fy - q.h + ((x - fx) / q.b) * q.schraeg, halb = (y: number) => (q.b / 2) * (1 + 0.55 * Math.exp(-(fy - y) / (q.b * 0.2)));
  for (let i = 0; i < 7; i++) {
    const s = i % 2 ? 1 : -1, l = q.b * (0.24 + r() * 0.34), p: Knoten[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      p.push([fx + s * (q.b * 0.36 + l * t), fy + 2 - q.b * 0.22 * (1 - t) ** 2 + Math.sin(t * 5 + i) * 1.6 + t * 4 * r(), q.b * 0.11 * (1 - t) ** 0.7 + 0.6]);
    }
    rohr(b, p, 0.2, q.seed + i, holz(q.moos));
  }
  for (let y = Math.floor(fy - q.h - Math.abs(q.schraeg)); y < fy + 3; y++) for (let x = Math.floor(fx - halb(fy) - 1); x <= fx + halb(fy) + 1; x++) {
    const v = (x + 0.5 - fx) / halb(y), a = klemme((1 - Math.abs(v)) * halb(y) + 0.5);
    if (a <= 0 || y < oben(x)) continue;
    const asin = Math.asin(klemme(v, -1, 1)), riss = Math.abs(fbm(asin * 5 + (fbm(y / 30, asin * 2, 3, q.seed) - 0.5) * 2, y / 50, 3, q.seed + 3) - 0.5) * 2, fein = fbm(asin * 15, y / 12, 2, q.seed + 5);
    b.punkt(x, y, [klemme(0.24 + (fein - 0.5) * 0.24 - (1 - glatt(0.02, 0.24, riss)) * 0.24), pm(klemme(v + (fein - 0.5) * 0.3, -1, 1)), 0], a);
  }
  b.uebermale({ abstand: 4, l: 9, b: 1.8, winkel: () => 1.57, dreh: 0.24, seed: q.seed, deck: 0.6, ton: 0.16, var: 0.2, sperre: true });
  // Bruchkamm: Splitter dort, wo der Stamm zuletzt gerissen ist
  for (let i = 0; i < 9; i++) {
    const x = fx + (r() - 0.35) * q.b * 0.6, y = oben(x) - q.b * 0.1;
    b.zug([[x, y + 3, 1.5], [x + (r() - 0.5) * 3, y - 3 - r() * 8, 0.3]], (t) => [0.4 + 0.22 * t, 0.5, 0]);
  }
  schnitt(b, q, fx, oben);
  for (let i = 0; i < q.b * 14 * q.moos; i++) {
    const y = fy - r() ** 1.4 * q.h, v = r() * 1.8 - 0.9, x = fx + v * halb(y) * 0.96, fleck = fbm(x / 16, y / 20, 3, q.seed + 8);
    if (fleck > 0.5 && y > oben(x) + q.b * 0.12) b.strich(x, y, 1.1 + r() * 0.95, 1.6 + r() * 2.2, 0.8 + r() * 0.6, [0.08 + r() * 0.24, pm(v), 1], 0.5, i, { form: 2, sperre: true });
  }
  return { farbe: b.ebene(), fx, fy };
}

const STUEMPFE: Stumpf[] = [{ b: 56, h: 30, schraeg: 5, moos: 0.8, seed: 411 }, { b: 34, h: 24, schraeg: -4, moos: 0.4, seed: 412 }];

export const stuempfe: Stueck[] = STUEMPFE.map((q, i) => ruhend(`baumstumpf-${i + 1}`, () => stumpf(q)));
