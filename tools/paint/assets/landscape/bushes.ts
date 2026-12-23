// Büsche und Farne, Art „laub“: Fuß auf der Gehlinie, Blätter wachsen nach oben und außen.
import { klemme, zufall, type Ebenen, type Stueck } from '../../core';
import type { Knoten } from './bark';
import { ruhend } from './common';
import { ballen, zweig } from './foliage';
import { pm, Tonbild } from './toneImage';

/** Breite und Höhe, Blattgröße, Helligkeit; `kuppen` = Zahl der Laubhügel. */
interface Busch { b: number; h: number; blatt: number; hell: number; kuppen: number; seed: number }

const RAND = 40;

export function busch(q: Busch): Ebenen {
  const w = Math.ceil(q.b * 1.5) + RAND * 2, h = Math.ceil(q.h * 1.4) + RAND + 24, b = new Tonbild(w, h), r = zufall(q.seed), fx = w / 2, fy = h - 24;
  const kuppen = Array.from({ length: q.kuppen }, (_v, i) => {
    const t = ((i + 0.5 + (r() - 0.5) * 0.5) / q.kuppen) * 2 - 1, s = q.h * (0.46 + 0.26 * r()) * (1 - t * t * 0.45);
    return { x: fx + t * q.b * 0.5, y: fy - s * 0.62, s, tiefe: r() };
  });
  for (const k of kuppen) for (let i = 0; i < 2; i++) zweig(b, k.x + (r() - 0.5) * k.s, k.y - k.s * 0.3, -Math.PI / 2 + (r() - 0.5) * 1.5, k.s * (0.8 + r() * 0.5), q.blatt * 1.15, q.seed + Math.floor(k.x) + i);
  for (const k of kuppen.sort((p, s) => p.tiefe - s.tiefe)) {
    const rx = (q.b / q.kuppen) * 1.2, n = Math.round((rx * k.s * 0.42 * 16) / q.blatt ** 2);
    ballen(b, [k.x, k.y + k.s * 0.1, rx, k.s], n, q.blatt, q.seed + Math.floor(k.x), { hell: q.hell, haengt: -0.5, tiefen: 0.4, bis: fy + 4 });
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Ein Wedel: Mittelrippe im Bogen, daran schmale Fiedern mit Luft dazwischen, zur Spitze kürzer. `hell` hebt vordere Wedel ab. */
function wedel(b: Tonbild, x: number, y: number, neig: number, l: number, hell: number, r: () => number): void {
  const n = Math.max(11, Math.round(l / 3.7)), rippe: Knoten[] = [], s = Math.sign(neig) || 1;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    rippe.push([x + neig * l * 0.95 * t, y - l * (t * 0.95 - t * t * (0.25 + 0.55 * Math.abs(neig))), 1 - 0.6 * t]);
  }
  b.zug(rippe, (t) => [0.1 + 0.1 * t + hell, 0.5, pm(-0.2)]);
  for (let k = 2; k <= n; k++) {
    const t = k / n, [px, py] = rippe[k], win = Math.atan2(py - rippe[k - 1][1], px - rippe[k - 1][0]), lang = l * 0.24 * Math.sin(Math.PI * (0.12 + t * 0.86));
    for (const e of [-1, 1]) {
      const oben = e * s < 0, v = win + e * (0.95 + r() * 0.2), ton = 0.08 + t * 0.2 + (oben ? 0.08 : 0) + r() * 0.1 + hell;
      b.strich(px + Math.cos(v) * lang * 0.6, py + Math.sin(v) * lang * 0.6, v, lang * 0.62 + 0.6, Math.max(0.7, lang * 0.11), [klemme(ton), pm(s * 0.35 * t), pm(oben ? -0.5 : 0.15)], 0.95, k, { form: 1 });
    }
  }
}

/** Farn: Wedel fächern vom Fuß aus, hinten dunkel und steil, vorn heller und flacher. */
function farn(hoehe: number, zahl: number, seed: number): Ebenen {
  const w = Math.ceil(hoehe * 2.9) + 20, h = Math.ceil(hoehe * 1.2) + 24, b = new Tonbild(w, h), r = zufall(seed), fx = w / 2, fy = h - 10;
  for (let i = 0; i < zahl; i++) {
    const vorn = i / (zahl - 1), seite = (i % 2 ? 1 : -1) * (0.16 + 0.86 * ((i * 0.618) % 1)) * (0.9 + r() * 0.2);
    wedel(b, fx + seite * 4, fy, seite, hoehe * (1.12 - 0.3 * vorn) * (0.85 + r() * 0.25), vorn * 0.1 - 0.03, r);
  }
  return { farbe: b.ebene(), fx, fy };
}

const BUESCHE: Busch[] = [
  { b: 52, h: 26, blatt: 3.8, hell: 0.95, kuppen: 3, seed: 71 }, { b: 84, h: 34, blatt: 4, hell: 0.9, kuppen: 5, seed: 72 }, { b: 118, h: 42, blatt: 4.4, hell: 0.95, kuppen: 6, seed: 77 },
  { b: 68, h: 46, blatt: 4.2, hell: 1, kuppen: 4, seed: 83 }, { b: 150, h: 38, blatt: 4.2, hell: 0.88, kuppen: 8, seed: 91 },
];

export const buesche: Stueck[] = [
  ...BUESCHE.map((q, i) => ruhend(`busch-${i + 1}`, () => busch(q))),
  ...([[52, 9, 112], [38, 8, 268], [66, 11, 462]] as const).map(([h, n, seed], i) => ruhend(`farn-${i + 1}`, () => farn(h, n, seed))),
];
