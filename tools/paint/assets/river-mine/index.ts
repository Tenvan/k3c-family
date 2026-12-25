// Fluss der Mine (L501): die abgesoffene Sohle. Lehmufer mit Bruchstein und Rostrand, Gleise, die ins Wasser laufen, Bretterstege und
// eine versunkene Lore. Farben und Ruhe des Wassers stehen unter `river` in `data/painted/mine.json`.
import { fbm, glatt, klemme, mix, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import type { Stelle } from '../cave/limestone';
import type { Werte } from '../landscape/toneImage';
import { EISEN } from '../mine/common';
import { KANTE } from '../mine/floor';
import { laterne } from '../mine/lantern';
import { lore } from '../mine/railway';
import { brocken } from '../mine/rubble';
import { balken, bund, splitter } from '../mine/timber';
import { BREITE, buchten, stuecke as fluss } from '../river/common';
import { maleUfer, ufersteine } from '../river/shore';
import { gesetzt, imWasser, versinkt, type Nass } from '../river/wet';
import { Bau } from '../shared/build/sheet';

const { ruhend, familie } = fluss('mine');
const WASSER = buchten(695, 13, [170, 520, 790, 1180, 1420, 1830, 2070, 2480, 2790, 3010, 3390, 3660], 9, 2741);
/** Ockerwasser: Spiegelbild und Wellen. */
const OCKER: Pick<Nass, 'ton' | 'k' | 'welle'> = { ton: [0.6, 0.46, 0.3], k: 0.85, welle: [0.72, 0.52, 0.27] };

/** Lehm, dazwischen Bruchstein; am Wasser bleibt ein Rand aus Rost, darum dort Erde statt Stein. */
function werte(q: Stelle, tief: number): Werte {
  const hell = klemme(0.42 - 0.7 * q.ny + 0.1 * q.nx), k = mix(1.1, 0.62, tief), stein = 0.2 + 0.8 * glatt(0.42, 0.6, ringfbm(q.x, q.y, BREITE, 90, 40, 3, 2798));
  const rost = glatt(0.5, 0.85, tief + (ringfbm(q.x, 5, BREITE, 22, 1, 3, 9) - 0.5) * 0.35);
  return [klemme(q.ton * 0.55 * k), klemme((q.ton * 0.6 + hell * 0.4 * klemme(q.ao)) * 1.15 * k - 0.05), stein * (1 - 0.8 * rost)];
}

const ufer = (): Ebenen => maleUfer({
  seed: 2796, kante: KANTE, wasser: WASSER, masse: { rund: 13, amp: 38, sx: 110, sy: 24, fac: 0.7, gross: 12 }, malart: { moos: 0, strich: 0.65, fuge: 0.35 }, werte,
  dazu: (R, r) => ufersteine(R, WASSER, r, { abstand: 100, gross: 32, seed: 2800 }),
});

/** Gleis: kommt vom Ufer, sinkt über `lang` Punkte unter die Oberfläche und verliert sich. y = 0 ist die Uferkante. */
interface Gleis { lang: number; seed: number; fehlt: readonly number[]; schief: readonly number[]; biegt: number }
const GLEISE: readonly Gleis[] = [{ lang: 580, seed: 2140, fehlt: [8, 11], schief: [6, 10], biegt: 1 }, { lang: 420, seed: 2340, fehlt: [5, 6], schief: [3, 8], biegt: -1 }];

function gleis(q: Gleis): Ebenen {
  const b = new Bau(q.lang + 80, 30, 150, 2), r = zufall(q.seed), n = Math.round(q.lang / 41);
  const bahn = (t: number) => 10 + 98 * t ** 1.12 + Math.sin(t * 8) * 2 * q.biegt, spur = (t: number) => 11 + 10 * t, P = (t: number, s: number): [number, number] => [(t - 0.5) * q.lang + s * spur(t) * 0.42, bahn(t) + s * spur(t)];
  for (let i = 0; i < q.lang / 6; i++) {
    const [x, y] = P(r() ** 1.4 * 0.5, (r() * 2 - 1) * 1.7);
    brocken(b, x + r() * 10, y, 1.8 + r() * 3.4, q.seed + 300 + i, false, 0.65);
  }
  for (let i = 0; i < n; i++) {
    if (q.fehlt.includes(i)) continue;
    const t = (i + 0.4 + r() * 0.2) / n, weg = q.schief.includes(i) ? 9 : 0, [x0, y0] = P(t, -1.75), [x1, y1] = P(t, 1.95);
    balken(b, [x0 - weg, y0], [x1 + weg, y1], 7 + 4 * t, { seed: q.seed + i, rund: 0.3, hell: 1.3 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
    const u = P(i / 14, s), v = P((i + 1.02) / 14, s), d = 2 + i * 0.09;
    balken(b, [u[0], u[1] + 1.6], [v[0], v[1] + 1.6], d, { farben: EISEN, seed: q.seed + 40 + i + s * 20, hell: 0.6, rund: 0.6 });
    balken(b, [u[0], u[1] - 1.8], [v[0], v[1] - 1.8], d * 0.62, { farben: EISEN, seed: q.seed + 100 + i + s * 20, hell: 1.4, rund: 0.6 });
  }
  return versinkt(b.fertig(), (x) => 52 + (fbm(x / 12, 3, 3, q.seed) - 0.5) * 7, { tief: 58, k: 0.62, ton: [0.72, 0.56, 0.36] });
}

/** Bretterstege: Bohlen auf Pfählen, knapp über dem Wasser. y = 0 ist die Lauffläche. */
interface Steg { breit: number; seed: number; bruch?: boolean; lat?: number }
const STEGE: readonly Steg[] = [{ breit: 330, seed: 2500, bruch: true, lat: 126 }, { breit: 300, seed: 2540, lat: -92 }, { breit: 214, seed: 2580, bruch: true }];

function steg(q: Steg): Ebenen {
  const b = new Bau(q.breit + 80, 60, 56, 3), m = q.breit / 2, r = zufall(q.seed), s = q.seed;
  for (let x = -m + 16, i = 0; x < m; x += 62 + r() * 26, i++) {
    balken(b, [x + 11, 44], [x + 10, -2], 4, { seed: s + i, lk: 0.55 });
    if (i % 2) balken(b, [x, 34], [x + 54, 8], 2.6, { seed: s + 60 + i, lk: 0.6 });
  }
  for (let i = 0; i < 3; i++) balken(b, [-m - 4 + r() * 14, -5 + i * 4.6], [m + 6 - r() * 18, -5 + i * 4.6 + (r() - 0.5) * 2], 2.7, { seed: s + 100 + i, hell: 0.9 + i * 0.08, rund: 0.3 });
  balken(b, [-m, 12], [m, 12 + (r() - 0.5) * 3], 4.2, { seed: s + 110, rund: 0.4, hell: 1.05 });
  for (let x = -m + 6, i = 0; x < m - 2; x += 66 + r() * 22, i++) {
    balken(b, [x, 50], [x + (r() - 0.5) * 4, -13 - r() * 6], 5.4, { seed: s + 130 + i, rund: 0.8 });
    if (r() < 0.5) bund(b, [x, 9], 6, 2, s + 150 + i);
  }
  if (q.bruch) {
    splitter(b, [m - 2, 3], 6, 24, 0.25, { seed: s + 170 });
    balken(b, [m + 2, 8], [m + 32, 46], 3.2, { seed: s + 171 });
  }
  if (q.lat !== undefined) {
    balken(b, [q.lat - 16, 6], [q.lat - 16, -52], 2.7, { seed: s + 180, rund: 0.8 });
    balken(b, [q.lat - 20, -50], [q.lat + 5, -51], 1.9, { seed: s + 181 });
    laterne(b, q.lat, -33, 0.72);
  }
  return imWasser(b.fertig(), { ...OCKER, linie: 32, hoch: 42, wellen: 26, seed: s });
}

/** Lore, umgekippt und halb versunken. */
const LOREN = [{ kipp: 0.24, seed: 2677, tief: -4 }, { kipp: -0.42, seed: 2691, tief: -9 }] as const;
const versunken = (q: (typeof LOREN)[number]): Ebenen => {
  const b = new Bau(170, 100, 40, 3);
  lore(b, 0, 10, 1.05, q.seed, q.kipp);
  return imWasser(b.fertig(), { ...OCKER, linie: q.tief, hoch: 44, wellen: 14, seed: q.seed });
};

/** Eine Familie mit gemeinsamem Fußpunkt auf der Uferkante (Bildzeile 645): Aus einer Streuung gewürfelt, stehen nie zwei Dinge übereinander. */
const SOHLE: readonly (() => Ebenen)[] = [
  ...STEGE.map((q) => () => gesetzt(steg(q), 35)), ...GLEISE.map((q) => () => gleis(q)), ...LOREN.map((q) => () => gesetzt(versunken(q), 107)),
];

export const stuecke: Stueck[] = [ruhend('ufer', ufer, { ring: true }), ...familie('sohle', SOHLE, (male) => male())];
