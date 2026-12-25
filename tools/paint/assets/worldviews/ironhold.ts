// Ladebild „ironhold“: Hochofenfestung im Eisengewölbe, Lavafälle links und rechts, Ketten und genietete Pfeiler im Vordergrund.
import { Bild, fbm, glatt, hex, klemme, lege, mix3, reihe, strich, weich, zufall, zug } from '../../core';
import { flaeche, pinsle, verband } from './build';
import { funken } from './cavern';
import { abschluss } from './finish';
import { hochofen, kette, lavafall, nieten, pfeiler, platte, rinne, zahnrad, type Werk } from './forge';
import { kamm } from './land';
import { himmel, strahlen } from './sky';
import { H, MX, nebel, schein, szene, verdunste, W, zusammen, type P2, type P3, type Stimmung, type Szene } from './stage';
import { helle, kreis, type Lampe } from './timber';
import { wasser } from './water';

const R = (s: string) => s.split(' ').map(hex);
const ESSE: Stimmung = {
  himmel: [[0, hex('#120f18')], [0.3, hex('#2e1f24')], [0.6, hex('#743a24')], [0.85, hex('#d8702a')], [1, hex('#ffa440')]], horizont: 850,
  sonne: { x: MX, y: 760, r: 1, farbe: hex('#fff0b0'), hof: hex('#ff9a38'), hofR: 330, kern: 0 },
  wolke: R('#1c161e #40262a #84422c #d87434 #ffb45c'), wolkeDeck: 0.7, dunst: hex('#5a3230'), dunstSonne: hex('#f08a3c'), dunstR: 520,
  strahl: hex('#ff9e48'), glanz: hex('#ffc070'), vorn: R('#07070c #10111a #1e2230'), bluete: 1.1, vign: 0.46, saett: 1.06, kontrast: 1.12, ruhe: 0.34, still: [1.7, 3.8, 5],
};
const EISEN = R('#090a11 #1a1f2c #353e50 #6a6668 #c8854c #ffcf84'), STEIN = R('#0c0b12 #211e2a #40343c #7c4e3c #dc8440 #ffc876'), GLUT = R('#5a0c08 #c02c0c #ff6414 #ffa82c #ffe474 #fffce0');
const LAVA: P2[] = [[566, 470], [1450, 470]];
const LAMPEN: Lampe[] = [[MX, 800, 260, 0.62], [566, 760, 210, 0.5], [1450, 760, 210, 0.5]];
const WERK: Werk = { eisen: EISEN, stein: STEIN, glut: GLUT, lampen: LAMPEN };

/** Gewölbebogen: Ring aus Steinen, Mitte (cx, cy), Halbmesser außen und Dicke. */
function gurt(z: Bild, w: Werk, cx: number, cy: number, r: number, dick: number, unten: number): void {
  flaeche(z, [...Array.from({ length: 49 }, (_v, i): P2 => { const a = Math.PI + (i / 48) * Math.PI; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }), [cx + r, unten], [cx + r - dick, unten], ...Array.from({ length: 49 }, (_v, i): P2 => { const a = -(i / 48) * Math.PI; return [cx + Math.cos(a) * (r - dick), cy + Math.sin(a) * (r - dick)]; }), [cx - r + dick, unten], [cx - r, unten]], (x, y) => {
    const oben = y < cy, d = oben ? Math.hypot(x - cx, y - cy) : Math.abs(x - cx), a = oben ? Math.atan2(y - cy, x - cx) * r * 0.9 : y, t = (r - d) / dick;
    return reihe(w.stein, 0.13 + helle(w.lampen)(x, y) * 0.8 + verband(t * dick, a, dick * 0.52, dick * 0.34, 8) * 1.1 + glatt(0.86, 1, t) * 0.22 - 0.06 * (1 - t));
  });
}

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [{ x: 700, y: 250, b: 460, h: 90, seed: 41, k: -0.06, deck: 0.7 }, { x: 1380, y: 300, b: 420, h: 100, seed: 42, k: -0.06, deck: 0.7 }, { x: 1010, y: 160, b: 520, h: 90, seed: 43, k: -0.1, deck: 0.8 }], 880);
  const fern = new Bild(W, H), w: Werk = { ...WERK, lampen: [[MX, 840, 520, 0.7]] };
  for (const [x, b, y] of [[560, 30, 380], [640, 22, 460], [770, 26, 420], [1240, 26, 430], [1390, 24, 470], [1480, 32, 360]]) { flaeche(fern, [[x - b, 900], [x - b * 0.7, y], [x + b * 0.7, y], [x + b, 900]], (X, Y) => reihe(STEIN, 0.16 + verband(X, Y, 16, 9, 3) + ((X - x) / b) * (x < MX ? 0.14 : -0.14) + helle(w.lampen)(X, Y) * 0.4)); platte(fern, w, [[x - b, y - 6], [x + b, y - 6], [x + b, y + 8], [x - b, y + 8]]); }
  verdunste(fern, s, (_x, y) => 0.5 + 0.34 * glatt(480, 860, y));
  lege(z, fern, 0, 0);
  strahlen(s, z, 0.5, { von: [MX, 780], weit: 640, ab: 160, kegel: [-Math.PI / 2, 1.5], fein: 8, seed: 35 });
  const halle = new Bild(W, H);
  for (const [r, dick, dunst] of [[560, 40, 0.44], [700, 56, 0.24]]) { const b = new Bild(W, H); gurt(b, w, MX, 640, r, dick, 910); verdunste(b, s, (_x, y) => dunst + 0.26 * glatt(520, 880, y)); lege(halle, b, 0, 0); }
  // Seitenwände außerhalb des letzten Gurts, mit glühenden Fenstern
  const wand = new Bild(W, H).fuelle((x, y) => { const d = y < 640 ? Math.hypot(x - MX, y - 640) : Math.abs(x - MX); return d < 698 ? null : [...reihe(STEIN, 0.1 + helle(w.lampen)(x, y) * 0.36 + verband(x, y, 44, 24, 5) + (fbm(x / 80, y / 60, 3, 6) - 0.5) * 0.22), klemme(d - 698)] as [number, number, number, number]; });
  for (const x of [180, 262, W - 262, W - 180]) for (const y of [420, 620]) { flaeche(wand, [[x - 17, y + 46], [x - 17, y - 24], [x, y - 46], [x + 17, y - 24], [x + 17, y + 46]], (_X, Y) => reihe(GLUT, 0.24 + 0.36 * glatt(y - 40, y + 46, Y))); schein(wand, x, y, 90, GLUT[2], 0.5, 0.3); }
  verdunste(wand, s, (_x, y) => 0.12 + 0.2 * glatt(560, 880, y));
  lege(halle, wand, 0, 0);
  lege(z, halle, 0, 0);
  nebel(z, s, [850, 60, 0.6], 22);
  return z;
}

