// Der Schlund, aus dem der Höhlen-Koloss gebrochen ist: ein aufgerissener Felsrachen mit Tropfsteinzähnen, tief drinnen fahles Licht.
import { fbm, glatt, hash2, hex, klemme, kurve, mix3, type Ebenen, type Pt, type RGB } from '../../core';
import { kluft } from '../bossground/cracks';
import { haufen, toene, type Klotz } from '../depths/common';
import { Bau } from '../shared/build/sheet';
import { brocken } from '../things/rock';
import { bart, bruch, kalk, zapfen } from './karst';

const FELS = toene('#6d7570', '#363e41', '#9fa79b');
const FAHL: RGB = [0.62, 1, 0.8];

/** Punkt auf dem Bogen des Rachens: w = 0 rechter Fuß … π linker Fuß. */
const bogen = (w: number, rx: number, ry: number): [number, number] => [Math.cos(w) * rx, -Math.sin(w) * ry];

/** Zerklüfteter Berg um das Loch, von außen nach innen; die inneren Blöcke stehen schräg nach außen gedrückt. */
function berg(b: Bau): void {
  const aussen: Klotz[] = [];
  for (let i = 0; i < 13; i++) {
    const w = Math.PI * (0.02 + (i / 12) * 0.96), [x, y] = bogen(w, 238, 368), s = 150 + hash2(i, 3) * 46;
    aussen.push([x + (hash2(i, 4) - 0.5) * 20, y + s * 0.46, s, s * (0.94 + 0.2 * hash2(i, 5)), 22, 500 + i * 7]);
  }
  aussen.sort((p, q) => p[1] - q[1]);
  haufen(b, aussen, FELS);
  for (let i = 0; i < 11; i++) {
    const w = Math.PI * (0.05 + (i / 10) * 0.9), [x, y] = bogen(w, 186, 322), s = 82 + hash2(i, 8) * 40;
    brocken(b, { x, y: y + s * 0.5, b: s * 1.1, h: s, n: 18, seed: 620 + i * 5, f: kalk(620 + i, 0.75) });
  }
}

/** Das Loch: hintereinander liegende Felsringe, nach innen immer heller vom Pilzlicht. */
function loch(b: Bau): void {
  const ring = (rx: number, ry: number, seed: number): Pt[] => {
    const p: Pt[] = [[-rx, 10, 1]];
    for (let i = 1; i < 18; i++) {
      const [x, y] = bogen(Math.PI * (1 - i / 18), rx, ry), k = 1 + (hash2(i, seed) - 0.5) * 0.17;
      p.push([x * k, y * k]);
    }
    return [...p, [rx, 10, 1]];
  };
  const tiefe: [number, number, RGB, number][] = [[152, 292, hex('#0b1315'), 0], [121, 236, hex('#12252a'), 0.06], [92, 180, hex('#1e4448'), 0.17], [66, 128, hex('#2f6a68'), 0.36]];
  tiefe.forEach(([rx, ry, f, k], i) => {
    b.form(kurve(ring(rx, ry, 30 + i), true, 4), { f: (x, y) => mix3(f, [0.02, 0.04, 0.05], klemme(fbm(x / 22, y / 26, 3, i + 3) * 1.3 - 0.35)), rund: 11, flach: -0.8, lk: 0.22, ao: 0.4, aoR: 10 });
    if (k) b.leuchte((x, y) => { const a = k * (0.35 + 1.2 * fbm(x / 20, y / 40, 4, 6)) * glatt(-ry * 1.05, ry * 0.1, y) * 1.9; return [FAHL[0] * a, FAHL[1] * a, FAHL[2] * a]; });
    for (let j = 0; j < 5 - i; j++) {
      const u = (j + 0.5) / (5 - i) - 0.5 + (hash2(j, i) - 0.5) * 0.08, l = ry * (0.2 + 0.16 * hash2(j, i + 5)), [, y] = bogen(Math.acos(klemme(u * 1.8, -1, 1)), rx, ry);
      zapfen(b, { x: u * 1.75 * rx, y: y * 1.02, l, b: rx * 0.075, auf: false, seed: 70 + i * 9 + j, moos: 0, lk: 0.24 });
    }
  });
}

