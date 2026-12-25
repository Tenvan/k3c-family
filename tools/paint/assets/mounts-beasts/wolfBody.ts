// Reitwolf ohne Läufe und Kopf: langer Rumpf mit tiefer Brust und aufgezogener Flanke, mächtige Halskrause, buschige Rute.
import { glatt, mix, mix3, type Gl, type Pt } from '../../core';
import type { P2 } from '../king/chain';
import { TAU } from '../king/measures';
import type { Figurenblatt } from '../king/sheet';
import type { Hund } from './caninePose';
import { bueschel, felle, fellton, type Pelz } from './coat';

const RUMPF: Pt[] = [
  // Nacken, Widerrist, Rücken, Kruppe
  [944, 250], [886, 268], [826, 312], [770, 366], [700, 408], [610, 428], [520, 428], [430, 422], [350, 430], [288, 452], [246, 498], [232, 560],
  // Keule, Flanke, Bauch, Brust, Kehle
  [250, 632], [330, 640], [420, 616], [510, 640], [600, 690], [700, 730], [790, 744], [868, 712], [922, 640], [956, 556], [984, 470], [1000, 400], [992, 310],
];
type Zufall = () => number;

export function rumpf(b: Figurenblatt, k: Hund, p: Pelz, r: Zufall): void {
  const { N, R, rN } = k;
  b.teil('rumpf').flaeche(RUMPF, N, { f: (X, Y) => fellton(p, ...rN(X, Y)), rund: 74, win: (X, Y) => (rN(X, Y)[0] > 760 ? 2.1 : 2.75) });
  b.falte([[420, 470, 40], [560, 500, 56], [700, 520, 50]], R, 0.4, 36, 0.08).falte([[440, 540, 12], [470, 610, 18], [450, 640, 10]], R, -0.6, 18, -0.2);
  b.falte([[330, 470, 40], [300, 560, 44]], R, 0.5, 30, 0.1).falte([[520, 640, 12], [640, 696, 16], [780, 730, 12]], R, -0.5, 16, -0.24);
  // Rippenbogen, Schulterblatt
  for (let i = 0; i < 4; i++) b.falte([[560 + i * 44, 500, 5], [540 + i * 44, 590, 8], [566 + i * 44, 660, 5]], R, 0.3, 11, 0.04);
  felle(b, N, p, r, { n: 250, ort: (u, v) => { const x = mix(250, 800, u); return [x, mix(bauchlinie(x) - 6, ruecken(x) + 6, v)]; }, w: (_x, y) => mix(3.02, 2.35, glatt(440, 700, y)), l: 58, b: 7.5, hell: 0.26, dunkel: 0.24 });
  // Bauchsaum
  for (let i = 0; i < 26; i++) {
    const x = mix(430, 780, (i + r()) / 26), y = bauchlinie(x) - 14;
    // Hinter Stiefel und Bügel kurz, damit beide frei stehen
    const kurz = 1 - 0.65 * glatt(610, 660, x);
    bueschel(b, N, { x, y, w: 2.2 + 0.3 * r(), l: (30 + 18 * r()) * p.zottig * kurz, b: 7, f: mix3(fellton(p, x, y + 40), p.tief, 0.35 * r()), bg: 0.3 });
  }
}
/** Rückenlinie und Bauchlinie des Rumpfs an der Stelle x. */
const ruecken = (x: number) => linie([[230, 540], [260, 470], [330, 434], [430, 422], [600, 428], [700, 408], [780, 358], [860, 288], [950, 250]], x);
const bauchlinie = (x: number) => linie([[230, 580], [270, 640], [420, 616], [520, 644], [620, 698], [720, 736], [800, 742], [870, 712], [930, 630], [1000, 400]], x);
function linie(p: P2[], x: number): number {
  for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return mix(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]));
  return p[p.length - 1][1];
}

