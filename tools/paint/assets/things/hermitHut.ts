// Waldhütte des Einsiedlers: Blockwände, tief gezogenes Moosdach mit Farn und Pilzen, Schornstein, rundes warmes Fenster, Kräuter unter der Traufe.
import { fbm, glied, hash2, hex, klemme, kurve, mix3, zufall } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { HOLZ, HOLZ_FRISCH, MOOS, SEIL, STUFEN, stimme, type Stoff } from '../shared/build/materials';
import { fenster, tuer } from '../shared/build/openings';
import { decke, flaeche, type Dachform } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';
import { oval, type P2 } from './common';

const MOOSDACH: Stoff = { ...STUFEN[1], dach: { g: hex('#6b7a3a'), d: hex('#36432a'), h: hex('#a9b45c') }, moosig: 1 };
const L = -60, R = 60, TRAUFE = -78;

/** Blockwand: liegende Stämme, an den Ecken stehen die Köpfe über. */
function blockwand(b: Bau): void {
  b.form([[L, 4], [R, 4], [R, TRAUFE - 14], [L, TRAUFE - 14]], { f: hex('#1d1410'), rund: 2 });
  for (let i = 0; i < 9; i++) balken(b, [L - 5, -3 - i * 10], [R + 5, -3.4 - i * 10], 5.2, 40 + i, { ao: 0.6 });
  for (const x of [L - 5, R + 5]) for (let i = 0; i < 9; i++) {
    const y = -3 - i * 10;
    b.form(oval(x, y, 4.6, 5), { f: (u, v) => mix3(HOLZ_FRISCH.g, HOLZ.g, klemme(0.35 + 0.5 * Math.sin(Math.hypot(u - x, v - y) * 3.2 + i))), rund: 1.8, ao: 0.6, aoR: 2 });
  }
  b.dunkle([[L - 8, TRAUFE - 14], [R + 8, TRAUFE - 14], [R + 8, TRAUFE + 14], [L - 8, TRAUFE + 14]], 0.5, 6);
}

/** Punkt auf dem Dach. */
const dach: Dachform = flaeche([-44, -150], [42, -146], [84, TRAUFE + 4], [-90, TRAUFE + 10], { hang: 5, neig: [0, -0.4] });

/** Moospolster, Farnwedel und Pilze auf dem Dach. */
function bewuchs(b: Bau): void {
  const r = zufall(17);
  for (let i = 0; i < 260; i++) {
    const [x, y] = dach.ort(r() * 2 - 1, r() * 0.98);
    if (fbm(x / 16 + 3, y / 12, 2, 8) < 0.5) continue;
    const s = 1.4 + r() * 1.7;
    b.strich([[x, y, s], [x + (r() - 0.5) * 3, y + s * 1.4, s * 0.9]], mix3(hex('#4a5c2c'), hex('#b4c061'), r()), { rund: s, ao: 0.35, aoR: 1.6 });
  }
  for (const [u, v, s] of [[-0.5, 0.1, 1], [-0.42, 0.14, 0.8], [0.66, 0.06, 0.9], [0.1, 0.02, 0.8], [-0.86, 0.62, 0.8]]) for (let k = -2; k <= 2; k++) {
    const [x, y] = dach.ort(u, v), w = k * 0.42;
    for (let j = 0; j < 5; j++) { const q = (j + 1) * 2.6 * s, X = x + Math.sin(w) * q + w * j * 0.7, Y = y - Math.cos(w) * q + Math.abs(w) * j * 0.8; b.strich([[X - 2.4 * s * (1 - j / 6), Y + 1, 0.5], [X, Y, 0.8], [X + 2.4 * s * (1 - j / 6), Y + 1, 0.5]], mix3(hex('#4f7a34'), hex('#a4c45a'), hash2(k + 5, j)), { ao: 0.2, aoR: 1 }); }
  }
  for (const [u, v, s] of [[0.38, 0.42, 1.2], [0.46, 0.5, 0.9], [-0.24, 0.72, 1.1], [0.8, 0.8, 1]]) pilz(b, dach.ort(u, v), s);
}

/** Fliegenpilz. */
function pilz(b: Bau, [x, y]: P2, s: number): void {
  b.form(glied([[x, y, 1.3 * s], [x, y - 4.6 * s, 1.1 * s]]), { f: hex('#e6dcc4'), rund: s, ao: 0.5, aoR: 1.4 });
  b.form(kurve([[x - 4.8 * s, y - 4 * s, 1], [x - 3 * s, y - 7.8 * s], [x, y - 9 * s], [x + 3 * s, y - 7.8 * s], [x + 4.8 * s, y - 4 * s, 1], [x, y - 3 * s]]), { f: hex('#c23a28'), rund: 2 * s, ao: 0.5, aoR: 1.4, glanz: 0.5 });
  for (const [u, v] of [[-2, -5.6], [0.6, -7.2], [2.6, -5.2]]) b.strich([[x + u * s, y + v * s, 0.7 * s], [x + u * s + 0.1, y + v * s, 0.7 * s]], hex('#fff2dc'));
}