/** Kai aus Quadern mit Lavaspalten; davor beginnt das Wasser. */
function kai(z: Bild, y0: number, y1: number): void {
  flaeche(z, [[0, y0], [W, y0], [W, y1], [0, y1]], (x, y) => reihe(STEIN, 0.12 + helle([[MX, 800, 330, 0.7], [566, 840, 200, 0.5], [1450, 840, 200, 0.5]])(x, y) * (y < y0 + 12 ? 1.2 : 0.5) + verband(x, y, 46, 21, 6) * (y < y0 + 12 ? 0.4 : 1.2) - 0.14 * glatt(y1 - 24, y1, y)));
  for (const [x, b] of [[566, 62], [1450, 62], [MX, 96]]) { flaeche(z, [[x - b, y0 - 3], [x + b, y0 - 3], [x + b * 0.94, y0 + 9], [x - b * 0.94, y0 + 9]], (X, Y) => reihe(GLUT, 0.75 + (fbm(X / 20, Y / 5, 3, 4) - 0.5) * 0.7)); }
}

/** Ausguss an der Rinne: Die Lava läuft zwischen zwei eisernen Wangen über die Kante. */
function ausguss(z: Bild, x: number, y: number, unten: number, seed: number): void {
  lavafall(z, WERK, x, y - 17, unten, 44, seed);
  for (const s of [-1, 1]) { platte(z, WERK, [[x + s * 25, y - 28], [x + s * 41, y - 28], [x + s * 39, y + 28], [x + s * 27, y + 28]].map(([a, b]): P2 => [a, b]), 1, 0.2); nieten(z, WERK, [x + s * 33, y - 18], [x + s * 33, y + 18], 2, 3); }
}

function mitte(s: Stimmung, welt: Bild): Bild {
  const z = new Bild(W, H);
  rinne(z, WERK, 520, 850, 470, 850, 4);
  rinne(z, WERK, 1166, 1496, 470, 850, 4);
  verdunste(z, s, (_x, y) => 0.14 + 0.2 * glatt(600, 850, y));
  const ofen = new Bild(W, H);
  hochofen(ofen, WERK, MX, 846, 1.14);
  lege(z, pinsle(ofen, [740, 180, 1280, 850], 0.45), 0, 0);
  LAVA.forEach(([x, y], i) => ausguss(z, x, y, 842, 7 + i));
  strahlen(s, z, 0.28, { von: [MX, 780], weit: 460, ab: 90, kegel: [-Math.PI / 2, 1.5], fein: 8, seed: 35 });
  kai(z, 842, 906);
  // Geländer aus Pfosten und Ketten
  for (let x = 640; x <= 1376; x += 92) if (Math.abs(x - MX) > 110) { platte(z, WERK, [[x - 6, 800], [x + 6, 800], [x + 7, 848], [x - 7, 848]], 1, 0.16); kreis(z, x, 797, 8, reihe(EISEN, 0.5)); if (x + 92 <= 1376 && Math.abs(x + 92 - MX) > 110 && !(x < MX && x + 92 > MX)) kette(z, WERK, [x, 806], [x + 92, 806], 12, 4); }
  schein(z, MX, 852, 260, GLUT[3], 0.4, 0.2);
  const ufer = new Float32Array(W).fill(906), bild = new Bild(W, H);
  wasser(bild, zusammen(welt, z), { linie: ufer, farbe: hex('#1c2436'), k: 0.14, tief: 0.4, glanz: hex('#ffd08a'), seed: 304, bahnen: [{ x: MX, f: hex('#ffd878'), k: 1.8, b: 90 }, { x: 566, f: hex('#ff9c40'), k: 0.7, b: 40 }, { x: 1450, f: hex('#ff9c40'), k: 0.7, b: 40 }], streck: 2, ruhig: 0.2 });
  lege(z, bild, 0, 0);
  nebel(z, s, [900, 14, 0.3], 41, (x) => glatt(180, 560, Math.abs(x - MX)));
  funken(z, 190, [480, 220, 1540, 850], [1.3, 0.75, 0.25], 5, 1.1);
  return z;
}

