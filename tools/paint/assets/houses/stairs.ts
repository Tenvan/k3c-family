// Treppen zwischen den Tiefen: hinab durch einen bemoosten Steinbogen ins Dunkel, hinauf über eine Freitreppe zu einem Tor voller Tageslicht.
import { fbm, glied, klemme, kurve, mix3, zufall, type Pt, type RGB } from '../../core';
import { efeu, fussgras } from '../shared/build/greenery';
import { MOOS, stimme, STUFEN, type Stoff } from '../shared/build/materials';
import { laterne, kragarm } from './openings';
import { Haus } from './sheet';
import { fleckig, moosig } from './tones';
import { bogensteine, mauer, mauerfeld } from './walls';

const ST: Stoff = { ...STUFEN[2], moosig: 0.8 };
const TIEFE: RGB = [0.2, 0.42, 0.5];

/** Findling oder Mauerrest am Fuß. */
function brocken(h: Haus, x: number, y: number, b: number, hoch: number, s: number): void {
  const r = zufall(s), k = () => (r() - 0.5) * b * 0.12;
  h.form(kurve([[x - b / 2 + k(), y + 2], [x - b * 0.44 + k(), y - hoch * 0.6], [x - b * 0.12 + k(), y - hoch], [x + b * 0.26 + k(), y - hoch * 0.92], [x + b / 2 + k(), y - hoch * 0.4], [x + b * 0.46, y + 2]], true, 6), { f: moosig(fleckig(ST.mauer, s, 11, 1), s, 40, 0.7), rund: Math.min(b, hoch) * 0.4, ao: 0.55, aoR: 4, win: 0.3 });
  h.wulst(glied([[x - b * 0.1, y - hoch * 0.9, 0.5], [x + b * 0.06, y - hoch * 0.4, 0.8], [x - b * 0.02, y, 0.3]]), -0.8, 1, -0.4);
}

/** Stufen, die nach hinten in die Tiefe laufen: je weiter, desto schmaler und dunkler. */
function stufenHinab(h: Haus, b: number, n: number): void {
  const t = ST.mauer;
  for (let i = n - 1; i >= 0; i--) {
    const u = i / n, y = 3 - 44 * u ** 0.82, y1 = 3 - 44 * ((i + 1) / n) ** 0.82, w = b * (1 - 0.42 * u), w1 = b * (1 - 0.42 * ((i + 1) / n)), dunkel = 1 - 0.9 * u ** 0.75;
    h.form(kurve([[-w, y, 1], [-w1, y1, 1], [w1, y1, 1], [w, y, 1]], true, 3), { f: (x, v) => { const c = moosig(fleckig(t, 5 + i, 9, 0.9), i, 20, 0.6)(x, v); return [c[0] * dunkel, c[1] * dunkel, c[2] * (dunkel + 0.03)]; }, rund: 2.2, ao: 0.5, aoR: 3, lk: 0.3 + 0.7 * dunkel, win: 0 }).neige(0, -0.3);
    const kante = stimme(t, 0.5);
    h.strich([[-w, y1 + (y - y1) * 0.62, 1.1], [0, y1 + (y - y1) * 0.62 + 0.4, 1.2], [w, y1 + (y - y1) * 0.62, 1.1]], [kante[0] * dunkel * 0.55, kante[1] * dunkel * 0.55, kante[2] * dunkel * 0.55], { ao: 0.4, aoR: 1.6, lk: dunkel });
  }
}

