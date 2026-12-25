// Ladebild „mine“: beleuchteter Stollenmund mit Erzlore, Gleis bis vor den Betrachter, Gerüste und Förderrad im Staub.
import { Bild, fbm, glatt, hex, klemme, lege, mix3, strich, reihe, zufall, zug } from '../../core';
import { fels, funken, zapfenform, zapfenreihe } from './cavern';
import { blitz } from './crystals';
import { abschluss } from './finish';
import { an, kamm } from './land';
import { koerper } from './relief';
import { himmel, strahlen } from './sky';
import { H, MX, nebel, schein, szene, verdunste, W, type P2, type Stimmung, type Szene } from './stage';
import { balken, eisenband, gleis, helle, kreis, lampe, lampenlicht, lore, rad, type Lampe } from './timber';

const R = (s: string) => s.split(' ').map(hex);
const STAUB: Stimmung = {
  himmel: [[0, hex('#120e10')], [0.3, hex('#2c2220')], [0.6, hex('#5e4632')], [0.85, hex('#96703e')], [1, hex('#b8894a')]], horizont: 800,
  sonne: { x: MX, y: 620, r: 1, farbe: hex('#fff0c0'), hof: hex('#ffbc5c'), hofR: 300, kern: 0 },
  wolke: R('#2c2220 #96703e'), wolkeDeck: 0.4, dunst: hex('#6a4e34'), dunstSonne: hex('#e8aa56'), dunstR: 430,
  strahl: hex('#ffcc7a'), glanz: hex('#ffe0a0'), vorn: R('#0a0709 #161012 #2a1f1c'), bluete: 1.05, vign: 0.5, saett: 1.06, kontrast: 1.12, ruhe: 0.38, still: [1, 1, 1],
};
const STEIN = R('#0e0b10 #221b20 #463830 #7e6040 #c89850 #ffdc94'), HOLZ = R('#0f090a #2a1a14 #5a3820 #966030 #dc9c4c #ffe0a0'), EISEN = R('#0a0a10 #20202a #44424a #7c7068 #d0aa78 #fff0d0');
const GOLD = R('#4a2408 #8c5010 #d08c1c #ffc83c #ffec90 #fffbe0'), GLUT = hex('#ffb04c'), HEISS = hex('#ffd890');
const LAMPEN: Lampe[] = [[MX, 650, 190, 0.6], [842, 566, 150, 0.42], [1174, 566, 150, 0.42]];

/** Galgen mit Laterne auf der Brücke: Pfosten ab (x, fuss), Arm nach rechts. */
function galgen(z: Bild, x: number, fuss: number, oben: number, l: Lampe[]): void {
  balken(z, [x, fuss], [x, oben - 10], 9, HOLZ, l, 81);
  balken(z, [x - 12, oben], [x + 46, oben], 8, HOLZ, l, 82);
  balken(z, [x + 2, oben + 32], [x + 28, oben + 3], 5, HOLZ, l, 83);
}

/** Gerüstturm der Ferne. */
function geruest(z: Bild, x: number, y0: number, y1: number, b: number, l: Lampe[]): void {
  const n = Math.round((y1 - y0) / (b * 1.5)), h = (y1 - y0) / n, d = b * 0.09;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) balken(z, [x - (s * b) / 2, y0 + i * h], [x + (s * b) / 2, y0 + (i + 1) * h], d * 0.8, HOLZ, l, i);
  for (let i = 0; i <= n; i++) balken(z, [x - b * 0.62, y0 + i * h], [x + b * 0.62, y0 + i * h], d * 1.2, HOLZ, l, i + 9);
  for (const s of [-1, 1]) balken(z, [x + (s * b) / 2, y0 - 8], [x + (s * b) / 2, y1], d * 1.6, HOLZ, l, 3 + s);
}

