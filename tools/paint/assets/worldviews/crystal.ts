// Ladebild „crystal“: Halle der Riesenkristalle, in der Mitte das leuchtende Herz über dem spiegelnden See.
import { Bild, fbm, glatt, hex, lege, strich, zufall, type RGB } from '../../core';
import { fels, funken, zapfenform, zapfenreihe } from './cavern';
import { blitz, kristall, strauss } from './crystals';
import { abschluss } from './finish';
import { an, kamm } from './land';
import { punktlicht } from './relief';
import { himmel, strahlen } from './sky';
import { H, MX, nebel, schein, szene, verdunste, W, zusammen, type P2, type Stimmung, type Szene } from './stage';
import { wasser } from './water';

const R = (s: string) => s.split(' ').map(hex);
const HERZ: P2 = [MX, 470];
const KLAR: Stimmung = {
  himmel: [[0, hex('#0c1238')], [0.3, hex('#15306e')], [0.6, hex('#1f62a4')], [0.85, hex('#3aa2c8')], [1, hex('#6cd0e0')]], horizont: 820,
  sonne: { x: HERZ[0], y: HERZ[1], r: 1, farbe: hex('#ecffff'), hof: hex('#5cd8f0'), hofR: 330, kern: 0 },
  wolke: R('#15306e #3aa2c8'), wolkeDeck: 0.4, dunst: hex('#2a6cb0'), dunstSonne: hex('#7ce4f4'), dunstR: 460,
  strahl: hex('#a8f4ff'), glanz: hex('#d4faff'), vorn: R('#060a20 #0c1636 #182c58'), bluete: 0.95, vign: 0.46, saett: 1.04, kontrast: 1.12, ruhe: 0.32, still: [3.4, 2, 0.9],
};
const BLAU = R('#0a1440 #143a80 #2070b8 #40b8e0 #a4f0fc #f8ffff'), LILA = R('#160e44 #3a2286 #6c44c8 #a886f0 #e0d0ff #fffcff'), TUERKIS = R('#062a40 #0c6078 #16a0a4 #5ce4d0 #c8fff0 #ffffff');
const STEIN = R('#070a22 #101a42 #1e3468 #34609a #68b0d8 #d8faff');
const farbe = (i: number): RGB[] => [BLAU, LILA, BLAU, TUERKIS][i % 4];

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [], 840), r = zufall(3), decke = kamm([[0, 150], [400, 110], [MX, 60], [1500, 100], [W, 160]], 40, 4);
  for (const [dunst, n, hoch, y] of [[0.7, 26, 330, 862], [0.4, 20, 470, 900]]) {
    const b = new Bild(W, H), ufer = kamm([[0, y - 46], [420, y - 20], [760, y + 6], [MX, y + 12], [1300, y + 4], [1600, y - 22], [W, y - 50]], 22, n);
    for (let i = 0; i < n; i++) {
      const x = ((i + r()) / n) * W, weg = glatt(120, 620, Math.abs(x - MX)), l = hoch * (0.25 + 0.85 * weg) * (0.6 + r() * 0.6);
      kristall(b, { x, y: y + 20, l, b: l * (0.06 + r() * 0.05), n: (r() - 0.5) * 0.36, seed: i * 3 + n, lx: x < MX ? 1 : -1, hell: 0.02 }, farbe(i));
    }
    for (let i = 0; i < 12; i++) { const x = ((i + r()) / 12) * W, l = hoch * 0.6 * glatt(60, 600, Math.abs(x - MX)) * (0.4 + r() * 0.7); if (l > 30) kristall(b, { x, y: an(decke, x) - 30, l, b: l * 0.09, n: Math.PI + (r() - 0.5) * 0.5, seed: i + n * 5, lx: x < MX ? -1 : 1 }, farbe(i + 1)); }
    fels(b, (x, y1) => Math.max(an(decke, x) - y1, y1 - an(ufer, x)), STEIN, (x, y1) => [punktlicht(...HERZ, 60, 1000, 0.8)(x, y1)], { rund: 12, rau: 0.6, seed: 5, feld: [0, 0, W, 960] });
    verdunste(b, s, (_x, y1) => dunst + (1 - dunst) * glatt(560, y, y1) * 0.5, 0, 960);
    lege(z, b, 0, 0);
    nebel(z, s, [y - 10, 26, 0.45], 21 + n);
  }
  strahlen(s, z, 0.5, { weit: 720, ab: 120, fein: 9, seed: 31 });
  return z;
}