/** Halskrause: lange Büschel fächern vom Kopf über Schulter und Brust; der Gang lässt sie wippen. */
export function krause(b: Figurenblatt, k: Hund, p: Pelz, r: Zufall): void {
  const { N, h } = k, wippen = (x: number) => (h.gang === 'stand' ? 0.02 : 0.1) * Math.sin(TAU * ((h.gang === 'stand' ? 1 : 2) * h.phase - 0.2) + x / 60);
  const richtung = (x: number, y: number) => mix(2.95, 1.5, glatt(270, 640, y + (x - 850) * 0.75)) + wippen(x);
  b.teil('rumpf');
  felle(b, N, p, r, { n: 230, ort: (u, v) => { const x = mix(770, 985, u); return [x, mix(Math.min(bauchlinie(x) - 40, 640), ruecken(x) + 2, v)]; }, w: richtung, l: 84, b: 9.5, hell: 0.34, dunkel: 0.22, bg: 0.25 });
  // Vorderkante der Brust: helle lange Haare
  for (let i = 0; i < 34; i++) {
    const t = (i + r()) / 34, x = mix(996, 896, t ** 1.4), y = mix(400, 670, t);
    bueschel(b, N, { x, y, w: 1.62 + 0.35 * r() + wippen(x), l: (58 + 34 * r()) * p.zottig, b: 9, f: mix3(mix3(fellton(p, x, 700), p.bauch, 0.5), r() < 0.35 ? p.tief : p.spitze, 0.4 * r()), bg: 0.4 });
  }
  // Nackenkamm über dem Widerrist: erst ein weiches Band, dann dicht liegende Strähnen; so bleibt die Lichtkante zusammen
  const band = Array.from({ length: 9 }, (_v, i): Gl => { const x = mix(700, 936, i / 8); return [x, ruecken(x) + 12, 17]; });
  b.zug(band, N, mix3(p.sattel, p.flanke, 0.4), { rund: 18, lk: 0.9 });
  for (let i = 0; i < 90; i++) {
    const x = mix(690, 940, (((i * 37) % 90) + r()) / 90), y = ruecken(x) + 4 + 22 * r();
    bueschel(b, N, { x, y, w: 3.02 + 0.2 * r() + wippen(x), l: (40 + 18 * r()) * p.zottig, b: 9, f: mix3(mix3(p.sattel, p.flanke, 0.3 * r()), r() < 0.5 ? p.spitze : p.tief, 0.25 * r()), bg: -0.12 });
  }
}

const RUTE: Pt[] = [[276, 446], [230, 448], [184, 490], [146, 560], [116, 640], [96, 720], [82, 800], [116, 790], [166, 742], [202, 684], [232, 610], [258, 540]];
/** Buschige Rute: am Ansatz schmal, dann dick, dunkle (oder verschneite) Spitze. */
export function rute(b: Figurenblatt, k: Hund, p: Pelz, r: Zufall): void {
  const { W } = k, mitte: Gl[] = [[262, 462, 24], [212, 510, 44], [176, 590, 58], [146, 670, 60], [114, 748, 44], [76, 822, 8]];
  b.teil('schweif').flaeche(RUTE, W, { f: fellton(p, 300, 560, 0.85), rund: 34, win: 2.1 });
  for (let i = 0; i < 210; i++) {
    const t = 1 - (i + r()) / 210, j = Math.min(4, Math.floor(t * 5)), f = t * 5 - j, a = mitte[j], c = mitte[j + 1], v = 2 * r() - 1, w = mix(a[2], c[2], f), dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy);
    const x = mix(a[0], c[0], f) - (dy / l) * w * v, y = mix(a[1], c[1], f) + (dx / l) * w * v, grund = fellton(p, 320, 520 + 130 * glatt(-0.4, 0.8, -v), 0.85 + 0.3 * r()), z = r();
    bueschel(b, W, { x, y, w: Math.atan2(dy, dx) - v * 0.5 + (r() - 0.5) * 0.3, l: (38 + 44 * r()) * p.zottig, b: 7.5, f: mix3(mix3(grund, z < 0.3 ? p.spitze : p.tief, z < 0.3 ? 0.5 : 0.25 * z), p.quaste, glatt(0.66, 0.9, t)), bg: v * 0.45 });
  }
}