/** Brücke auf Böcken mit Geländer. */
function steg(z: Bild, x0: number, x1: number, y: number, fuss: number, l: Lampe[]): void {
  const n = Math.round((x1 - x0) / 92);
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; for (const s of [-1, 1]) balken(z, [x + s * 6, y], [x + s * 26, fuss], 9, HOLZ, l, i * 2 + s); balken(z, [x - 18, (y + fuss) / 2], [x + 18, (y + fuss) / 2], 6, HOLZ, l, i); if (i < n) balken(z, [x + 8, y + 8], [x + (x1 - x0) / n - 10, (y + fuss) / 2 + 36], 6, HOLZ, l, i + 40); balken(z, [x, y], [x, y - 34], 5, HOLZ, l, i + 60); }
  balken(z, [x0 - 20, y], [x1 + 20, y], 13, HOLZ, l, 7);
  balken(z, [x0 - 20, y - 32], [x1 + 20, y - 32], 5, HOLZ, l, 8);
}

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [], 830), decke = kamm([[0, 260], [330, 200], [700, 130], [MX, 110], [1330, 140], [1700, 210], [W, 270]], 50, 5), fernl: Lampe[] = [[MX, 560, 420, 0.5]];
  const weit = new Bild(W, H);
  for (const [x, y0, b] of [[520, 330, 70], [700, 420, 52], [1290, 380, 60], [1500, 300, 74]]) geruest(weit, x, y0, 940, b, fernl);
  verdunste(weit, s, (_x, y) => 0.62 + 0.25 * glatt(500, 840, y));
  lege(z, weit, 0, 0);
  strahlen(s, z, 0.35, { weit: 640, ab: 120, fein: 7, seed: 35 });
  const nah = new Bild(W, H), l: Lampe[] = [[MX, 560, 420, 0.5], [522, 500, 130, 0.6], [1556, 510, 130, 0.6]];
  rad(nah, 1556, 330, 132, 10, HOLZ, l);
  for (const q of [-1, 1]) { balken(nah, [1556, 330], [1556 + q * 140, 940], 17, HOLZ, l, 5 + q); balken(nah, [1556 + q * 60, 580], [1556 - q * 100, 780], 9, HOLZ, l, 15 + q); }
  balken(nah, [1470, 600], [1642, 600], 11, HOLZ, l, 3);
  balken(nah, [1518, 446], [1594, 446], 9, HOLZ, l, 4);
  steg(nah, 190, 800, 580, 940, l);
  galgen(nah, 484, 580, 440, l);
  for (const [x, i] of [[330, 1], [452, 2], [574, 3]]) lore(nah, x, 578, 0.52, { holz: HOLZ, eisen: EISEN, stein: STEIN, gold: GOLD }, l, i * 7);
  const za = zapfenform(zapfenreihe(8, 30, [0, W], (x) => an(decke, x) - 14, [30, 150])), rand = (x: number, y: number) => 250 + 70 * Math.sin(y / 130 + (x < MX ? 0 : 2)) + (fbm(y / 90, x < MX ? 2 : 7, 3, 4) - 0.5) * 130 - Math.min(x, W - x);
  verdunste(nah, s, (_x, y) => 0.24 + 0.4 * glatt(560, 850, y));
  lege(z, nah, 0, 0);
  const wand = new Bild(W, H);
  fels(wand, (x, y) => Math.max(an(decke, x) - y, za(x, y), rand(x, y)), STEIN, lampenlicht([[MX, 560, 800, 0.85], ...l.slice(1)]), { rund: 16, rau: 1.1, seed: 9, grund: 0, falten: [64, 130] });
  verdunste(wand, s, (_x, y) => 0.2 + 0.3 * glatt(400, 850, y));
  lege(z, wand, 0, 0);
  // Jede Laterne hängt an etwas: am Galgen, am Querholz des Förderrads, sonst an der Decke
  for (const [x, y, k, oben] of [[522, 496, 0.7, 444], [1556, 510, 0.7, 450], [250, 470, 0.7, 90], [1770, 560, 0.7, 90]]) lampe(z, x, y, k, y - 34 * k - oben, EISEN, GLUT, 1.2);
  nebel(z, s, [800, 60, 0.6], 22);
  return z;
}

const HUEGEL: P2[] = [[230, 960], [380, 872], [460, 760], [570, 664], [610, 560], [730, 466], [870, 414], [MX, 392], [1170, 420], [1290, 486], [1366, 600], [1500, 694], [1590, 820], [1760, 960]];

