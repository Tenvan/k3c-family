// Boden der Mine auf denselben Linien: festgefahrene Erde mit Fahrspuren und Steinen, davor die Uferbank aus Lehm und Bruchstein (Art „ufer“).
// Bohlenverbau, Pflöcke und dürre Halme stehen als Streuung darauf.
import { glatt, hash2, klemme, mix, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import { linie, type Buckel } from '../cave/common';
import { maleFels, type Stelle } from '../cave/limestone';
import { Relief } from '../cave/relief';
import { Tonbild, type Werte } from '../landscape/toneImage';
import { Bau } from '../shared/build/sheet';
import { BREITE, familie, GEH, ruhend } from './common';
import { brocken } from './rubble';
import { balken, bund } from './timber';

const wellen = (tief: number, liste: readonly number[]): Buckel[] => liste.map((x, i) => [x, 80 + (i % 3) * 40, (i % 2 ? -1 : 1) * tief * (0.6 + 0.2 * (i % 3))]);
const RAND = linie(BREITE, 598, wellen(4, [240, 610, 980, 1330, 1720, 2090, 2460, 2830, 3190, 3570]), 8, 1721, true);
/** Kante des Ufers; der Fluss der Mine (`river-mine`) schließt daran an. */
export const KANTE = linie(BREITE, 645, wellen(5, [90, 470, 800, 1170, 1510, 1880, 2240, 2620, 2960, 3300, 3680]), 7, 1731, true);
const WASSER = linie(BREITE, 697, wellen(13, [300, 690, 1040, 1400, 1790, 2160, 2510, 2880, 3230, 3620]), 11, 1741, true);
const X = (x: number) => ((Math.floor(x) % BREITE) + BREITE) % BREITE;

/** Art „ufer“: Rot Ton im Schatten, Grün Zuwachs bei Licht, Blau Stein statt Erde. */
const alsBoden = (stein: number, k = 1) => (q: Stelle): Werte => {
  const hell = klemme(0.42 - 0.7 * q.ny + 0.1 * q.nx);
  return [klemme(q.ton * 0.66 * k), klemme((q.ton * 0.4 + hell * 0.42 * klemme(q.ao)) * k), stein];
};

/** Fahrspuren: zwei lange Rillen je Spur, die sich leicht schlängeln und zeitweise verlieren. */
function spuren(b: Tonbild, oben: number): void {
  for (const [y0, s] of [[611, 1], [617, 2], [628, 3], [636, 4]] as const) for (let x = 0; x < BREITE; x += 3) {
    const da = glatt(0.42, 0.62, ringfbm(x, s, BREITE, 190, 1, 2, 1750 + s)), y = y0 + (ringfbm(x, s, BREITE, 320, 1, 2, 1760 + s) - 0.5) * 9 - oben;
    if (da < 0.05) continue;
    b.strich(x, y, (hash2(x, s) - 0.5) * 0.12, 7, 1.7, [0.1, 0.16, 0.1], 0.42 * da, x + s, { form: 2 });
    b.strich(x, y + 2.7, (hash2(x, s, 2) - 0.5) * 0.12, 6, 1.1, [0.24, 0.5, 0.1], 0.3 * da, x + s + 9, { form: 2 });
  }
}

function boden(): Ebenen {
  const oben = 572, R = new Relief(BREITE, 86, oben, true), r = zufall(1771);
  R.masse((x, y) => Math.min(y - RAND[X(x)], KANTE[X(x)] + 10 - y), { rund: 5, amp: 9, sx: 46, sy: 11, seed: 1772, fac: 0.3, kipp: 1 });
  const b = maleFels(R, { seed: 1774, moos: 0, strich: 0.6, form: 0.2, zuwachs: true, werte: alsBoden(0.12) });
  spuren(b, oben);
  const steine = Array.from({ length: 520 }, () => ({ x: r() * BREITE, t: r(), s: 1 + r() ** 5 * 8, h: r() })).sort((p, q) => p.t - q.t);
  for (const q of steine) {
    const y = mix(RAND[X(q.x)] + 3, KANTE[X(q.x)] - 2, q.t) - oben, s = q.s * (0.5 + 0.7 * q.t);
    b.strich(q.x, y + s * 0.5, 0, s * 1.7, s * 0.6, [0.04, 0.04, 0.2], 0.6, Math.floor(q.x), { form: 2 });
    b.strich(q.x, y, (q.h - 0.5) * 0.5, s * 1.25, s * 0.72, [0.14 + 0.1 * q.h, 0.24 + 0.16 * q.h, 0.7], 0.9, Math.floor(q.x) + 7, { form: 2 });
    b.strich(q.x - s * 0.15, y - s * 0.3, (q.h - 0.5) * 0.5, s * 0.8, s * 0.3, [0.24, 0.5, 0.8], 0.6, Math.floor(q.x) + 9, { form: 2 });
  }
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

function ufer(): Ebenen {
  const oben = 632, R = new Relief(BREITE, 104, oben, true), r = zufall(1795);
  R.masse((x, y) => Math.min(y - KANTE[X(x)], WASSER[X(x)] + 6 - y), { rund: 13, amp: 30, sx: 96, sy: 26, seed: 1796, fac: 0.8, gross: 8 });
  for (let x = 20, n = 0; x < BREITE - 20; x += 30 + r() ** 1.5 * 170, n++) {
    const s = 7 + r() ** 1.6 * 22;
    R.stein(x, WASSER[X(x)] + 2 - s * 0.35 - r() * 14, s * 1.35, s * 0.8, 1800 + n, 26);
    for (let k = 0; k < 3; k++) R.stein(x + (r() - 0.5) * s * 4, WASSER[X(x)] + 1 - r() * 5, 2 + r() * 5, 2 + r() * 3, 1900 + n * 4 + k, 30);
  }
  const tief = (x: number, y: number) => klemme((y - KANTE[X(x)]) / (WASSER[X(x)] - KANTE[X(x)])), b = maleFels(R, { seed: 1797, moos: 0, strich: 0.7, fuge: 0.3, zuwachs: true, dunkel: (x, y) => 1.05 - 0.5 * tief(x, y), werte: (q) => {
    const stein = klemme(0.25 + 0.75 * glatt(0.42, 0.6, ringfbm(q.x, q.y, BREITE, 90, 40, 3, 1798))), [t, g, s] = alsBoden(stein, mix(1.05, 0.5, tief(q.x, q.y)))(q);
    return [t * 0.85, g, s];
  } });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Bohlenverbau am Ufer: Pflöcke, dahinter liegende Bretter, eines hängt schief. */
interface Verbau { breit: number; pfloecke: readonly number[]; seed: number; schief?: number }
const VERBAU: readonly Verbau[] = [{ breit: 176, pfloecke: [-80, -18, 34, 82], seed: 1810 }, { breit: 120, pfloecke: [-52, 6, 54], seed: 1830, schief: 5 }, { breit: 232, pfloecke: [-110, -58, 20, 70, 112], seed: 1850, schief: -4 }];

function verbau(q: Verbau): Ebenen {
  const b = new Bau(q.breit + 50, 20, 84), m = q.breit / 2, r = zufall(q.seed);
  for (let i = 0; i < 4; i++) {
    const y = 26 + i * 11.5, s = i === 1 ? (q.schief ?? 0) : 0;
    balken(b, [-m - 6 + r() * 14, y - s], [m + 4 - r() * 12, y + s + (r() - 0.5) * 2], 4.7, { seed: q.seed + i, hell: 0.95 - i * 0.14, rund: 0.3 });
  }
  for (const [i, x] of q.pfloecke.entries()) {
    balken(b, [x, 74], [x + (r() - 0.5) * 5, 5 + r() * 9], 6.6, { seed: q.seed + 20 + i, rund: 0.7 });
    if (r() < 0.35) bund(b, [x, 24], 7, 2, q.seed + 30 + i);
  }
  for (let i = 0; i < 7; i++) brocken(b, (r() * 2 - 1) * m, 70 + r() * 6, 4 + r() * 6, q.seed + 40 + i, false, 0.7);
  return b.fertig();
}

/** Dürre Halme und Wurzelfäden am Uferrand; Art „gras“. */
function halme(seed: number): Ebenen {
  const w = 130, h = 44, b = new Tonbild(w, h, false, true), r = zufall(seed);
  for (let i = 0; i < 90; i++) {
    const u = (r() + r() - 1) * 56, l = (6 + r() * 20) * (1 - 0.6 * Math.abs(u / 56)), k = 0.2 + 0.4 * r();
    b.halm(w / 2 + u, h - 6 + r() * 4, l, (r() - 0.5) * 16, 0.6 + r() * 0.5, (t) => [0.08 + 0.1 * t, k * (0.6 + 0.9 * t), 0], 0.9);
  }
  return { farbe: b.ebene(), fx: w / 2, fy: h - 6 };
}

export const grund: Stueck[] = [
  ruhend('boden', boden, { ring: true }), ruhend('ufer', ufer, { ring: true }),
  ...familie('verbau', VERBAU, verbau), ...familie('halme', [1870, 1881, 1892], halme),
];
