// Einsturz ringsum: geborstener Türstock mit nachgerutschtem Gestein, umgekippte Loren, schwingende Grubenlampe, Kleinzeug ganz vorn.
import { kurve, type Ebenen } from '../../core';
import { haufen, toene, type Klotz } from '../depths/common';
import { lore } from '../mine/railway';
import { laterne } from '../mine/lantern';
import { brocken, halde } from '../mine/rubble';
import { balken, bund, kette, reif, splitter } from '../mine/timber';
import { Bau } from '../shared/build/sheet';
import { gleis, hacke, schaufel } from './tools';

const FELS = toene('#776858', '#3b3129', '#a8957a');

/** Türstock, dessen Kappe gebrochen ist; dahinter ist die Wand hereingekommen. */
export function einsturz(): Ebenen {
  const b = new Bau(470, 430, 18);
  const wand: Klotz[] = [[60, -170, 170, 170, 20, 1], [-20, -196, 130, 120, 18, 2], [130, -120, 150, 130, 20, 3], [4, -92, 150, 130, 20, 4], [-86, -96, 120, 110, 18, 5], [98, -20, 160, 130, 20, 6], [-34, -8, 150, 110, 20, 7], [170, 4, 110, 84, 16, 8], [-130, 4, 110, 80, 16, 9]];
  haufen(b, wand.map(([x, y, w, h, n, s]) => [x, y, w, h, n, 30 + s * 5] as Klotz), FELS);
  b.dunkle(kurve([[-150, -40], [-60, -270], [60, -310], [180, -220], [200, -20]]), 0.32, 30);
  balken(b, [-148, 8], [-136, -326], 18, { seed: 1, rund: 0.35 });
  balken(b, [156, 8], [118, -262], 18, { seed: 2, rund: 0.35 });
  balken(b, [-172, -336], [4, -276], 17, { seed: 3, rund: 0.35 });
  splitter(b, [4, -276], 17, 48, 0.34, { seed: 4 });
  balken(b, [184, -292], [44, -204], 17, { seed: 5, rund: 0.35 });
  splitter(b, [44, -204], 17, 46, 2.57, { seed: 6 });
  balken(b, [-140, -238], [-62, -304], 8, { seed: 7 });
  balken(b, [-10, 8], [96, -196], 11, { seed: 8 });
  for (const [x, y, w] of [[-138, -262, -1.53], [128, -196, -1.71]] as const) reif(b, [x, y], 18, 90 + x, w, 9);
  bund(b, [-138, -308], 18, 5, 12);
  kette(b, -62, -300, -236, 11, 3);
  laterne(b, -62, -208, 1.5, false);
  halde(b, 34, 8, 190, 84, 150, 14, 200, 0.2);
  for (const [x, g, s] of [[-172, 22, 1], [-104, 28, 2], [66, 30, 3], [186, 25, 4]]) brocken(b, x, -g * 0.5, g, 260 + s);
  balken(b, [-196, -2], [-46, -26], 9, { seed: 21 });
  splitter(b, [-46, -26], 9, 24, -0.16, { seed: 22 });
  return b.fertig();
}

/** Zwei gestürzte Loren übereinander, ihr Erz ist ausgelaufen; ein Gleis ragt verbogen heraus. */
export function loren(): Ebenen {
  const b = new Bau(500, 260, 16);
  gleis(b, -60, -26, -0.5, 170, 60, 400);
  halde(b, -14, 6, 150, 52, 100, 11, 420, 0.7);
  lore(b, 140, -26, 1.62, 21, -0.62);
  halde(b, 172, 7, 74, 40, 40, 11, 440, 0.6);
  lore(b, -158, -92, 1.7, 33, 2.42);
  halde(b, -46, 8, 150, 34, 80, 10, 460, 0.85);
  for (const [x, g, s] of [[-206, 15, 1], [214, 17, 2], [6, 18, 3]]) brocken(b, x, -g * 0.4, g, 480 + s, true);
  hacke(b, { x: 26, y: 4, w: 0.34, l: 92, s: 0.8, seed: 51 });
  return b.fertig();
}

/** Aufhängung der Laterne am Galgen und Länge der Kette; Galgen und Laterne teilen den Fußpunkt. */
const HAKEN = { x: 52, y: -282, l: 74 } as const;

/** Galgen für die Laterne; der Pfosten steht schief im Schutt. */
export function galgen(): Ebenen {
  const b = new Bau(190, 330, 14);
  balken(b, [-34, 6], [-20, -304], 9.5, { seed: 61, rund: 0.45 });
  balken(b, [-52, -290], [70, -288], 7.4, { seed: 62, rund: 0.45 });
  balken(b, [-24, -232], [22, -286], 5.2, { seed: 63 });
  bund(b, [-20, -286], 10, 3, 64);
  halde(b, -28, 6, 46, 24, 24, 9, 70, 0.3);
  return b.fertig();
}

/** Laterne, die an ihrer Kette weich pendelt. */
export function lampe(i: number, frames: number): Ebenen {
  const b = new Bau(190, 330, 14), w = 0.15 * Math.sin((i / frames) * 6.2832), c = Math.cos(w), s = Math.sin(w), { x, y, l } = HAKEN;
  for (let k = 0; k < 6; k++) {
    const P = (t: number): [number, number] => [x + s * l * t * 0.62, y + c * l * t * 0.62], d = k % 2 ? 1.3 : 2.7;
    b.strich([[...P(k / 6), d], [...P((k + 1.25) / 6), d]], [0.33, 0.28, 0.22], { ao: 0.3, aoR: 2, glanz: 0.7 });
  }
  laterne(b, x + s * l, y + c * l, 1.35);
  return b.fertig();
}

export function vorn(): Ebenen {
  const b = new Bau(300, 74, 14);
  gleis(b, -128, 4, -0.02, 120, 30, 500);
  halde(b, 62, 10, 74, 22, 50, 9, 520, 0.6);
  halde(b, -76, 10, 56, 14, 26, 7, 560, 0.3);
  schaufel(b, { x: 20, y: 8, w: 1.32, l: 66, s: 0.72, seed: 81 });
  return b.fertig();
}
