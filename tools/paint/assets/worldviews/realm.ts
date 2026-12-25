// Weltbild „standard“: Königsburg am Fluss im Abendlicht, dahinter Schneeberge, vorn der alte Wald.
import { Bild, fbm, glatt, hex, klemme, lege, mix3, reihe, strich, verlauf, zufall, type RGB } from '../../core';
import { abschluss } from './finish';
import { an, berge, kamm } from './land';
import { bueschel, dach, schilf, stamm, streue, tanne, rundbaum, waldkamm } from './plants';
import { relief, richtlicht, grat } from './relief';
import { bruecke, koenigsburg } from './realmCastle';
import { himmel, schwarm, strahlen } from './sky';
import { H, nebel, schein, szene, verdunste, W, zusammen, type P2, type Stimmung, type Szene } from './stage';
import { wasser } from './water';

const R = (s: string) => s.split(' ').map(hex);
const ABEND: Stimmung = {
  himmel: [[0, hex('#1d3f56')], [0.2, hex('#42656f')], [0.42, hex('#9a958f')], [0.58, hex('#dcaa84')], [0.72, hex('#f4ab68')], [0.87, hex('#ee9350')], [1, hex('#d97a48')]], horizont: 660,
  sonne: { x: 1470, y: 372, r: 38, farbe: hex('#fff0c0'), hof: hex('#ffb662'), hofR: 330, kern: 0.9 },
  wolke: R('#56606e #7f7378 #c08a74 #ee9a66 #ffc27c #ffe6b0'), wolkeDeck: 0.92, dunst: hex('#c39878'), dunstSonne: hex('#ffc678'), dunstR: 460,
  strahl: hex('#ffb856'), glanz: hex('#ffd694'), vorn: R('#071413 #0d2021 #1c3638'), bluete: 1, vign: 0.42, saett: 1.08, kontrast: 1.07, ruhe: 0.34, still: [1, 1, 1],
};
const BERG1 = R('#5f7488 #87808c #cf9a80 #ffcf9a #fff0d0'), BERG2 = R('#3a5765 #566a73 #a38670 #eeb06e');
const WALD1 = R('#2b494b #44584f #7c7a58 #d59c52'), WALD2 = R('#152f33 #24453f #4c5f3c #b98a3b #ffd070');
const LAUB = R('#091a1d #122b2b #244233 #586a35 #b88b37 #ffcf68'), RINDE = R('#0f1518 #232425 #43372e #8a5e38 #f0a650'), MOOS = R('#162b24 #354c2c #7a7a34 #e0b04a');
const GRAS = R('#0f2422 #24402e #56662f #b8953f #ffda76'), FELS = R('#1a272f #35424a #63605a #a88a64 #f6bd70 #ffe0a4');
const STEIN = R('#223548 #3a4c60 #66686e #b58f6c #f7bd74 #ffe6b4'), SCHINDEL = R('#14263c #25405c #41587a #8b7272 #eda066 #ffcf8c'), TUCH = R('#5c1420 #a02a2c #d85a3a #ff9a5a');