/** Zähne am Rand: oben hängend, unten stehend, zwei davon abgebrochen. */
function zaehne(b: Bau): void {
  for (const [x, l, w, s] of [[-108, 98, 15, 1], [-72, 142, 20, 2], [-34, 96, 14, 3], [2, 156, 21, 4], [42, 108, 16, 5], [80, 134, 19, 6], [114, 86, 13, 7]]) {
    const y = -Math.sqrt(Math.max(0.05, 1 - (x / 150) ** 2)) * 292 - 34;
    zapfen(b, { x, y, l, b: w, auf: false, seed: 200 + s, neig: -x * 0.06 });
  }
  for (const [x, l, w, s] of [[-128, 116, 24, 1], [-94, 70, 18, 2], [98, 82, 20, 3], [132, 134, 26, 4]]) zapfen(b, { x, y: 9, l, b: w, auf: true, seed: 230 + s, neig: -x * 0.13 });
}

/** Felsrand über den Wurzeln der Zähne, damit sie aus dem Stein wachsen. */
function lippe(b: Bau): void {
  for (let i = 0; i < 12; i++) {
    const w = Math.PI * (0.13 + (i / 11) * 0.74), [x, y] = bogen(w, 158, 316), s = 48 + hash2(i, 41) * 26;
    brocken(b, { x, y: y + s * 0.62, b: s * 1.25, h: s, n: 14, seed: 860 + i * 3, f: kalk(860 + i, 0.8) });
  }
}

/** Tief im Schlund: eine Kuppe mit kleinen Leuchtpilzen und stehenden Zapfen als Schattenriss. */
function grund(b: Bau): void {
  for (const [x, l, w] of [[-52, 62, 9], [-34, 38, 7], [44, 74, 10], [28, 34, 6], [58, 40, 7]]) zapfen(b, { x, y: 6, l, b: w, auf: true, seed: 400 + l, moos: 0, lk: 0.16 });
  b.form(kurve([[-70, 14, 1], [-52, -4], [-18, -13], [16, -9], [52, -3], [72, 14, 1]]), { f: hex('#17302f'), rund: 6, lk: 0.3, ao: 0.4 });
  for (const [x, y, r] of [[-20, -30, 10], [-4, -42, 13], [13, -26, 8], [-33, -20, 6], [26, -18, 5]]) {
    b.strich([[x, -8, r * 0.16], [x, y, r * 0.13]], hex('#4c7c74'), { lk: 0.4 });
    b.form(kurve([[x - r, y, 1], [x - r * 0.6, y - r * 0.6], [x + r * 0.5, y - r * 0.65], [x + r, y, 1], [x, y + r * 0.16]]), { f: hex('#6fb8a6'), rund: 3, ao: 0.3, aoR: 3, lk: 0.6 }).leuchte([0.5, 0.95, 0.78]);
  }
}

/** Platten und Brocken, die der Koloss beim Ausbruch nach vorn geschleudert hat. */
function auswurf(b: Bau): void {
  const platten: [number, number, number, number, number][] = [[-206, 8, 92, 54, 1], [-262, 9, 60, 30, 2], [198, 8, 104, 62, 3], [262, 9, 66, 34, 4], [-158, 11, 50, 26, 5], [156, 11, 46, 24, 6], [-60, 12, 34, 14, 7], [52, 12, 38, 15, 8]];
  for (const [x, y, w, h, s] of platten) brocken(b, { x, y, b: w, h, n: 14, seed: 700 + s * 3, f: s % 3 ? kalk(700 + s, 0.55) : bruch(s) });
}

export function schlund(): Ebenen {
  const b = new Bau(640, 560, 20);
  berg(b);
  for (const [x, y, w, l, i] of [[-150, -318, -2.3, 150, 1], [150, -322, -0.85, 160, 2], [-184, -150, -2.95, 90, 3], [184, -168, -0.25, 100, 4], [16, -376, -1.45, 110, 5], [-90, -372, -1.95, 90, 6]]) kluft(b, { x, y, w, l, d: 5, seed: 300 + i * 7, ast: 3 });
  b.dunkle(kurve([[-178, 8], [-172, -200], [-90, -318], [0, -340], [90, -318], [172, -200], [178, 8]]), 0.45, 16);
  loch(b);
  grund(b);
  zaehne(b);
  lippe(b);
  for (const [x, y, w, l, n, s] of [[-150, -350, 80, 62, 26, 1], [96, -400, 90, 74, 30, 2], [204, -262, 66, 52, 22, 3], [-214, -200, 60, 46, 20, 4], [-22, -318, 60, 60, 20, 5]]) bart(b, x, y, w, l, n, s);
  auswurf(b);
  b.licht(0, -70, 250, 0.85, 'tiefe', FAHL);
  return b.fertig();
}