/** Treppe hinab: Bogen in einem Erdhügel aus Mauerresten, unten ein kühler Schein. */
export function treppeRunter(): Haus {
  const h = new Haus(200, 154), r = 41, y = -58;
  mauer(h, [[-84, 3, 1], [-80, -44], [-70, -86], [-46, -118], [-20, -131], [16, -133], [45, -121], [70, -90], [79, -52], [86, 3, 1]], { x0: -86, x1: 88, y0: -134, y1: 3 }, ST, 3);
  h.form(kurve([[-r, 3, 1], [-r, y], [0, y - r], [r, y], [r, 3, 1]], true, 10), { f: (_x, v) => mix3([0.03, 0.035, 0.05], [0.1, 0.12, 0.14], klemme((v + 60) / 70)), rund: 8, lk: 0.35, ao: 0.8, aoR: 9 });
  h.leuchte((x, v) => { const k = klemme(1 - Math.hypot(x, v + 46) / 34) ** 1.5 * (0.75 + 0.5 * fbm(x / 9, v / 7, 2, 3)); return [TIEFE[0] * k, TIEFE[1] * k, TIEFE[2] * k]; }, 0.75);
  stufenHinab(h, r - 1, 7);
  h.licht(0, -34, 44, 0.32, 'tiefe', TIEFE);
  bogensteine(h, [0, y, r, 14], ST, 6);
  for (const q of [-1, 1]) mauerfeld(h, { x0: q * (r + 7) - 7.5, x1: q * (r + 7) + 7.5, y0: y, y1: 3 }, ST, 8 + q);
  h.form(kurve([[-8.5, y - r - 17, 1], [8.5, y - r - 17, 1], [6, y - r + 2, 1], [-6, y - r + 2, 1]], true, 3), { f: stimme(ST.mauer, 0.5), rund: 3, ao: 0.6, aoR: 3 });
  for (const [x, b, hoch, s] of [[-79, 28, 28, 11], [-66, 19, 15, 12], [78, 26, 23, 13], [86, 14, 11, 14], [-26, 22, 12, 15], [34, 17, 9, 16]]) brocken(h, x, (Math.abs(x) < 40 ? y - r - 22 : 3), b, hoch, s);
  efeu(h, { x: 66, y: 2, hoch: 112, breit: 34, zug: -34, seed: 17 });
  efeu(h, { x: -58, y: -96, hoch: 34, breit: 40, zug: 26, seed: 18, n: 90 });
  hang(h, -30, 42, y - r - 10, 19);
  kragarm(h, [-52, y + 8, -66, y - 6], STUFEN[1], 20);
  laterne(h, -64, y - 5, STUFEN[1], 'licht', { r: 74, k: 0.9 });
  fussgras(h, -84, 84, 46, 21, 10);
  return h;
}

/** Hängendes Moos und Gras an der Bogenkante. */
function hang(h: Haus, x0: number, x1: number, y: number, s: number): void {
  const r = zufall(s);
  for (let i = 0; i < 60; i++) {
    const x = x0 + r() * (x1 - x0), l = 5 + r() * 12, v = y - 6 + ((x - 4) / 40) ** 2 * 9;
    h.strich([[x, v, 1.2], [x + (r() - 0.5) * 4, v + l * 0.6, 1.1], [x + (r() - 0.5) * 6, v + l, 0.3]], mix3(MOOS, [0.2, 0.27, 0.13], r()), { rund: 1.2, ao: 0.25, aoR: 1.4 });
  }
}

