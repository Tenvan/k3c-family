// Thron des Gruben-Fürsten: Halde aus Abraum und Erz, darauf ein Sitz aus Bohlen und Lorenblech, dahinter ein Strahlenkranz aus Hacken und Schaufeln.
import { hash2, mix, zufall, type Ebenen } from '../../core';
import { EISEN, HOLZ } from '../mine/common';
import { laterne } from '../mine/lantern';
import { brocken, halde } from '../mine/rubble';
import { balken, bund, kette, reif } from '../mine/timber';
import { kopf } from '../bossground/skulls';
import { Bau } from '../shared/build/sheet';
import { faeustel, hacke, rost, schaufel } from './tools';

/** Strahlenkranz: hinten lange Schaufeln und Hacken, vorn kürzere, alle aus einem Punkt über dem Sitz. */
function kranz(b: Bau): void {
  for (let i = 0; i < 11; i++) {
    const w = mix(-1.32, 1.32, i / 10) + (hash2(i, 5) - 0.5) * 0.06, l = 292 + 62 * Math.cos(w * 1.15) + hash2(i, 6) * 22, q = { x: 0, y: -156, w, l, s: 1.15, seed: 40 + i * 3, lk: 0.6 };
    if (i % 2) schaufel(b, q); else hacke(b, q);
  }
  for (let i = 0; i < 8; i++) {
    const w = mix(-1.18, 1.18, i / 7), l = 206 + 44 * Math.cos(w * 1.2);
    hacke(b, { x: 0, y: -156, w, l, s: 1.02, seed: 90 + i * 3 });
  }
}

function lehne(b: Bau): void {
  for (const [x, h, s] of [[-56, 336, 1], [-29, 372, 2], [0, 398, 3], [29, 368, 4], [57, 330, 5]]) {
    balken(b, [x, -120], [x * 1.12, -h], 14, { seed: 600 + s, rund: 0.3 });
    b.form([[x * 1.12 - 14, -h + 2], [x * 1.12, -h - 30], [x * 1.12 + 14, -h + 2]], { f: rost(s), rund: 5, ao: 0.4, aoR: 4, glanz: 0.7 });
  }
  for (const y of [-300, -196]) {
    balken(b, [-76, y], [76, y + 2], 10, { seed: 620 - y, rund: 0.35 });
    for (const x of [-58, -30, 0, 30, 58]) reif(b, [x, y], 4, 640 + x, 1.57, 4);
  }
  // Wappen: Schädel vor gekreuzten Fäusteln
  faeustel(b, { x: 46, y: -204, w: -0.86, l: 100, s: 0.95, seed: 71 });
  faeustel(b, { x: -46, y: -204, w: 0.86, l: 100, s: 0.95, seed: 72 });
  kopf(b, { x: 0, y: -238, s: 1.5, w: 0, seed: 8, moos: 0 }, true);
}

function sitz(b: Bau): void {
  for (const e of [-1, 1]) {
    balken(b, [e * 88, -34], [e * 86, -206], 15, { seed: 660 + e, rund: 0.35 });
    balken(b, [e * 96, -206], [e * 60, -196], 13, { seed: 664 + e, rund: 0.5 });
    bund(b, [e * 87, -176], 15, 4, 670 + e);
    reif(b, [e * 87, -84], 15, 672 + e);
  }
  b.form([[-84, -142], [84, -142], [92, -118], [-92, -118]], { f: HOLZ[2], rund: 5, ao: 0.6, aoR: 14 });
  for (let i = 0; i < 3; i++) balken(b, [-94, -138 + i * 13], [94, -137 + i * 13], 7, { seed: 680 + i, rund: 0.35 });
  for (let i = 0; i < 7; i++) balken(b, [-72 + i * 24, -106], [-74 + i * 24.6, -12], 12.4, { seed: 690 + i, rund: 0.28 });
  b.form([[-92, -92], [92, -90], [92, -72], [-92, -74]], { f: rost(3), rund: 4, ao: 0.6, aoR: 7, glanz: 0.7 });
  for (let i = 0; i < 8; i++) b.strich([[-80 + i * 23, -82, 3.2], [-79 + i * 23, -82, 3.2]], EISEN[3], { ao: 0.5, aoR: 3, glanz: 0.8 });
}

/** Fuß aus Abraum mit glänzendem Erz; darin stecken Schädel und Werkzeug. */
function fuss(b: Bau): void {
  halde(b, -150, 8, 116, 112, 150, 14, 800, 0.35);
  halde(b, 156, 8, 122, 124, 150, 14, 860, 0.35);
  hacke(b, { x: -196, y: -6, w: -0.5, l: 104, s: 0.95, seed: 131 });
  schaufel(b, { x: 206, y: -4, w: 0.46, l: 96, s: 0.95, seed: 134 });
  halde(b, 0, 9, 236, 26, 130, 9, 900, 0.5);
  const r = zufall(12);
  for (const [x, y, s, w] of [[-128, -34, 0.9, -0.3], [134, -40, 0.95, 0.25], [-60, -8, 0.8, 0.4], [92, -8, 0.75, -0.2]]) kopf(b, { x, y, s, w, seed: 210 + Math.round(r() * 60), moos: 0 }, r() < 0.5);
  for (const [x, g, s] of [[-222, 19, 1], [226, 22, 2], [28, 13, 3]]) brocken(b, x, -g * 0.4, g, 940 + s, s === 2);
}

export function thron(): Ebenen {
  const b = new Bau(800, 610, 18);
  kranz(b);
  lehne(b);
  halde(b, -126, -30, 74, 116, 60, 15, 760, 0.2);
  halde(b, 128, -30, 74, 124, 60, 15, 780, 0.2);
  sitz(b);
  fuss(b);
  for (const e of [-1, 1]) {
    balken(b, [e * 88, -330], [e * 146, -338], 6.4, { seed: 720 + e, rund: 0.5 });
    kette(b, e * 136, -334, -300, 9, 12 + e);
    laterne(b, e * 136, -274, 1.5);
  }
  return b.fertig();
}