const INSEL: P2[] = [[640, 900], [740, 852], [860, 826], [MX, 816], [1160, 826], [1280, 852], [1380, 900]];

function herz(z: Bild): void {
  const [x, y] = HERZ;
  strich(z, x, y + 30, 0, 26, 26, [1, 1, 1], 1, 1, { form: 2, var: 0 });
  // Sockel: dunkle Säulenkristalle, die das Herz tragen
  for (const [dx, l, b, n, i] of [[-96, 210, 26, -0.16, 1], [98, 196, 25, 0.18, 2], [-52, 262, 30, -0.07, 3], [54, 250, 30, 0.08, 4], [0, 292, 36, 0, 5]]) kristall(z, { x: x + dx, y: 836, l, b, n, seed: i, lx: -Math.sign(dx), hell: -0.06 }, BLAU);
  schein(z, x, y + 80, 240, hex('#7cecff'), 0.6, 0.3);
  const k: [number, number, number, number][] = [[-0.95, 170, 27, 1], [0.98, 164, 26, 3], [-1.7, 120, 21, 1], [1.72, 116, 21, 0], [2.5, 90, 18, 0], [-2.45, 92, 18, 3], [-0.5, 214, 31, 0], [0.52, 208, 31, 1], [0.02, 262, 38, 0]];
  k.forEach(([n, l, b, f], i) => kristall(z, { x: x + Math.sin(n) * 10, y: y + 40 - Math.cos(n) * 10, l, b, n, seed: 60 + i, glut: 0.3, hell: 0.04 }, farbe(f)));
  schein(z, x, y + 30, 200, hex('#a0f0ff'), 0.5, 0.3);
  strich(z, x, y + 42, 0, 30, 22, [1, 1, 1], 0.9, 2, { form: 2, var: 0 });
  schein(z, x, y + 30, 88, [1, 1, 1], 1.3, 0.7);
}

function mitte(s: Stimmung, welt: Bild): Bild {
  const z = new Bild(W, H), linie = kamm([[0, 1100], [600, 950], ...INSEL, [1420, 950], [W, 1100]], 8, 31), licht = (x: number, y: number) => [punktlicht(HERZ[0], HERZ[1] + 60, 120, 620, 0.85)(x, y)];
  herz(z);
  fels(z, (x, y) => y - an(linie, x), STEIN, licht, { rund: 9, rau: 1, seed: 7, falten: [70, 60], feld: [600, 790, 1420, 930] });
  for (const [x, y, l, n, i] of [[700, 890, 120, 5, 0], [820, 862, 86, 4, 1], [1320, 888, 130, 5, 3], [1190, 860, 92, 4, 1], [930, 850, 46, 4, 2], [1096, 850, 44, 3, 3], [640, 920, 60, 4, 1], [1384, 922, 62, 4, 0]]) {
    strauss(z, x, y, l, n, farbe(i), { seed: x, lx: x < MX ? 1 : -1, glut: 0.16, hell: 0.04 });
    schein(z, x, y - l * 0.3, l * 0.9, hex('#6cd8ff'), 0.35, 0.3);
  }
  strahlen(s, z, 0.3, { weit: 560, ab: 120, fein: 9, seed: 31 });
  nebel(z, s, [902, 14, 0.4], 41, (x) => 0.4 + 0.6 * glatt(260, 600, Math.abs(x - MX)));
  const ufer = new Float32Array(W).map((_v, x) => 906 + (fbm(x / 60, 3, 2, 8) - 0.5) * 6), bild = new Bild(W, H);
  wasser(bild, zusammen(welt, z), { linie: ufer, farbe: hex('#1a4c94'), k: 0.12, tief: 0.4, glanz: hex('#d8fcff'), seed: 304, bahnen: [{ x: MX, f: hex('#d0fbff'), k: 2, b: 90 }], streck: 1.85, ruhig: 0.35 });
  lege(z, bild, 0, 0);
  funken(z, 110, [520, 200, 1500, 860], [0.85, 1, 1], 5);
  for (const [x, y, g] of [[1010, 246, 34], [842, 392, 20], [1174, 360, 22], [712, 780, 16], [1330, 768, 18], [930, 560, 12], [1090, 600, 13]]) blitz(z, x, y, g, [0.9, 1, 1]);
  return z;
}

