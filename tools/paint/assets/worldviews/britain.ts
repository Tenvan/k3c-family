// Weltbild „britannien“: Steinkreis auf der Heide, Kreideklippen über der See, Lichtbahnen aus aufreißenden Wetterwolken.
import { Bild, fbm, glatt, halm, hex, klemme, lege, mix3, reihe, strich, zufall } from '../../core';
import { brandung, hochkreuz, klippe, steinkreis } from './britainStones';
import { abschluss } from './finish';
import { an, berge, hang, kamm } from './land';
import { bueschel, dach, stamm, streue } from './plants';
import { koerper } from './relief';
import { himmel, schwarm, strahlen } from './sky';
import { H, leuchte, MX, nebel, szene, verdunste, W, type P2, type Stimmung, type Szene } from './stage';
import { wasser } from './water';

const R = (s: string) => s.split(' ').map(hex);
const WETTER: Stimmung = {
  himmel: [[0, hex('#22303e')], [0.24, hex('#3a4d5c')], [0.46, hex('#6d808a')], [0.66, hex('#b4bcb0')], [0.84, hex('#ecdcae')], [1, hex('#f4dca0')]], horizont: 660,
  sonne: { x: 1090, y: 250, r: 1, farbe: hex('#fff6d8'), hof: hex('#ffe6a4'), hofR: 260, kern: 0 },
  wolke: R('#1c2835 #2b3a48 #455664 #74858c #bfc0aa #fff0c0'), wolkeDeck: 0.95, dunst: hex('#90a0a4'), dunstSonne: hex('#efe0b0'), dunstR: 480,
  strahl: hex('#ffe9ae'), glanz: hex('#fff2cc'), vorn: R('#0c1418 #162026 #2a3438'), bluete: 0.9, vign: 0.44, saett: 1.12, kontrast: 1.1, ruhe: 0.36, still: [1, 1, 1],
};
const GRAS = R('#122428 #203c34 #3f5e38 #8a9444 #dcca68 #fff0a0'), HEIDE = R('#1c1a30 #3c2c50 #6e4476 #a868a0 #e0a0c4 #ffd8dc'), STEIN = R('#18222c #2f3c48 #57636a #90958c #d8cfa8 #fff4cc');
const KREIDE = R('#4a5c70 #74879a #a6b4bc #d6d8d0 #f6eed8 #fffaec'), MOOS = R('#1c3028 #3c5434 #7c8840 #d0c668'), LAUB = R('#0c1a1e #162c2c #28463a #566c3c #a49c50 #f0dc88'), RINDE = R('#12181e #242a30 #463f3c #80705c #dcc898');
const MEER = 668;

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [
    { x: 1000, y: 396, b: 420, h: 40, seed: 48, k: 0.14, deck: 0.7 }, { x: 330, y: 470, b: 380, h: 60, seed: 46, k: 0.02 }, { x: 1720, y: 430, b: 380, h: 66, seed: 47, k: 0.02 },
    { x: 300, y: 330, b: 520, h: 170, seed: 41, k: -0.04 }, { x: 1800, y: 316, b: 470, h: 180, seed: 42, k: -0.04 }, { x: 760, y: 186, b: 420, h: 150, seed: 43, k: -0.02 }, { x: 1440, y: 180, b: 420, h: 150, seed: 44, k: -0.04 }, { x: 1010, y: 96, b: 620, h: 120, seed: 49, k: -0.1 },
  ], 700);
  regenbogen(z);
  strahlen(s, z, 0.62, { von: [1090, 130], weit: 700, ab: 90, kegel: [Math.PI / 2, 0.95], fein: 7, seed: 37 });
  const see = new Bild(W, H), linie = new Float32Array(W).fill(MEER);
  wasser(see, z, { linie, farbe: hex('#2c5666'), k: 0.42, tief: 0.62, glanz: hex('#fff0c4'), seed: 306, bahnen: [{ x: 1430, f: hex('#fff4d0'), k: 2.4, b: 150 }, { x: 1750, f: hex('#f4ecd0'), k: 0.7, b: 70 }], streck: 0.62, ruhig: 0.4 });
  verdunste(see, s, (_x, y) => 0.7 * glatt(MEER + 70, MEER, y));
  lege(z, see, 0, 0);
  const land = berge(s, kamm([[0, 590], [160, 560], [340, 600], [560, 640], [760, 700], [W, 720]], 14, 9), { farben: R('#3c5260 #587078 #8c9a8c #dcd4a4'), seed: 9, tiefe: 130, dunst: 0.4, l: 12, b: 2.4, bis: 800 });
  lege(z, land, 0, 0);
  const fern = new Bild(W, H);
  klippe(fern, [[1730, 612], [1810, 594], [1900, 610], [1960, 588], [W, 600]], 690, KREIDE, GRAS, 61, 0.7, 0.45);
  verdunste(fern, s, () => 0.42);
  brandung(fern, 1730, W, 690, 0.4, 5);
  lege(z, fern, 0, 0);
  schwarm(s, z, [1500, 520], 6, hex('#2c3a44'), 9);
  return z;
}