const HUEGEL: P2[] = [[0, 900], [560, 862], [640, 800], [700, 742], [742, 712], [800, 704], [1010, 700], [1240, 706], [1290, 716], [1336, 744], [1372, 800], [1420, 866], [W, 900]];
const MITTE = 1002, GRUND = 686;

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [
    { x: 420, y: 208, b: 430, h: 128, seed: 11 }, { x: 860, y: 116, b: 250, h: 62, seed: 12, deck: 0.8 }, { x: 1640, y: 200, b: 400, h: 120, seed: 14 }, { x: 1240, y: 262, b: 230, h: 48, seed: 15, k: 0.08 },
    { x: 1560, y: 400, b: 250, h: 26, seed: 16, k: 0.16, deck: 0.8 }, { x: 640, y: 330, b: 260, h: 54, seed: 17, k: 0.05 }, { x: 1890, y: 330, b: 220, h: 58, seed: 18 },
  ], 700);
  const fern = kamm([[0, 420], [150, 330], [270, 392], [430, 262], [560, 368], [700, 420], [900, 470], [1120, 480], [1330, 492], [1600, 470], [1740, 356], [1850, 296], [1960, 372], [W, 392]], 30, 5);
  lege(z, berge(s, fern, { farben: BERG1, seed: 5, tiefe: 330, dunst: 0.24, l: 15, b: 3, bis: 760, schnee: 90 }), 0, 0);
  const nah = kamm([[0, 520], [210, 470], [380, 540], [560, 560], [800, 590], [1100, 600], [1400, 590], [1640, 556], [1790, 500], [1930, 540], [W, 520]], 22, 8);
  lege(z, berge(s, nah, { farben: BERG2, seed: 8, tiefe: 220, dunst: 0.2, l: 12, b: 2.4, bis: 800 }), 0, 0);
  nebel(z, s, [640, 40, 0.75], 21);
  strahlen(s, z, 0.4, { weit: 640, kegel: [Math.PI / 2 + 0.2, 1.4] });
  lege(z, waldkamm(s, [[0, 640], [300, 664], [620, 690], [1000, 700], [1380, 690], [1700, 660], [W, 636]], 16, { hoehe: 30, dicht: 1, farben: WALD1, seed: 31, dunst: 0.34, tiefe: 90, bis: 840 }), 0, 0);
  nebel(z, s, [716, 30, 0.7], 22, (x) => 0.5 + 0.5 * glatt(1200, 1500, x));
  schwarm(s, z, [1130, 236], 6, hex('#3c3a40'), 4);
  return z;
}

/** Burgberg: Felsen mit Grasnarbe, Bäume am Hang. */
function burgberg(z: Bild, linie: Float32Array): void {
  const steil = (x: number, y: number) => y - an(linie, x);
  relief(z, {
    feld: { x0: 540, y0: 690, w: 920, h: 190 }, farben: FELS, licht: richtlicht([0.85, -0.42, 0.42], 0.8), grund: -0.04, tiefe: 1.15, strich: [13, 3], seed: 6,
    hoehe: (x, y) => grat(x / 88 + fbm(x / 70, y / 50, 2, 3) * 0.7 + y / 260, y / 210, 3, 6) * 74 + grat(x / 40, y / 24, 2, 12) * 9 - Math.abs(x - 1006) * 0.12,
    deck: (x, y) => klemme(steil(x, y)), ton: (x, y) => 0.12 * glatt(30, 0, steil(x, y)) - 0.12 * glatt(820, 866, y),
  });
  const r = zufall(61);
  for (let i = 0; i < 5200; i++) {
    const x = 560 + r() * 880, d = r() ** 1.6 * 120, y = an(linie, x) + d, dicht = fbm(x / 46, y / 26, 3, 14) + glatt(26, 0, d) * 0.4;
    if (dicht < 0.52) continue;
    const hell = klemme((x - 760) / 620) * 0.42 + 0.1;
    strich(z, x, y, 1.4 + (r() - 0.5) * 1.3, 2 + r() * 4, 0.9 + r(), reihe(GRAS, hell * (0.5 + r() * 0.7)), 0.85, i, { form: 1 });
  }
}

/** Heller Weg vom Tor am Rand des Burgbergs entlang zur Brücke. */
function weg(z: Bild, linie: Float32Array): void {
  const r = zufall(63);
  for (let i = 0; i < 900; i++) {
    const t = r(), x = 1120 + t * 232, y = an(linie, x) + 5 + r() * 9 + 6 * Math.sin(t * 3);
    strich(z, x, y, 0.08 + t * 0.35 + (r() - 0.5) * 0.3, 4 + r() * 8, 1 + r() * 1.2, reihe(FELS, 0.5 + r() * 0.35 - 0.2 * glatt(5, 13, y - an(linie, x) - 5)), 0.8, i, { form: 1 });
  }
}

