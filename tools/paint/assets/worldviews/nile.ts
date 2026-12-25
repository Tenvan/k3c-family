// Weltbild „nil“: drei Pyramiden im Abendrot, Sphinx und Tempel am Ufer, Segel auf dem Fluss, vorn Palmen und Papyrus.
import { Bild, fbm, glatt, hex, klemme, lege, mix3, reihe, strich, zufall } from '../../core';
import { abschluss } from './finish';
import { an, kamm } from './land';
import { feluke, pyramide, sphinx, tempel } from './nileBuildings';
import { palme, papyrus } from './palms';
import { bueschel } from './plants';
import { relief, richtlicht } from './relief';
import { himmel, schwarm, strahlen } from './sky';
import { H, nebel, schein, szene, verdunste, W, zusammen, type P2, type P3, type Stimmung, type Szene } from './stage';
import { wasser } from './water';

const R = (s: string) => s.split(' ').map(hex);
const GLUT: Stimmung = {
  himmel: [[0, hex('#2c2a58')], [0.2, hex('#6a3a66')], [0.4, hex('#b84e58')], [0.58, hex('#ec7440')], [0.76, hex('#ffa544')], [1, hex('#ffc862')]], horizont: 740,
  sonne: { x: 742, y: 560, r: 92, farbe: hex('#fff0b8'), hof: hex('#ffb040'), hofR: 380, kern: 0.7 },
  wolke: R('#5a3a62 #8a4462 #c85650 #f27c44 #ffb056 #ffe29a'), wolkeDeck: 0.85, dunst: hex('#e08a5a'), dunstSonne: hex('#ffc866'), dunstR: 560,
  strahl: hex('#ffb04a'), glanz: hex('#ffdc8c'), vorn: R('#110d18 #1e1826 #342a38'), bluete: 1, vign: 0.42, saett: 1.08, kontrast: 1.07, ruhe: 0.34, still: [1, 1.7, 1.6],
};
const STEIN = R('#3a2440 #6a3a4c #a85e48 #e09448 #ffc466 #ffe9a8'), SAND = R('#3c2440 #6e3c4a #b06844 #e69a4c #ffcc70 #ffe8a8');
const PALME = R('#0b1420 #16282c #2c4430 #6a6a30 #c8983c #ffd668'), RINDE = R('#160f18 #30202a #5a3a30 #a8643a #f4a850'), GRAS = R('#121c20 #263a28 #58602c #b08c38 #ffd060');
const TUCH = R('#1c3a6a #2f64a0 #e0a848'), BOOT = { segel: R('#6a3c50 #a86458 #e8a46a #ffd89a #fff2cc'), holz: R('#1c1018 #3e2424 #7a482e #c8803e') };

/** Dünenzug: weiche Wellen, die Lichtseite glüht. */
function duene(s: Stimmung, z: Bild, p: P2[], seed: number, dunst: number, bis: number): void {
  const linie = kamm(p, 5, seed), b = new Bild(W, H), y0 = Math.floor(Math.min(...linie)) - 2;
  relief(b, {
    feld: { x0: 0, y0, w: W, h: bis - y0 }, farben: SAND, licht: richtlicht([-0.7, -0.35, 0.5], 0.62), grund: 0.14, strich: [18, 2.6], seed, korn: 0.07,
    hoehe: (x, y) => fbm(x / 210 + y / 120, y / 60, 3, seed) * 56 + fbm(x / 60 + y / 14, y / 9, 2, seed + 2) * 5, deck: (x, y) => klemme(y - an(linie, x)),
  });
  verdunste(b, s, (x, y) => dunst * (1 - 0.7 * glatt(0, 110, y - linie[x])), 0, bis);
  lege(z, b, 0, 0);
}

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [
    { x: 420, y: 190, b: 420, h: 56, seed: 31, deck: 0.85 }, { x: 1230, y: 120, b: 460, h: 60, seed: 32, deck: 0.8 }, { x: 1740, y: 262, b: 380, h: 54, seed: 33 }, { x: 960, y: 292, b: 330, h: 34, seed: 34, k: 0.04 },
    { x: 330, y: 392, b: 350, h: 36, seed: 35, k: 0.06 }, { x: 1640, y: 420, b: 300, h: 26, seed: 36, k: 0.06 }, { x: 640, y: 508, b: 240, h: 16, seed: 37, k: 0.1, deck: 0.7 },
  ], 760);
  schwarm(s, z, [1420, 236], 7, hex('#3a2238'), 8);
  const klein = new Bild(W, H);
  pyramide(klein, 1530, 716, 420, 262, STEIN, -1, { kante: 0.7, lage: 6, seed: 5 });
  pyramide(klein, 1800, 722, 150, 92, STEIN, -1, { kante: 0.7, lage: 4, seed: 6 });
  pyramide(klein, 1900, 726, 120, 74, STEIN, -1, { kante: 0.7, lage: 4, seed: 7 });
  verdunste(klein, s, (_x, y) => 0.42 + 0.4 * glatt(560, 722, y));
  lege(z, klein, 0, 0);
  strahlen(s, z, 0.2, { weit: 760, ab: 110, kegel: [-Math.PI / 2, 1.75], fein: 6 });
  duene(s, z, [[0, 640], [180, 668], [400, 706], [700, 722], [1100, 724], [1500, 716], [1760, 700], [W, 676]], 41, 0.5, 840);
  return z;
}