/** Blasser Regenbogen links im abziehenden Regen. */
function regenbogen(z: Bild): void {
  const farben = R('#7a5ac8 #4a7ae0 #50c090 #f0e070 #f09a50 #e05a50'), cx = 560, cy = 900, r0 = 610;
  leuchte(z, (x, y) => {
    const d = (Math.hypot(x - cx, (y - cy) * 1.05) - r0) / 42;
    if (d < 0 || d > 1 || x > 640) return null;
    const c = reihe(farben, d), a = 0.34 * Math.sin(d * Math.PI) * glatt(120, 330, y) * glatt(640, 380, x);
    return [c[0] * a, c[1] * a, c[2] * a];
  }, 100, 700);
}

const HUEGEL: P2[] = [[0, 800], [220, 770], [460, 734], [700, 706], [MX, 696], [1240, 706], [1420, 726], [1500, 742]];

function mitte(s: Stimmung): Bild {
  const z = new Bild(W, H), nah = new Bild(W, H);
  klippe(nah, [[1560, 694], [1640, 668], [1740, 682], [1830, 654], [1930, 672], [W, 660]], 792, KREIDE, GRAS, 62, 0.78, 0.6);
  verdunste(nah, s, (_x, y) => 0.16 + 0.1 * glatt(740, 800, y));
  brandung(nah, 1560, W, 792, 0.8, 6);
  lege(z, nah, 0, 0);
  const linie = kamm([...HUEGEL, [1540, 772], [1590, 820], [1640, 890], [1710, 960], [1820, 1040], [W, 1110]], 7, 51), fleck = (x: number, y: number) => 0.34 * Math.exp(-(((x - 1040) / 300) ** 2) - ((y - 760) / 90) ** 2) - 0.16 * glatt(820, 1000, y);
  kante(z, linie);
  lege(z, hang(s, linie, GRAS, { bis: 1133, dunst: 0.1, tiefe: 120, seed: 52, hell: fleck, halme: 26000 }), 0, 0);
  heide(z, linie, fleck);
  steinkreis(z, MX - 6, 764, 1.24, STEIN, MOOS, fuss);
  nebel(z, s, [806, 15, 0.26], 28);
  strahlen(s, z, 0.3, { von: [1090, 130], weit: 680, ab: 90, kegel: [Math.PI / 2, 0.6], fein: 7, seed: 37 });
  return z;
}

/** Felsen und Gischt, wo der Hang rechts ins Meer fällt. */
function kante(z: Bild, linie: Float32Array): void {
  const r = zufall(58);
  for (let i = 0; i < 26; i++) {
    const x = 1545 + r() * 330, g = 16 + r() * 26, y = an(linie, x) + 12, p = Array.from({ length: 9 }, (_v, k): P2 => { const w = (k / 9) * 6.283, d = g * (0.75 + r() * 0.5); return [x + Math.cos(w) * d, y + Math.sin(w) * d * 0.8]; });
    brandung(z, x - g * 1.6, x + g * 1.8, y + g * 0.1, 1.1, 90 + i);
    koerper(z, p, STEIN, () => [{ r: [-0.5, -0.85, 0.3], k: 0.62 }], { rund: g * 0.26, rau: 0.8, seed: 70 + i });
  }
}