/** Bäume am Hang und am Ufer, von hinten nach vorn. */
function gehoelz(s: Stimmung, z: Bild, linie: Float32Array): void {
  const r = zufall(71), orte = Array.from({ length: 210 }, (): P2 => { const x = 560 + r() * 900; return [x, an(linie, x) + 16 + r() * 110]; }).filter(([x, y]) => fbm(x / 60, y / 40, 2, 9) > 0.47 && y < 862 && !(x > 1070 && x < 1210 && y < 800));
  for (const [i, [x, y]] of orte.sort((a, b) => a[1] - b[1]).entries()) {
    const h = 26 + r() * 30 + (y - 700) * 0.12, lx = klemme((s.sonne.x - x) / 260, -1, 1);
    if (r() < 0.55) tanne(z, x, y, h * 1.4, h * 0.36, WALD2, lx, i * 7);
    else rundbaum(z, x, y, h, WALD2, [lx, -0.5], i * 11);
  }
}

function mitte(s: Stimmung, welt: Bild): Bild {
  const z = new Bild(W, H), linie = kamm(HUEGEL, 9, 41), ufer = kamm([[0, 862], [300, 872], [620, 862], [900, 874], [1200, 866], [1500, 872], [1800, 860], [W, 866]], 6, 44).map((v, x) => Math.max(v, an(linie, x) - 24));
  const seiten = waldkamm(s, [[0, 700], [240, 742], [480, 800], [700, 850], [1330, 850], [1560, 806], [1760, 752], [W, 706]], 20, { hoehe: 62, dicht: 1.1, farben: WALD2, seed: 47, dunst: 0.1, tiefe: 230, bis: 872, hoch: (x) => 0.7 + 0.7 * glatt(420, 60, Math.min(x, W - x)) });
  lege(z, seiten, 0, 0);
  nebel(z, s, [812, 26, 0.5], 27, (x) => 0.4 + 0.6 * glatt(1240, 1500, x));
  const burg = koenigsburg(MITTE, GRUND, { stein: STEIN, dach: SCHINDEL, tuch: TUCH, fenster: hex('#ffd27a') }, 1, (b) => bruecke(b, [1130, 746], [1880, 800], 5, 882));
  verdunste(burg.bau, s, (_x, y) => 0.07 + 0.08 * glatt(540, 700, y), 0, 760);
  const fels = new Bild(W, H);
  burgberg(fels, linie);
  gehoelz(s, fels, linie);
  weg(fels, linie);
  lege(z, burg.bau, 0, 0);
  lege(z, fels, 0, 0);
  for (const [x, y, k, g] of FEUER) schein(z, x, y, g, hex('#ffa94e'), k, 0.5);
  strahlen(s, z, 0.26, { weit: 560, kegel: [Math.PI * 0.72, 0.9], seed: 35 });
  uferwiese(z, ufer);
  wasser(z, zusammen(welt, z), { linie: ufer, farbe: hex('#1c4650'), k: 0.22, tief: 0.52, glanz: hex('#ffd694'), seed: 303, bahnen: [{ x: 1460, f: hex('#ffd894'), k: 1.5, b: 90 }, { x: 1130, f: hex('#ffc070'), k: 0.5, b: 30 }], streck: 2.05 });
  return z;
}

/** Licht vor Tor und Fenstern. */
const FEUER: [number, number, number, number][] = [[1138, 694, 0.6, 62], [1068, 402, 0.4, 46], [944, 430, 0.3, 40], [936, 514, 0.32, 46], [964, 514, 0.32, 46], [1078, 510, 0.32, 46], [936, 558, 0.32, 46], [988, 558, 0.32, 46]];