/** Felsbuckel mit dem Stollenmund und Goldadern. */
function berg(z: Bild): void {
  const linie = kamm([[0, 1200], ...HUEGEL, [W, 1200]], 34, 31), r = zufall(3), l: Lampe[] = [[MX, 650, 260, 0.4], [842, 566, 250, 0.5], [1174, 566, 250, 0.5]];
  fels(z, (x, y) => Math.min(y - an(linie, x), Math.max(Math.abs(x - MX) - 128, 540 - y)), STEIN, lampenlicht(l, 90), { rund: 16, rau: 1.35, seed: 13, grund: 0.05, falten: [78, 90], strich: [16, 3.2], feld: [210, 360, 1790, 960] });
  // Goldadern: verästelte Risse mit Körnern
  const ader = (x: number, y: number, w: number, n: number, dick: number) => {
    for (let i = 0; i < n; i++) {
      const l = 7 + r() * 9, a = x + Math.cos(w) * l, b = y + Math.sin(w) * l, g = dick * (0.35 + r() * 0.9) * (1 - i / n) * Math.min(1, (i + 1) / 5), k = helle(l3)(x, y);
      if (Math.abs(a - MX) > 185 && b > an(linie, a) + 12 && b < 860) {
        zug(z, [[x, y + 1.5, g * 1.7], [a, b + 1.5, g * 1.4]], () => reihe(STEIN, 0), 0.6);
        zug(z, [[x, y, g], [a, b, g * 0.7]], () => reihe(GOLD, 0.16 + k * 0.55 + r() * 0.2));
        if (r() < 0.5) zug(z, [[x, y - g * 0.4, g * 0.3], [a, b - g * 0.3, g * 0.2]], () => reihe(GOLD, 0.5 + k * 0.6), 0.8);
        if (r() < 0.05) blitz(z, a, b, 5 + r() * 7, [1.1, 1, 0.7], 0.8);
        if (r() < 0.16 && dick > 1.2) ader(a, b, w + (r() < 0.5 ? 0.9 : -0.9), n * 0.5 | 0, dick * 0.6);
      }
      [x, y, w] = [a, b, w + (r() - 0.5) * 0.9];
    }
  }, l3: Lampe[] = [[MX, 600, 420, 0.8]];
  for (const [x, y, w] of [[640, 560, 1.2], [560, 740, 0.3], [730, 700, 2.2], [1260, 500, 1.1], [1390, 660, 1.6], [1470, 760, 2.6], [1240, 730, 0.5]]) ader(x, y, w, 22, 2.6);
}

/** Stollen: Rahmen hinter Rahmen, hinten glüht Licht. */
function stollen(z: Bild): void {
  const b = new Bild(W, H).fuelle((x, y) => {
    if (Math.abs(x - MX) > 150 || y < 520 || y > 880) return null;
    const d = Math.hypot((x - MX) / 1.05, (y - 660) * 0.8), n = fbm(x / 18, y / 22, 3, 5);
    return [...mix3(mix3(hex('#fff2c4'), hex('#f0983c'), glatt(4, 58, d)), hex('#1c100c'), glatt(30, 128, d + (n - 0.5) * 40)), 1] as [number, number, number, number];
  });
  lege(z, b, 0, 0);
  for (const [g, y, dick, k] of [[44, 640, 8, 1], [66, 618, 11, 0.8], [94, 590, 16, 0.6]]) {
    const l: Lampe[] = [[MX, 650, 120, k]];
    for (const s of [-1, 1]) balken(z, [MX + s * g, y], [MX + s * g * 1.08, 700 + g * 1.1], dick, HOLZ, l, g + s);
    balken(z, [MX - g * 1.2, y], [MX + g * 1.2, y], dick * 1.15, HOLZ, l, g + 5);
  }
}

function mitte(s: Stimmung): Bild {
  const z = new Bild(W, H), boden = kamm([[0, 902], [300, 880], [620, 846], [MX, 826], [1400, 846], [1720, 884], [W, 906]], 12, 41), r = zufall(8);
  stollen(z);
  berg(z);
  const weg = (x: number, y: number) => 0.5 * Math.exp(-(((x - MX) / (120 + (y - 820) * 0.9)) ** 2)) * glatt(1080, 830, y) - 0.12 * glatt(930, 1100, y);
  fels(z, (x, y) => y - an(boden, x), STEIN, lampenlicht([[MX, 640, 460, 0.7], [842, 600, 300, 0.4], [1174, 600, 300, 0.4]], 60), { rund: 8, rau: 0.55, seed: 21, grund: 0.05, falten: [90, 16], feld: [0, 800, W, H], ton: weg, strich: [18, 2.8] });
  // Portalrahmen
  for (const q of [-1, 1]) { balken(z, [MX + q * 146, 520], [MX + q * 156, 862], 42, HOLZ, LAMPEN, 21 + q, 0.14); for (const y of [560, 800]) eisenband(z, MX + q * (147 + (y - 520) * 0.03), y, 50, 17, EISEN, LAMPEN); balken(z, [MX + q * 140, 610], [MX + q * 70, 534], 20, HOLZ, LAMPEN, 31 + q, 0.12); }
  balken(z, [MX - 206, 512], [MX + 206, 512], 50, HOLZ, LAMPEN, 25, 0.16);
  for (const q of [-1, 1]) eisenband(z, MX + q * 120, 486, 18, 52, EISEN, LAMPEN);
  schild(z);
  gleis(z, (t) => MX + 26 * t * t, [812, 22], [1150, 170], HOLZ, EISEN, [[MX, 760, 240, 0.8], [842, 700, 260, 0.2], [1174, 700, 260, 0.2]]);
  for (let i = 0; i < 70; i++) {
    const q = i % 2 ? 1 : -1, x = MX + q * (190 + r() ** 1.4 * 640), g = 6 + r() * 20, y = an(boden, x) + 6 + r() * 60;
    koerper(z, Array.from({ length: 7 }, (_v, j): P2 => { const w = (j / 7) * 6.283, d = g * (0.7 + r() * 0.5); return [x + Math.cos(w) * d, y + Math.sin(w) * d * 0.75]; }), i % 9 === 0 ? GOLD : STEIN, lampenlicht([[MX, 620, 460, 0.8]], 60), { rund: g * 0.26, rau: 0.5, seed: i, grund: i % 9 === 0 ? 0.24 : 0.08, strich: [6, 1.6] });
  }
  lore(z, MX + 6, 936, 1.12, { holz: HOLZ, eisen: EISEN, stein: STEIN, gold: GOLD }, [[MX - 200, 600, 420, 0.65], [MX + 160, 600, 420, 0.65]], 77);
  strahlen(s, z, 0.3, { von: [MX, 640], weit: 380, ab: 50, fein: 7, seed: 35 });
  for (const q of [-1, 1]) lampe(z, MX + q * 176, 584, 1.15, 26, EISEN, GLUT, 1.5);
  schein(z, MX, 660, 230, HEISS, 0.5, 0.25);
  nebel(z, s, [872, 26, 0.3], 41, (x) => glatt(180, 560, Math.abs(x - MX)));
  funken(z, 130, [560, 300, 1460, 880], [1.1, 0.85, 0.45], 5);
  return z;
}