/** Kräuterbündel und Knoblauch an der Traufe. */
function kraeuter(b: Bau): void {
  for (const [x, f, n] of [[-52, '#7f9a4a', 7], [-6, '#a8763a', 6], [40, '#6f8f52', 8], [50, '#8a5a8c', 6]] as [number, string, number][]) {
    b.strich([[x, TRAUFE + 6, 0.5], [x, TRAUFE + 13, 0.5]], SEIL);
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.1; b.strich([[x + u * 0.2, TRAUFE + 12, 0.6], [x + u, TRAUFE + 19 + (i % 3), 1.6], [x + u * 1.2, TRAUFE + 26 + (i % 2) * 2, 0.4]], mix3(hex(f), hex('#28321c'), (i % 3) * 0.28), { rund: 1, ao: 0.35, aoR: 1.2 }); }
  }
}

/** Laterne am Haken neben der Tür. */
function laterne(b: Bau, x: number, y: number): void {
  b.strich([[x + 6, y - 13, 1], [x, y - 14, 1], [x, y - 9, 0.7]], hex('#3a3a40'), { glanz: 0.6, ao: 0.4, aoR: 1 });
  b.form([[x - 4, y + 5], [x + 4, y + 5], [x + 4.4, y - 5], [x - 4.4, y - 5]], { f: hex('#7a5422'), rund: 1.6 });
  b.leuchte([1, 0.68, 0.28], 0.95);
  b.form(kurve([[x - 5.6, y - 4.6, 1], [x, y - 9.4, 1], [x + 5.6, y - 4.6, 1]]), { f: hex('#3a3a40'), rund: 1.4, glanz: 0.7 });
  b.form([[x - 5, y + 7], [x + 5, y + 7], [x + 4.6, y + 4.6], [x - 4.6, y + 4.6]], { f: hex('#3a3a40'), rund: 1, glanz: 0.7 });
  for (const u of [-4, 0, 4]) b.strich([[x + u, y - 4.6, 0.55], [x + u, y + 5, 0.55]], hex('#3a3a40'));
  b.licht(x, y, 44, 0.75, 'laterne');
}

/** Holzstoß unter dem Dachüberstand und Hackklotz mit Axt. */
function holzstoss(b: Bau): void {
  for (let r = 0; r < 5; r++) for (let i = 0; i < 3 - (r > 3 ? 1 : 0); i++) {
    const x = -90 + i * 9.6 + (r % 2) * 4.6, y = -1 - r * 8.6;
    b.form(oval(x, y, 4.9, 4.7), { f: (u, v) => mix3(HOLZ_FRISCH.h, HOLZ.g, klemme(0.4 + 0.5 * Math.sin(Math.hypot(u - x, v - y) * 2.6 + r + i))), rund: 1.6, ao: 0.7, aoR: 2 });
    b.strich([[x - 4.6, y + 1, 0.7], [x - 3.4, y - 3.2, 0.8], [x, y - 4.6, 0.8], [x + 3.4, y - 3.2, 0.8]], HOLZ.d, { a: 0.8 });
  }
}

export function einsiedlerhuette(): Bau {
  const b = new Bau(206, 196, 10, 3);
  wand(b, { x0: 20, x1: 42, oben: -180, unten: -120, stoff: STUFEN[2], seed: 9, reihe: 8 });
  b.form(kurve([[17, -177, 1], [45, -177, 1], [44, -184, 1], [18, -184, 1]]), { f: stimme(STUFEN[2].mauer, 0.3), rund: 2, ao: 0.6, aoR: 3 }).merke('rauch', 31, -186);
  blockwand(b);
  holzstoss(b);
  fenster(b, { x: -30, y: -28, w: 14, h: 28, art: 'rund', stoff: STUFEN[1], rahmen: HOLZ_FRISCH, name: 'fenster' });
  tuer(b, { x: 18, y: 3, w: 15, h: 66, stoff: STUFEN[1], seed: 5, rahmen: HOLZ_FRISCH });
  b.form(glied([[-2, 4, 3.2], [38, 4, 3.2]]), { f: stimme(STUFEN[2].mauer, 0.2), rund: 2, ao: 0.6, aoR: 3 });
  kraeuter(b);
  laterne(b, 47, -40);
  for (const s of [-1, 1]) balken(b, [s * 58, -44], [s * 74, TRAUFE + 6], 2.4, 70 + s);
  decke(b, dach, MOOSDACH, 23);
  bewuchs(b);
  balken(b, [-52, -150], [50, -146], 3.4, 81);
  for (const x of [-36, 0, 34]) seilbund(b, x, -149 + x * 0.04, 4.6, 30 + x);
  fussgras(b, -96, 70, 34, 6, 9);
  for (const [x, s] of [[-66, 1.1], [68, 1]]) pilz(b, [x, 4], s);
  b.strich([[-60, -2, 1.4], [-48, 1, 1.2], [-40, 3, 0.8]], MOOS, { ao: 0.3, aoR: 1.4 });
  return b;
}