/** Schmale Wiese am Ufer mit überhängendem Gras und Steinen. */
function uferwiese(z: Bild, ufer: Float32Array): void {
  const r = zufall(81), hell = (x: number) => 0.16 + 0.5 * glatt(500, 1500, x) * glatt(2050, 1700, x);
  for (let i = 0; i < 9000; i++) {
    const x = r() * W, d = r(), y = an(ufer, x) - 16 * d + 4, k = hell(x) * (0.4 + fbm(x / 40, y / 8, 2, 5));
    strich(z, x, y, 1.5 + (r() - 0.5) * 0.9, 3 + r() * 6, 0.8 + r() * 0.7, reihe(GRAS, k * (0.55 + 0.5 * r())), 0.9, i, { form: 1 });
  }
  for (let i = 0; i < 60; i++) {
    const x = r() * W, g = 4 + r() ** 2 * 15, y = an(ufer, x) + 3;
    for (let k = 0; k < 9; k++) strich(z, x + (r() - 0.5) * g * 0.7, y - g * (0.15 + r() * 0.4), (r() - 0.5) * 0.7, g * (0.5 + r() * 0.4), g * 0.2, reihe(FELS, 0.1 + hell(x) * (0.3 + k * 0.09)), 0.9, i * 9 + k, { form: 2 });
  }
}

function vorn(s: Stimmung): Bild {
  const z = new Bild(W, H), dunkel = (f: RGB[], k: number) => f.map((c) => mix3(c, s.vorn[1], k));
  stamm(z, s, { x: 96, b: 150, y0: 1010, y1: -10, n: 20, seed: 3 }, RINDE, MOOS, 0.9);
  stamm(z, s, { x: 318, b: 74, y0: 996, y1: -10, n: -26, seed: 9 }, RINDE, MOOS, 0.8);
  stamm(z, s, { x: 1938, b: 120, y0: 1010, y1: -10, n: 26, seed: 14 }, RINDE, MOOS, 0.7);
  const krone = streue(150, [-60, -40, 640, 250], (x, y) => 1 - glatt(0.55, 1, x / 640 + y / 620) - glatt(120, 260, y - 60 * fbm(x / 80, 1, 2, 4)) * 0.8, [34, 74], 51);
  dach(z, s, krone, LAUB, 6, (x) => 0.6 + 0.55 * glatt(120, 560, x), 5);
  const rechts = streue(60, [1720, -40, 2070, 190], (x, y) => glatt(1700, 1960, x) * (1 - glatt(60, 200, y)), [30, 60], 52);
  dach(z, s, rechts, dunkel(LAUB, 0.35), 6, () => 0.7, 6);
  const r = zufall(91), boden = kamm([[0, 936], [260, 962], [470, 1010], [700, 1056], [1000, 1086], [1300, 1072], [1560, 1036], [1760, 986], [W, 950]], 16, 93);
  const f = verlauf([[0, s.vorn[1]], [1, s.vorn[0]]], 0.5);
  z.fuelle((x, y) => { const d = y - boden[x]; return d > 0 ? [...mix3(f, s.vorn[0], glatt(0, 90, d)), klemme(d)] as [number, number, number, number] : null; });
  for (let i = 0; i < 300; i++) { const x = r() * W; bueschel(z, x, an(boden, x) + 6, 16 + r() * 26, 9, GRAS, 0.2 + 0.7 * glatt(500, 1200, x) * glatt(1980, 1500, x), i); }
  schilf(z, s.vorn, [[60, 240, 250, 90], [1950, 200, 290, 100], [1640, 170, 110, 44], [430, 170, 120, 44]], [[150, 330, 30], [1830, 350, -36], [1890, 290, -10], [1770, 250, -26]], 909);
  return z;
}

export function male(): Szene {
  const z = szene(), s = ABEND;
  z.hinten = hinten(s);
  z.mitte = mitte(s, z.hinten);
  z.vorn = vorn(s);
  return abschluss(s, z);
}