/** Schild mit gekreuzten Hacken über dem Tor. */
function schild(z: Bild): void {
  const x = MX, y = 470, l: Lampe[] = [[842, 566, 260, 0.7], [1174, 566, 260, 0.7]];
  balken(z, [x - 62, y], [x + 62, y], 62, HOLZ, l, 51, 0.2);
  for (const q of [-1, 1]) {
    balken(z, [x - q * 34, y + 24], [x + q * 30, y - 20], 6, HOLZ, l, 52 + q, 0.5);
    for (const [d, t] of [[0, 0.3], [-1.2, 0.86]]) strich(z, x + q * 31, y - 19 + d, q * 0.75, 22, d ? 1.6 : 4, reihe(EISEN, t), 1, 3, { form: 1, kr: 0.7, var: 0 });
  }
  for (const q of [-1, 1]) for (const v of [-24, 24]) kreis(z, x + q * 54, y + v, 3, reihe(EISEN, 0.6));
}

function vorn(): Bild {
  const z = new Bild(W, H), l: Lampe[] = [[330, 330, 330, 0.62], [1690, 330, 330, 0.62], [MX, 640, 560, 0.4]], boden = kamm([[0, 936], [240, 976], [500, 1040], [760, 1096], [MX, 1122], [1300, 1094], [1560, 1036], [1800, 970], [W, 930]], 18, 93), r = zufall(12);
  balken(z, [-20, 70], [W + 20, 64], 104, HOLZ, l, 71, 0.05);
  for (const [x, b] of [[88, 118], [W - 84, 124]]) {
    const q = x < MX ? 1 : -1;
    balken(z, [x + q * 20, 410], [x + q * 330, 96], 48, HOLZ, l, 73 + q, 0.05);
    balken(z, [x, 90], [x - q * 6, 1080], b, HOLZ, l, 75 + q, 0.05);
    for (const y of [180, 500, 860]) eisenband(z, x, y, b + 12, 30, EISEN, l);
    eisenband(z, x + q * 250, 14, 34, 108, EISEN, l);
  }
  z.fuelle((x, y) => { const d = y - boden[x]; return d > 0 ? [...mix3(STEIN[1], STEIN[0], glatt(0, 90, d)), klemme(d)] as [number, number, number, number] : null; });
  for (let i = 0; i < 90; i++) {
    const x = r() * W, g = 10 + r() * 30 * glatt(120, 800, Math.abs(x - MX)), y = an(boden, x) + 6 + r() * 12;
    koerper(z, Array.from({ length: 7 }, (_v, j): P2 => { const w = (j / 7) * 6.283, d = g * (0.7 + r() * 0.5); return [x + Math.cos(w) * d, y + Math.sin(w) * d * 0.7]; }), STEIN, lampenlicht([[MX, 640, 760, 0.55], [330, 330, 700, 0.3], [1690, 330, 700, 0.3]], 40), { rund: g * 0.24, rau: 0.6, seed: i + 200, grund: 0 });
  }
  for (const [x, n] of [[330, 190], [1690, 210]]) lampe(z, x, 330, 2, n, EISEN, GLUT, 1.5);
  return z;
}

export function male(): Szene {
  const z = szene(), s = STAUB;
  z.hinten = hinten(s);
  z.mitte = mitte(s);
  z.vorn = vorn();
  return abschluss(s, z);
}
