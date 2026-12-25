// Weltbild „sengoku“: Pagode auf einer Felseninsel, großes Torii im See, Kirschblüten und Berge, die aus dem Nebel ragen.
import { Bild, fbm, glatt, hex, klemme, lege, mix3, reihe, strich, zufall, type RGB } from '../../core';
import { blueten, bluetenast, kirschbaum, kiefer } from './blossom';
import { abschluss } from './finish';
import { an, kamm } from './land';
import { bueschel } from './plants';
import { grat, relief, richtlicht } from './relief';
import { laterne, pagode, torii, type Farben } from './sengokuTower';
import { himmel, schwarm, strahlen } from './sky';
import { H, MX, nebel, schein, szene, verdunste, W, zusammen, type P2, type Stimmung, type Szene } from './stage';
import { wasser } from './water';

const R = (s: string) => s.split(' ').map(hex);
const FRUEH: Stimmung = {
  himmel: [[0, hex('#4a6a92')], [0.2, hex('#8496b4')], [0.42, hex('#cfb4bc')], [0.62, hex('#f2c4b0')], [0.8, hex('#fbd6b4')], [1, hex('#f6cdb4')]], horizont: 720,
  sonne: { x: 700, y: 300, r: 84, farbe: hex('#ffe9d2'), hof: hex('#ffb79a'), hofR: 330, kern: 0.5 },
  wolke: R('#8a86a4 #b09ab0 #dcaeb4 #f6c4b2 #ffdcc0 #fff2e0'), wolkeDeck: 0.7, dunst: hex('#d3bcc6'), dunstSonne: hex('#ffd9c0'), dunstR: 620,
  strahl: hex('#ffd8b4'), glanz: hex('#fff0de'), vorn: R('#121a28 #202a3c #3c4258'), bluete: 0.8, vign: 0.4, saett: 1.12, kontrast: 1.08, ruhe: 0.36, still: [1.6, 1.7, 1.4],
};
const BERGE: RGB[][] = [R('#9c9fbd #b7b0c6 #e2bfc4 #ffdcc8'), R('#74809f #9196b0 #c3a6b4 #ffd0ba'), R('#4c5d7a #687490 #a08a9c #f3b8a2')];
const FELS = R('#1c2434 #353f50 #5f6470 #9a8c88 #e8b89c #ffe0c4'), KIEFER = R('#0f2430 #1b3c40 #2f5a4c #648258 #c8b878'), GRAS = R('#1a2f34 #2f5046 #5a7a50 #a8ac66 #f0dc9a');
const FARBEN: Farben = {
  lack: R('#2a0f18 #6a1a20 #b2342a #e86a3e #ffb27a'), putz: R('#6f6478 #a4939c #dcc4b8 #ffeed8'), ziegel: R('#121c30 #243450 #44567a #8a86a0 #f0b8a0 #ffe4c8'),
  gold: R('#5a3612 #a86c24 #eab04a #ffe9a4'), stein: R('#232a3a #444c5c #787a84 #b8a49c #f4ccb0'), licht: hex('#ffd078'),
};
const BLUETE = R('#6a3654 #a85a7c #e08ca6 #ffbccb #ffe6ea #fffaf4');