function vorn(): Bild {
  const z = new Bild(W, H), r = zufall(12), w: Werk = { ...WERK, lampen: [[MX, 740, 760, 0.55]] }, boden = kamm([[0, 940], [260, 968], [500, 1030], [760, 1094], [MX, 1120], [1300, 1092], [1540, 1026], [1780, 962], [W, 936]], 6, 93);
  // Rauch unter der Decke, davor Ketten und der Querträger
  for (const [a, b, h, g] of [[[-30, 210], [760, 60], 150, 17], [[W + 30, 260], [1290, 60], 170, 17], [[330, 40], [330, 520], 0, 14], [[1700, 40], [1700, 430], 0, 14]] as [P2, P2, number, number][]) kette(z, w, a, b, h, g);
  for (const [x, y] of [[330, 556], [1700, 466]]) for (const [d, t, o] of [[8, 0.02, 0], [6, 0.2, 0], [2, 0.5, -2]]) zug(z, Array.from({ length: 19 }, (_v, i): P3 => { const a = -1.7 + (i / 18) * 4.5; return i ? [x - 4 + Math.cos(a) * 24 + o, y + 4 + Math.sin(a) * 26, d * (1 - i / 24)] : [x, y - 48, d * 0.7]; }), () => reihe(EISEN, t));
  platte(z, w, [[0, -10], [W, -10], [W, 58], [0, 58]], 0.8, 0.12);
  platte(z, w, [[0, 48], [W, 48], [W, 66], [0, 66]], 1, 0.24);
  nieten(z, w, [30, 26], [W - 30, 26], 34, 6);
  for (const s of [-1, 1]) {
    pfeiler(z, w, MX + s * 912, 168, -10, 1000, -s);
    platte(z, w, [[MX + s * 830, 40], [MX + s * 690, 60], [MX + s * 700, 82], [MX + s * 828, 230]], 1, 0.16);
    nieten(z, w, [MX + s * 818, 190], [MX + s * 716, 78], 8, 5);
    wappen(z, w, MX + s * 912, 400);
  }
  zahnrad(z, w, 300, 1010, 128, 14, 0.1);
  zahnrad(z, w, 452, 1090, 82, 10, 0.26);
  zahnrad(z, w, 1700, 1020, 140, 15, 0.2);
  z.fuelle((x, y) => { const d = y - boden[x]; return d > 0 ? [...mix3(EISEN[1], EISEN[0], glatt(0, 70, d)), klemme(d)] as [number, number, number, number] : null; });
  for (let i = 0; i < 60; i++) { const x = r() * W, y = boden[x | 0] + 4, l = 14 + r() * 34; strich(z, x, y, (r() - 0.5) * 0.5, l, 3 + r() * 7, reihe(EISEN, 0.05 + 0.14 * r() + 0.2 * glatt(900, 200, Math.abs(x - MX))), 0.95, i, { form: 0 }); }
  const glut = new Bild(W, H);
  funken(glut, 46, [120, 380, W - 120, 1010], [1.3, 0.7, 0.2], 9, 2.2);
  lege(z, weich(glut, 1.4), 0, 0);
  return z;
}

/** Schild mit Hammer auf dem Pfeiler. */
function wappen(z: Bild, w: Werk, x: number, y: number): void {
  const p = (k: number): P2[] => [[-34, -42], [34, -42], [34, 6], [20, 32], [0, 48], [-20, 32], [-34, 6]].map(([u, v]): P2 => [x + u * k, y + v * k]);
  platte(z, w, p(1.22), 0.9, 0.3);
  platte(z, w, p(1.05), 0.6, 0.04);
  for (const [o, t] of [[2, 0], [0, 0.44]]) { flaeche(z, [[x - 24 + o, y - 26 + o], [x + 24 + o, y - 26 + o], [x + 24 + o, y - 4 + o], [x - 24 + o, y - 4 + o]], () => reihe(EISEN, t + 0.1)); flaeche(z, [[x - 5 + o, y - 6 + o], [x + 5 + o, y - 6 + o], [x + 5 + o, y + 32 + o], [x - 5 + o, y + 32 + o]], () => reihe(EISEN, t)); }
}

export function male(): Szene {
  const z = szene(), s = ESSE;
  z.hinten = hinten(s);
  z.mitte = mitte(s, z.hinten);
  z.vorn = vorn();
  return abschluss(s, z);
}