function vorn(): Bild {
  const z = new Bild(W, H), r = zufall(12), boden = kamm([[0, 900], [180, 946], [420, 1020], [700, 1086], [MX, 1112], [1350, 1086], [1640, 1016], [1850, 936], [W, 890]], 16, 93), decke = kamm([[0, 150], [330, 70], [700, 10], [MX, -30], [1350, 14], [1690, 80], [W, 150]], 30, 71);
  const licht = (x: number, y: number) => [punktlicht(HERZ[0], HERZ[1], 50, 1000, 0.6)(x, y)], za = zapfenform(zapfenreihe(19, 16, [30, W - 30], (x) => an(decke, x) - 16, [40, 130], (x) => glatt(250, 700, Math.abs(x - MX))));
  // Riesen am Rand, einwärts geneigt
  const riesen: [number, number, number, number, number, number][] = [[-10, 1010, 900, 62, 0.2, 0], [150, 1040, 760, 76, -0.05, 1], [300, 1050, 470, 50, 0.22, 0], [60, 1060, 420, 58, 0.34, 3], [W + 6, 1000, 860, 64, -0.22, 3], [1850, 1030, 800, 80, 0.03, 0], [1700, 1050, 520, 52, -0.2, 1], [1960, 1060, 430, 60, -0.36, 0]];
  riesen.forEach(([x, y, l, b, n, f], i) => kristall(z, { x, y, l, b, n, seed: 80 + i, lx: x < MX ? 1 : -1, hell: -0.1 }, farbe(f)));
  for (const [x, l, b, n, f] of [[220, 330, 40, Math.PI - 0.5, 0], [420, 210, 26, Math.PI - 0.25, 1], [1790, 350, 42, Math.PI + 0.46, 1], [1590, 220, 26, Math.PI + 0.3, 3], [600, 120, 16, Math.PI - 0.1, 0], [1420, 130, 17, Math.PI + 0.12, 0]]) kristall(z, { x, y: an(decke, x) - 30, l, b, n, seed: x | 0, lx: x < MX ? -1 : 1, hell: -0.08 }, farbe(f));
  fels(z, (x, y) => Math.max(an(decke, x) - y, za(x, y), y - an(boden, x)), STEIN, licht, { rund: 16, rau: 1.1, seed: 17, grund: 0, falten: [80, 90], strich: [17, 3.4], ton: (_x, y) => -0.1 * glatt(960, 1090, y) });
  for (let i = 0; i < 17; i++) { const x = i % 2 ? 40 + r() * 620 : W - 40 - r() * 620, l = 30 + r() * 80; strauss(z, x, an(boden, x) + 10, l, 3 + Math.floor(r() * 3), farbe(i), { seed: 200 + i, lx: x < MX ? 1 : -1, glut: 0.1 }); }
  for (const [x, y, g] of [[330, 590, 18], [1640, 560, 20], [500, 960, 12], [1500, 970, 12]]) blitz(z, x, y, g, [0.85, 0.95, 1], 0.7);
  return z;
}

export function male(): Szene {
  const z = szene(), s = KLAR;
  z.hinten = hinten(s);
  z.mitte = mitte(s, z.hinten);
  z.vorn = vorn();
  return abschluss(s, z);
}
