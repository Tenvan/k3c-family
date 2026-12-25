// Kanalmauer: Deckplatten mit vernietetem Eisenband, zwei regelmäßige Lagen Quader und ein nasser Sims an der Wasserlinie.
import { glatt, glied, mix, mix3, zufall, type Ebenen, type RGB } from '../../core';
import { STOFF } from '../ironhold/common';
import { niete } from '../ironhold/iron';
import { fels, fleckig, kiste, linienrausch, mauerstein, quader, ring, riss, schnitte, type Wurf } from '../ironhold/masonry';
import { Blech } from '../ironhold/sheet';
import { alsKoerper } from '../ironhold/strokes';
import { BREITE, GEH } from '../river/common';

const { eisen: EI, eisenD: ED, rost: RO } = STOFF;
export const HELL: RGB = [0.42, 0.47, 0.54], DUNKEL: RGB = [0.33, 0.33, 0.35], NASS: RGB = [0.2, 0.27, 0.27];
/** Oberkante der Deckplatten, des Simses und die Wasserlinie. */
const RAND = 641;
export const SIMS = 697, LINIE = 704.5;
/** Ringe zum Festmachen, in ungleichen Abständen. */
const RINGE = [310, 1120, 1460, 2390, 3170, 3560];

/** Fugen einer Reihe, die auf dem Ring ohne Stoß umlaufen; `ab` versetzt die Reihen gegeneinander. */
const fugen = (ab: number, mittel: number, r: Wurf): number[] => schnitte(ab, ab + BREITE, mittel, r);

function lagen(b: Blech, r: Wurf): void {
  b.form(kiste(-40, 645, BREITE + 40, 720), { f: [0.09, 0.095, 0.105], rund: 3, ao: 0, lk: 0.5, win: 0 });
  for (const [k, [y0, y1, w]] of ([[657, 677, 74], [677, 698, 92]] as const).entries()) {
    const xs = fugen(31 + k * 47, w, r);
    for (let i = 0; i + 1 < xs.length; i++) mauerstein(b, [xs[i] + 1.3, y0 + 0.9, xs[i + 1] - 1.3, y1 - 0.9], i * 17 + k * 311 + 3, r, { hell: HELL, dunkel: DUNKEL });
  }
}

/** Deckplatten, darunter ein vernietetes Eisenband. */
function deck(b: Blech, r: Wurf): void {
  const xs = fugen(74, 118, r);
  for (let i = 0; i + 1 < xs.length; i++) {
    const g = 0.95 + r() * 0.3, f = fleckig(HELL, DUNKEL, 0.7, 117 + i, 30, 8), y = RAND + (r() - 0.5) * 1.6;
    b.form(quader(xs[i] + 1, y - 1, xs[i + 1] - 1, y + 10, i * 31 + 7, 3), { f: (X, Y) => mix3([0, 0, 0], f(X, Y), g), rund: 3.6, ao: 0.8, aoR: 5, win: 0 }).neige(0, -0.35, 0.2);
  }
  for (let i = 0, w = BREITE / 18; i < 18; i++) {
    b.form(kiste(i * w + 1, 651, (i + 1) * w - 1, 657), { f: fleckig(ED, RO, 0.8, i, 30, 5), rund: 1.8, ao: 0.6, aoR: 4, glanz: 0.6, win: 0 });
    for (let u = i * w + 9; u < (i + 1) * w - 4; u += 24) niete(b, u, 654, 1.6);
  }
}

/** Ring zum Festmachen, darunter eine Rostfahne. */
function festmacher(b: Blech, m: number): void {
  b.form(glied([[m - 1, 676, 3], [m + 1, 690, 2.2], [m, 699, 0.7]], 4), { f: RO, rund: 2, ao: 0, a: 0.42, nur: true });
  b.form(quader(m - 8, 659, m + 8, 672, m, 2), { f: fleckig(ED, RO, 0.7, m, 6, 6), rund: 2.4, ao: 0.7, aoR: 4, glanz: 0.6 });
  for (const u of [-5, 5]) niete(b, m + u, 662, 1.4);
  b.form(ring(m, 681, 13, 14, 0, 3.8, 28), { f: fleckig(EI, RO, 0.6, m + 3, 7, 7), rund: 2.2, ao: 0.8, aoR: 5, glanz: 0.8 });
  b.form(kiste(m - 3, 665, m + 3, 671), { f: EI, rund: 2, ao: 0.4, aoR: 3, glanz: 0.7 });
}

/** Schneidet an der Wasserlinie ab und dunkelt das Mauerwerk, wo es nass ist. */
export function nassGeschnitten(e: Ebenen, linie: (x: number) => number): Ebenen {
  for (const q of [e.farbe, e.normal]) for (let y = 0, i = 0; q && y < q.h; y++) for (let x = 0; x < q.w; x++, i += 4) {
    const Y = y - e.fy + GEH, a = Math.max(0, Math.min(1, linie(x) - Y)), nass = q === e.farbe ? mix(1, 0.62, glatt(686, 700, Y) * (1 - glatt(696, 698, Y))) : 1;
    for (let c = 0; c < 3; c++) q.d[i + c] *= nass * a;
    q.d[i + 3] *= a;
  }
  return e;
}

export function kanal(): Ebenen {
  const b = new Blech({ w: BREITE, h: 78, y: 634, ring: true }), r = zufall(6415);
  lagen(b, r);
  deck(b, r);
  for (const m of RINGE) festmacher(b, m);
  const xs = fugen(112, 150, r);
  for (let i = 0; i + 1 < xs.length; i++) b.form(quader(xs[i] + 1, SIMS, xs[i + 1] - 1, SIMS + 11, i * 13 + 5, 3), { f: fleckig([0.37, 0.42, 0.45], NASS, 0.9, 500 + i, 34, 7), rund: 3, ao: 0.75, aoR: 6, glanz: 0.75, win: 0 }).neige(0, -0.42, 0.25);
  for (const x of [712, 742, 1690, 2706, 2728, 2761]) fels(b, x, SIMS - 2, 7 + r() * 4, x);
  for (let i = 0; i < 18; i++) riss(b, r() * BREITE, 659, 30, r);
  return nassGeschnitten(alsKoerper(b, [0, GEH], { l: 8, b: 1.6, abstand: 3.4, rau: 0.65, seed: 6417 }), (x) => LINIE + (linienrausch(x, 24, 5) - 0.5) * 1.6);
}