/** Heidekraut in Polstern auf dem Hang. */
function heide(z: Bild, linie: Float32Array, hell: (x: number, y: number) => number): void {
  const r = zufall(55);
  for (let i = 0; i < 30000; i++) {
    const x = r() * 1800, y = an(linie, x) + 26 + r() ** 0.8 * 380, k = fbm(x / 110, y / 34, 3, 56);
    if (y > H || k < 0.53 || Math.hypot((x - MX) / 460, (y - 770) / 62) < 1) continue;
    const g = 0.7 + (y - 700) / 170;
    strich(z, x, y, -1.57 + (r() - 0.5) * 1.1, (2 + r() * 3) * g, (0.8 + r() * 0.7) * g, reihe(HEIDE, 0.24 + hell(x, y) + (k - 0.53) * 1.4 + (r() - 0.4) * 0.34), 0.85, i, { form: r() < 0.5 ? 1 : 2 });
  }
}

/** Gras am Fuß eines Steins und sein weicher Schatten. */
function fuss(z: Bild, x: number, y: number, b: number): void {
  const r = zufall((x * 7 + y) | 0);
  for (let i = 0; i < 16; i++) strich(z, x - b * 0.3 + (r() - 0.5) * b * 1.5, y + 5 + r() * 9, 0.04, b * (0.3 + r() * 0.4), 1.6 + r() * 1.6, GRAS[0], 0.24, i, { form: 1, var: 0, sperre: true });
  for (let i = 0; i < b * 3.2; i++) {
    const X = x + (r() - 0.5) * b * 1.35, hoch = 5 + r() * 13, k = 0.3 + r() * 0.42;
    halm(z, X, y + 9 + r() * 7, hoch, (r() - 0.5) * 9, 1.1 + r() * 0.5, (t) => reihe(GRAS, k * (0.6 + 0.5 * t)));
  }
}

function vorn(s: Stimmung, baum: boolean): Bild {
  const z = new Bild(W, H), r = zufall(12), boden = kamm([[0, 936], [240, 968], [480, 1024], [760, 1076], [1100, 1096], [1400, 1070], [1640, 1010], [1860, 960], [W, 944]], 16, 93);
  if (baum) {
    stamm(z, s, { x: 74, b: 116, y0: 1010, y1: 60, n: 120, seed: 5 }, RINDE, MOOS, 0.75);
    const krone = streue(120, [-60, -40, 620, 330], (x, y) => 1 - glatt(0.5, 1, Math.hypot((x - 120) / 520, (y - 60) / 270)), [26, 58], 51);
    dach(z, s, krone, LAUB, 5.4, (x) => 0.6 + 0.5 * glatt(150, 560, x), 5);
  }
  hochkreuz(z, 1752, 1010, 1.62, 0.05, STEIN.map((c) => mix3(c, s.vorn[1], 0.22)), MOOS);
  z.fuelle((x, y) => { const d = y - boden[x]; return d > 0 ? [...mix3(s.vorn[1], s.vorn[0], glatt(0, 80, d)), klemme(d)] as [number, number, number, number] : null; });
  for (let i = 0; i < 280; i++) { const x = r() * W; bueschel(z, x, an(boden, x) + 6, 14 + r() * 24, 9, GRAS, 0.3, i); }
  for (let i = 0; i < 3600; i++) {
    const x = r() * W, k = fbm(x / 70, 3, 2, 14);
    if (k > 0.5) strich(z, x, an(boden, x) + 14 - r() * 30 * (k + 0.2), -1.57 + (r() - 0.5) * 0.9, 3 + r() * 4, 1.4 + r() * 1.4, reihe(HEIDE, 0.14 + r() * 0.4), 0.9, i, { form: 2 });
  }
  return z;
}

function gemalt(baum: boolean): Szene {
  const z = szene(), s = WETTER;
  z.hinten = hinten(s);
  z.mitte = mitte(s);
  z.vorn = vorn(s, baum);
  return abschluss(s, z);
}

export const male = (): Szene => gemalt(true);
/** Für die schmale Karte ohne den Baum links: Vom Laub bliebe dort nur ein schwebender Fetzen. */
export const karteBritannien = (): Szene => gemalt(false);