/** Steile Nebelberge mit Kiefern auf dem Grat, unten im Dunst aufgelöst. */
function nebelberg(s: Stimmung, z: Bild, p: P2[], farben: RGB[], seed: number, dunst: number, tiefe: number): void {
  const linie = kamm(p, 26, seed), b = new Bild(W, H), r = zufall(seed), y0 = Math.floor(Math.min(...linie)) - 2;
  relief(b, {
    feld: { x0: 0, y0, w: W, h: 900 - y0 }, farben, licht: richtlicht([-0.75, -0.35, 0.5], 0.72), grund: 0.02, tiefe: 1.25, strich: [17, 3.4], seed, korn: 0.1,
    hoehe: (x, y) => grat(x / 66 + fbm(x / 80, y / 90, 2, seed) * 0.8, y / 330, 3, seed) * 60 + fbm(x / 22, y / 80, 3, seed + 4) * 12,
    deck: (x, y) => klemme(y - linie[x]),
  });
  for (let i = 0; i < 420; i++) {
    const x = r() * W, tief = r() ** 3 * 60, y = an(linie, x) + tief + 3, g = (5 + r() * 9) * (1.5 - dunst);
    if (fbm(x / 40, tief / 30, 2, seed + 8) < 0.5 || y > 650 - seed * 4 + dunst * 40) continue;
    for (let k = 0; k < 4; k++) strich(b, x + (r() - 0.5) * g, y - k * g * 0.42, (r() - 0.5) * 0.5, g * (0.9 - k * 0.17), g * 0.2, mix3(farben[0], KIEFER[1], 0.5), 0.8, i * 5 + k, { form: 1 });
  }
  verdunste(b, s, (x, y) => dunst + (1 - dunst) * glatt(20, tiefe, y - linie[x] + (fbm(x / 90, y / 30, 3, seed) - 0.5) * 90) * 0.98, 0, 900);
  lege(z, b, 0, 0);
}

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [
    { x: 330, y: 214, b: 330, h: 44, seed: 21, deck: 0.7 }, { x: 1010, y: 150, b: 420, h: 52, seed: 22, deck: 0.6 }, { x: 1640, y: 236, b: 360, h: 60, seed: 23, deck: 0.8 }, { x: 640, y: 352, b: 270, h: 26, seed: 24, k: 0.12 },
  ], 760);
  nebelberg(s, z, [[0, 420], [140, 300], [260, 420], [420, 470], [900, 520], [1180, 430], [1330, 262], [1430, 236], [1540, 330], [1700, 440], [1850, 330], [1930, 300], [W, 380]], BERGE[0], 5, 0.42, 250);
  nebel(z, s, [520, 34, 0.7], 21);
  nebelberg(s, z, [[0, 500], [90, 400], [180, 372], [280, 460], [400, 580], [640, 640], [1120, 640], [1480, 590], [1600, 420], [1690, 372], [1790, 470], [1900, 560], [W, 520]], BERGE[1], 9, 0.24, 240);
  nebel(z, s, [650, 40, 0.85], 22);
  nebelberg(s, z, [[0, 610], [130, 560], [240, 600], [400, 690], [700, 716], [1300, 716], [1560, 690], [1760, 590], [1880, 560], [W, 620]], BERGE[2], 13, 0.1, 200);
  nebel(z, s, [742, 34, 0.9], 23);
  schwarm(s, z, [1130, 210], 7, hex('#5a5068'), 4);
  strahlen(s, z, 0.2, { weit: 700, kegel: [Math.PI / 2, 1.3], ab: 90 });
  return z;
}

const INSEL: P2[] = [[560, 900], [640, 846], [720, 800], [800, 776], [900, 768], [1120, 768], [1210, 778], [1290, 808], [1370, 850], [1450, 900]];

/** Felseninsel mit Stufen, Laternen, Kiefern und Kirschen um die Pagode. */
function insel(z: Bild): void {
  const linie = kamm([[0, 1000], [540, 940], ...INSEL, [1480, 940], [W, 1000]], 8, 31), fels = new Bild(W, H);
  relief(fels, {
    feld: { x0: 540, y0: 755, w: 940, h: 150 }, farben: FELS, licht: richtlicht([-0.7, -0.5, 0.45], 0.78), grund: 0, tiefe: 1.2, strich: [12, 2.8], seed: 7,
    hoehe: (x, y) => grat(x / 74 + fbm(x / 60, y / 40, 2, 3) * 0.6, y / 120, 3, 7) * 62 + grat(x / 30, y / 16, 2, 12) * 7, deck: (x, y) => klemme(y - linie[x]), ton: (_x, y) => -0.12 * glatt(840, 880, y),
  });
  const r = zufall(33);
  for (let i = 0; i < 4200; i++) {
    const x = 580 + r() * 860, d = r() ** 1.7 * 74;
    if (fbm(x / 44, d / 22, 3, 14) + glatt(18, 0, d) * 0.5 < 0.52) continue;
    strich(fels, x, an(linie, x) + d, 1.5 + (r() - 0.5) * 1.2, 2 + r() * 4, 0.9 + r() * 0.8, reihe(GRAS, (0.2 + 0.45 * glatt(1300, 640, x)) * (0.5 + r() * 0.7)), 0.85, i, { form: 1 });
  }
  lege(z, fels, 0, 0);
  const lx = -1;
  for (const [x, y, k] of [[846, 802, 0.9], [1174, 804, 0.9]]) laterne(z, x, y, k, FARBEN, lx);
  kiefer(z, 1290, 838, 190, KIEFER, RINDE, lx, 5);
  kiefer(z, 1388, 866, 120, KIEFER, RINDE, lx, 8);
  kirschbaum(z, 730, 836, 190, BLUETE, RINDE, [-0.8, -0.5], 3);
  kirschbaum(z, 640, 866, 120, BLUETE, RINDE, [-0.8, -0.5], 6);
  kirschbaum(z, 1212, 826, 112, BLUETE, RINDE, [-0.8, -0.5], 12);
}
const RINDE = R('#141420 #2c2632 #54444c #987068 #f0b494');