const BOOTE: [number, number, number, number, number][] = [[1070, 918, 1, 1, -1], [1288, 896, 0.6, -1, -1], [470, 900, 0.62, 1, 1]];
const HAIN: P3[] = [[90, 846, 150], [150, 850, 210], [236, 850, 170], [300, 846, 150], [350, 852, 190], [408, 856, 140], [980, 858, 104], [1016, 860, 128], [1240, 858, 118], [1276, 862, 146], [1690, 850, 170], [1742, 852, 200], [1790, 850, 150], [1860, 848, 220], [1920, 846, 170]];

function mitte(s: Stimmung, welt: Bild): Bild {
  const z = new Bild(W, H), gross = new Bild(W, H), ufer = kamm([[0, 856], [300, 866], [640, 878], [1000, 884], [1400, 878], [1700, 866], [W, 854]], 7, 44);
  pyramide(gross, 1120, 742, 720, 452, STEIN, -1, { kante: 0.72, lage: 9.5, kappe: true, seed: 3 });
  pyramide(gross, 566, 748, 350, 214, STEIN, 1, { kante: 0.3, lage: 6, seed: 4 });
  verdunste(gross, s, (x, y) => 0.1 + 0.42 * glatt(560, 744, y) + 0.14 * glatt(900, 560, x), 0, 800);
  lege(z, gross, 0, 0);
  strahlen(s, z, 0.24, { weit: 620, ab: 110, kegel: [0, 1.2], fein: 6 });
  duene(s, z, [[0, 742], [260, 752], [520, 764], [800, 758], [1060, 768], [1340, 756], [1640, 748], [W, 736]], 47, 0.24, 892);
  nebel(z, s, [764, 16, 0.4], 25);
  const r = zufall(17);
  for (const [i, [x, y, h]] of HAIN.entries()) {
    palme(z, x, y, h, (r() - 0.45) * h * 0.4, PALME, RINDE, [x > 742 ? -1 : 1, -0.3], i * 5 + 2);
    bueschel(z, x, y + 6, 18, 14, GRAS, 0.6, i);
  }
  sphinx(z, 770, 842, 1.25, STEIN, -0.45);
  lege(z, tempel(1470, 846, 1.02, STEIN, -1, TUCH, [1.1, 0.62, 0.22]), 0, 0);
  schein(z, 1470, 822, 90, hex('#ff9c40'), 0.7, 0.4);
  uferrand(z, ufer);
  const boote = (b: Bild) => BOOTE.forEach(([x, y, k, zu, lx]) => feluke(b, x, y, k, zu, BOOT, lx)), mitBooten = zusammen(welt, z), see = new Bild(W, H);
  boote(mitBooten);
  wasser(see, mitBooten, { linie: ufer, farbe: hex('#5a3a5c'), k: 0.16, tief: 0.46, glanz: hex('#ffd888'), seed: 305, bahnen: [{ x: 742, f: hex('#ffe49a'), k: 2, b: 90 }, { x: 1470, f: hex('#ffae58'), k: 0.4, b: 30 }], streck: 1.9 });
  lege(z, see, 0, 0);
  boote(z);
  return z;
}

/** Grüner Saum am Fluss mit Schilf. */
function uferrand(z: Bild, ufer: Float32Array): void {
  const r = zufall(81);
  for (let i = 0; i < 9000; i++) {
    const x = r() * W, y = an(ufer, x) + 3 - r() * 15, k = (0.24 + 0.4 * Math.exp(-(((x - 742) / 520) ** 2))) * (0.4 + fbm(x / 40, y / 8, 2, 5));
    strich(z, x, y, 1.5 + (r() - 0.5) * 0.8, 3 + r() * 7, 0.8 + r() * 0.7, reihe(GRAS, k * (0.6 + 0.6 * r())), 0.9, i, { form: 1 });
  }
  for (let i = 0; i < 90; i++) {
    const x = r() * W;
    if (fbm(x / 70, 2, 2, 7) > 0.5) bueschel(z, x, an(ufer, x) + 4, 22 + r() * 22, 12, GRAS, 0.6, i);
  }
}

function vorn(s: Stimmung): Bild {
  const z = new Bild(W, H), r = zufall(12), boden = kamm([[0, 950], [240, 984], [480, 1046], [760, 1096], [1100, 1110], [1400, 1090], [1660, 1030], [1860, 974], [W, 950]], 14, 93);
  palme(z, 40, 1010, 560, -60, PALME, RINDE, [1, -0.3], 9);
  palme(z, 150, 1000, 760, 90, PALME, RINDE, [1, -0.3], 3);
  palme(z, 1900, 1000, 690, -110, PALME, RINDE, [-1, -0.3], 5);
  z.fuelle((x, y) => { const d = y - boden[x]; return d > 0 ? [...mix3(s.vorn[1], s.vorn[0], glatt(0, 80, d)), klemme(d)] as [number, number, number, number] : null; });
  for (let i = 0; i < 280; i++) { const x = r() * W; bueschel(z, x, an(boden, x) + 6, 16 + r() * 26, 9, GRAS, 0.2 + 0.6 * Math.exp(-(((x - 742) / 500) ** 2)), i); }
  papyrus(z, [[70, 250, 24], [190, 210, 30], [290, 160, 22], [120, 170, -20], [1880, 270, -30], [1960, 220, -14], [1760, 190, -30], [1660, 130, -16], [1820, 160, 16]], PALME, 14, 0);
  return z;
}

export function male(): Szene {
  const z = szene(), s = GLUT;
  z.hinten = hinten(s);
  z.mitte = mitte(s, z.hinten);
  z.vorn = vorn(s);
  return abschluss(s, z);
}