/** Freitreppe von links unten nach rechts oben, oben das Tor ins Licht. */
export function treppeHoch(): Haus {
  const h = new Haus(200, 198), n = 9, x0 = -92, x1 = 18, oben = -92, stufe = (x1 - x0) / n, st: Stoff = { ...ST, moosig: 0.45 };
  tor(h, 57, oben, st);
  const p: Pt[] = [[x0, 3, 1]];
  for (let i = 0; i < n; i++) p.push([x0 + i * stufe, 3 + ((oben - 3) * (i + 1)) / n, 1], [x0 + (i + 1) * stufe, 3 + ((oben - 3) * (i + 1)) / n, 1]);
  mauer(h, [...p, [92, oben, 1], [91, -40], [93, 3, 1]], { x0, x1: 95, y0: oben, y1: 3 }, st, 30);
  h.dunkle([[x0, 3], [x1, oben + 20], [95, oben + 20], [95, 3]], 0.18, 10);
  for (let i = 0; i <= n; i++) {
    const last = i === n, a = x0 + i * stufe - 2, b = last ? 94 : a + stufe + 3, y = 3 + ((oben - 3) * Math.min(n, i + 1)) / n;
    h.form(kurve([[a, y - 2.6, 1], [b, y - 2.6, 1], [b, y + 2.4, 1], [a, y + 2.4, 1]], true, 3), { f: (x, v) => stimme(st.mauer, 0.25 + (fbm(x / 6, v / 3, 2, 31 + i) - 0.5) * 1.3), rund: 1.8, ao: 0.6, aoR: 3.5, win: 0 }).neige(0, -0.35);
  }
  gelaender(h, x0, x1, oben, st);
  brocken(h, 84, 3, 19, 17, 34);
  brocken(h, -78, 4, 16, 9, 35);
  efeu(h, { x: 82, y: 2, hoch: 84, breit: 26, zug: -14, seed: 36 });
  fussgras(h, -86, 86, 40, 37, 9);
  return h;
}

/** Torbogen, durch den helles Tageslicht auf die Treppe fällt. */
function tor(h: Haus, x: number, y: number, st: Stoff): void {
  const r = 21, k = y - 42;
  mauer(h, [[x - 37, y + 4, 1], [x - 35, k - 14], [x - 24, k - 36, 1], [x - 9, k - 34, 1], [x - 6, k - 41, 1], [x + 14, k - 39, 1], [x + 17, k - 30, 1], [x + 31, k - 24], [x + 37, y + 4, 1]], { x0: x - 37, x1: x + 37, y0: k - 42, y1: y + 4 }, st, 40);
  h.form(kurve([[x - r, y + 2, 1], [x - r, k], [x, k - r], [x + r, k], [x + r, y + 2, 1]], true, 10), { f: [0.34, 0.36, 0.32], rund: 2, ao: 0.6, aoR: 5, lk: 0.6 });
  h.leuchte((a, b) => { const v = klemme((b - k + r) / (y - k + r)), d = 0.72 + 0.4 * fbm(a / 8, b / 12, 2, 4); return [(0.54 + 0.24 * v) * d, (0.66 - 0.06 * v) * d, (0.66 - 0.34 * v) * d]; }, 0.82);
  bogensteine(h, [x, k, r, 11], st, 41);
  for (const q of [-1, 1]) mauerfeld(h, { x0: x + q * (r + 5.5) - 5.5, x1: x + q * (r + 5.5) + 5.5, y0: k, y1: y }, st, 42 + q);
  h.licht(x, y - 34, 100, 0.42, 'licht', [0.95, 0.88, 0.62]);
}

/** Handlauf aus Stein: Pfosten mit Kugeln unten und oben, dazwischen ein Seil. */
function gelaender(h: Haus, x0: number, x1: number, oben: number, st: Stoff): void {
  const orte: [number, number][] = [[x0 + 8, -8], [(x0 + x1) / 2 + 2, oben / 2 - 6], [x1 - 1, oben - 2]];
  for (const [i, [x, y]] of orte.entries()) {
    mauerfeld(h, { x0: x - 4.5, x1: x + 4.5, y0: y - 24, y1: y }, st, 50 + i);
    h.form(kurve([[x - 4.6, y - 28], [x, y - 33], [x + 4.6, y - 28], [x, y - 23.5]], true, 6), { f: fleckig(st.mauer, 53 + i, 5), rund: 3, ao: 0.5, aoR: 2 });
  }
  for (let i = 0; i < 2; i++) {
    const [ax, ay] = orte[i], [bx, by] = orte[i + 1];
    h.strich([[ax + 3, ay - 18, 1.3], [(ax + bx) / 2, (ay + by) / 2 - 9, 1.4], [bx - 3, by - 18, 1.3]], [0.62, 0.53, 0.4], { ao: 0.4, aoR: 1.6 });
  }
}