function mitte(s: Stimmung, welt: Bild): Bild {
  const z = new Bild(W, H), turm = pagode(MX, 768, 1.16, FARBEN, -1);
  verdunste(turm, s, (_x, y) => 0.05 + 0.08 * glatt(560, 760, y), 0, 830);
  lege(z, turm, 0, 0);
  insel(z);
  for (const [x, y, g, k] of [[MX, 742, 120, 0.4], [MX, 640, 90, 0.3], [846, 760, 50, 0.7], [1174, 762, 50, 0.7]]) schein(z, x, y, g, hex('#ffb45e'), k, 0.4);
  nebel(z, s, [872, 16, 0.55], 41, (x) => 0.35 + 0.65 * glatt(260, 700, Math.abs(x - MX)));
  const ufer = new Float32Array(W).map((_v, x) => 880 + (fbm(x / 60, 3, 2, 8) - 0.5) * 6);
  torii(z, 1590, 902, 1.18, FARBEN.lack, hex('#1c1420'), -1);
  const bild = new Bild(W, H);
  wasser(bild, zusammen(welt, z), { linie: ufer, farbe: hex('#5f7f9c'), k: 0.14, tief: 0.42, glanz: hex('#ffeedd'), seed: 304, bahnen: [{ x: 700, f: hex('#fff0dc'), k: 1.3, b: 110 }, { x: MX, f: hex('#ffcf92'), k: 0.5, b: 40 }], streck: 2, ruhig: 0.25 });
  // Das Torii steht vor dem Ufer im Wasser: Wasser zuerst, dann noch einmal das Tor
  lege(z, bild, 0, 0);
  torii(z, 1590, 902, 1.18, FARBEN.lack, hex('#1c1420'), -1);
  const r = zufall(5);
  for (let i = 0; i < 260; i++) { const x = 300 + r() * 1300, y = 892 + r() ** 1.4 * 200; strich(z, x, y, 0, 1.6 + r() * 2.6, 0.8 + r() * 0.7, reihe(BLUETE, 0.6 + r() * 0.4), 0.85, i, { form: 2 }); }
  return z;
}

function vorn(s: Stimmung): Bild {
  const z = new Bild(W, H), boden = kamm([[0, 950], [200, 976], [420, 1030], [640, 1082], [900, 1112], [1200, 1110], [1500, 1078], [1760, 1020], [W, 976]], 14, 93), r = zufall(12);
  bluetenast(z, [-20, 120], [470, 250], 19, BLUETE, RINDE, 7);
  bluetenast(z, [-20, 20], [640, 110], 15, BLUETE, RINDE, 11);
  bluetenast(z, [W + 20, 60], [1470, 150], 17, BLUETE, RINDE, 17);
  bluetenast(z, [W + 20, 250], [1730, 330], 11, BLUETE, RINDE, 23);
  z.fuelle((x, y) => { const d = y - boden[x]; return d > 0 ? [...mix3(s.vorn[1], s.vorn[0], glatt(0, 80, d)), klemme(d)] as [number, number, number, number] : null; });
  for (let i = 0; i < 300; i++) { const x = r() * W; bueschel(z, x, an(boden, x) + 6, 14 + r() * 24, 9, GRAS, 0.24 + 0.5 * glatt(1300, 500, x), i); }
  blueten(z, 150, [0, 60, W, 1000], BLUETE, 77);
  return z;
}

export function male(): Szene {
  const z = szene(), s = FRUEH;
  z.hinten = hinten(s);
  z.mitte = mitte(s, z.hinten);
  z.vorn = vorn(s);
  return abschluss(s, z);
}
