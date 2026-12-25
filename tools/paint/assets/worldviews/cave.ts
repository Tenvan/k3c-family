// Ladebild „cave“: Lichtschacht über einer Insel im unterirdischen See, alter Baum und Torbogen, Leuchtpilze.
import { Bild, fbm, glatt, hash2, hex, klemme, lege, mix3, reihe, strich, zufall, zug } from '../../core';
import { flaeche, pinsle, verband } from './build';
import { fels, funken, pilze, ranke, saeulenform, wasserfall, zapfenform, zapfenreihe } from './cavern';
import { abschluss } from './finish';
import { an, kamm } from './land';
import { bueschel, dach, stamm, streue } from './plants';
import { koerper, punktlicht, richtlicht } from './relief';
import { himmel, strahlen } from './sky';
import { H, MX, nebel, szene, verdunste, W, zusammen, type P2, type P3, type Stimmung, type Szene } from './stage';
import { wasser } from './water';

const R = (s: string) => s.split(' ').map(hex);
const TIEFE: Stimmung = {
  himmel: [[0, hex('#0c2226')], [0.3, hex('#1a4648')], [0.6, hex('#3a7a74')], [0.85, hex('#7fb8a4')], [1, hex('#a8d4bc')]], horizont: 800,
  sonne: { x: MX, y: 60, r: 1, farbe: hex('#fdffe8'), hof: hex('#d8f4c8'), hofR: 330, kern: 0 },
  wolke: R('#1a4648 #3a7a74 #a8d4bc'), wolkeDeck: 0.5, dunst: hex('#4a8a84'), dunstSonne: hex('#c4ecc8'), dunstR: 520,
  strahl: hex('#f2ffd0'), glanz: hex('#e4fff0'), vorn: R('#050d10 #0a181a #14282a'), bluete: 1.05, vign: 0.46, saett: 0.98, kontrast: 1.12, ruhe: 0.34, still: [1, 1, 1],
};
const STEIN = R('#081416 #122a2c #274a48 #4e7a6c #98bc94 #f0f8cc'), MOOS = R('#0a1e1a #17382a #2f6034 #6c9a42 #c6d868 #fbffc0'), RINDE = R('#0c1416 #202a28 #4a4a3a #90885c #ecdca0');
const LAUB = R('#0c2a24 #1c5038 #4a8250 #98b862 #e4ea98 #fcffd8'), PILZ = R('#0c4a5c #128a94 #2cd4cc #9afcec #f0fffc'), GLUT = hex('#3ce8dc');
const LOCH = { x: MX - 10, y: 74, b: 190, h: 50 };

/** Öffnung in der Decke: heller Himmel, Rand mit Gras und Ranken. */
function oeffnung(z: Bild): void {
  const p: P2[] = Array.from({ length: 48 }, (_v, i) => { const w = (i / 48) * 6.283, d = 0.62 + 0.72 * fbm(Math.cos(w) * 2.4 + 5, Math.sin(w) * 2.4 + 5, 3, 4); return [LOCH.x + Math.cos(w) * LOCH.b * d, LOCH.y + Math.sin(w) * LOCH.h * d]; });
  flaeche(z, p, (x, y) => mix3(hex('#ffffee'), hex('#cfeef0'), glatt(LOCH.y + 30, LOCH.y - 50, y) * 0.7 + 0.2 * fbm(x / 40, y / 14, 2, 3)));
  const r = zufall(8);
  for (let i = 0; i < 520; i++) {
    const [a, b] = p[Math.floor(r() * 48)], unten = b > LOCH.y;
    strich(z, a + (r() - 0.5) * 30, b + (unten ? r() * 14 : -r() * 12) - 3, unten ? 1.57 + (r() - 0.5) : -1.2 + r() * 0.8, 4 + r() * 9, 1 + r() * 1.4, reihe(LAUB, 0.25 + r() * 0.6), 0.9, i, { form: 1 });
  }
}

function hinten(s: Stimmung): Bild {
  const z = himmel(s, [], 820);
  const fern = (n: [number, number, number][], dunst: number, seed: number, decke: P2[], z0: P2, fuss: number) => {
    const b = new Bild(W, H), linie = kamm(decke, 40, seed), za = zapfenform(zapfenreihe(seed, 26, [0, W], (x) => an(linie, x) - 14, z0, (x) => 0.4 + 0.6 * glatt(120, 420, Math.abs(x - MX)))), sa = n.map(([x, breit], i) => saeulenform(x, an(linie, x) - 40, fuss + 24, breit, seed + i)), ufer = kamm([[0, fuss - 40], [420, fuss - 14], [760, fuss + 8], [MX, fuss + 14], [1300, fuss + 6], [1600, fuss - 16], [W, fuss - 44]], 26, seed + 3);
    fels(b, (x, y) => Math.max(an(linie, x) - y, za(x, y), y - an(ufer, x), ...sa.map((f) => f(x, y))), STEIN, (x, y) => [punktlicht(MX, 240, 90, 1300, 1)(x, y)], { rund: 13, rau: 0.95, seed, grund: 0, falten: [30, 190], feld: [0, 0, W, 940] });
    verdunste(b, s, (_x, y) => dunst + (1 - dunst) * glatt(420, fuss, y) * 0.55, 0, 940);
    lege(z, b, 0, 0);
  };
  fern([[430, 16, 0], [640, 11, 0], [1310, 13, 0], [1470, 20, 0]], 0.6, 5, [[0, 210], [400, 230], [MX, 170], [1600, 240], [W, 200]], [30, 150], 850);
  nebel(z, s, [690, 60, 0.7], 21);
  wasserfall(z, 1410, 210, 846, 20, [0.86, 1, 0.94], 6);
  fern([[250, 34, 0], [560, 22, 0], [1600, 30, 0], [1760, 44, 0]], 0.3, 9, [[0, 220], [260, 200], [600, 150], [MX, 116], [1400, 150], [1760, 210], [W, 220]], [40, 190], 882);
  oeffnung(z);
  strahlen(s, z, 0.75, { von: [LOCH.x, -260], weit: 1150, ab: 300, kegel: [Math.PI / 2, 0.44], fein: 11, seed: 35 });
  nebel(z, s, [868, 22, 0.5], 22);
  return z;
}

const INSEL: P2[] = [[590, 890], [660, 842], [760, 806], [880, 780], [MX, 772], [1130, 782], [1250, 810], [1350, 846], [1424, 890]];

/** Verfallener Torbogen auf der Insel: Kämpfer auf Höhe `y`, die Füße links und rechts je auf eigener Höhe im Hang. */
function bogen(z: Bild, cx: number, y: number, r0: number, fuss: P2): void {
  const b = new Bild(W, H), dick = 46, innen = r0 - dick, unten = (x: number) => fuss[x < cx ? 0 : 1], licht = (x: number, Y: number) => {
    // Pfeiler: rechte Seite hell, zum Boden dunkler; Ring: außen hell
    const quer = klemme(x < cx ? (x - cx + r0) / dick : (x - cx - innen) / dick), ring = klemme((Math.hypot(x - cx, Y - y) - innen) / dick);
    return 0.36 + 0.14 * glatt(cx - r0, cx + r0, x) + (Y < y ? (ring - 0.5) * 0.4 : (quer - 0.45) * 0.36) - 0.2 * glatt(unten(x) - 80, unten(x) - 6, Y);
  }, stein = (x: number, Y: number) => reihe(STEIN, licht(x, Y) + verband(x, Y, 22, 13, 5) * 1.3 + (fbm(x / 20, Y / 20, 3, 4) - 0.5) * 0.3);
  const ring: P2[] = [], n = 26;
  for (let i = 0; i <= n; i++) { const w = Math.PI + (i / n) * Math.PI, g = 1 + (hash2(i, 3, 5) - 0.5) * 0.05; ring.push([cx + Math.cos(w) * r0 * g, y + Math.sin(w) * r0 * g]); }
  for (let i = n; i >= 0; i--) { const w = Math.PI + (i / n) * Math.PI; ring.push([cx + Math.cos(w) * innen, y + Math.sin(w) * innen]); }
  flaeche(b, ring, stein);
  for (const s of [-1, 1]) {
    const f = unten(cx + s), a = cx + s * r0, i = cx + s * innen;
    flaeche(b, [[a + s * 4, f], [a, y - 2], [i, y - 2], [i - s * 3, f]], stein);
    flaeche(b, [[a + s * 13, f + 14], [a + s * 11, f - 20], [i - s * 9, f - 20], [i - s * 11, f + 14]], stein);
    flaeche(b, [[a + s * 9, y + 6], [a + s * 9, y - 10], [i - s * 9, y - 10], [i - s * 9, y + 6]], (x, Y) => mix3(stein(x, Y), STEIN[Y < y - 7 ? 4 : 2], 0.25));
  }
  // Schlussstein
  flaeche(b, [[cx - 17, y - r0 - 7], [cx + 17, y - r0 - 7], [cx + 11, y - innen + 8], [cx - 11, y - innen + 8]], (x, Y) => reihe(STEIN, 0.44 + (x - cx) * 0.006 + (Y < y - r0 - 4 ? 0.16 : 0) - 0.2 * glatt(3.5, 1, Math.min(x - cx + 11 + ((y - innen + 8 - Y) / 61) * 6, cx + 11 + ((y - innen + 8 - Y) / 61) * 6 - x)) + (fbm(x / 9, Y / 9, 3, 6) - 0.5) * 0.3));
  const r = zufall(6);
  for (let i = 0; i < 2900; i++) {
    const x = cx + (r() * 2 - 1) * (r0 + 8), Y = y + 214 - r() * 364, k = b.d[(Math.floor(Y) * W + Math.floor(x)) * 4 + 3];
    if (k > 0.5 && fbm(x / 26, Y / 26, 3, 9) > 0.5) strich(b, x, Y, 1.5 + (r() - 0.5), 2 + r() * 4, 1 + r(), reihe(MOOS, 0.3 + r() * 0.4), 0.85, i, { form: 1 });
  }
  lege(z, b, 0, 0);
  for (let i = 0; i < 6; i++) ranke(z, cx - r0 * 0.6 + i * 30, y + 4 - Math.sin(0.75 + i * 0.35) * innen, 50 + r() * 80, LAUB, 0.7, i + 3, 0.8);
}

/** Bettet einen Pfeilerfuß in den Hang: Schatten, angelehnte Steine und Grasbüschel davor. */
function einbetten(z: Bild, x: number, y: number, seed: number): void {
  const r = zufall(seed), licht = richtlicht([0.35, -0.8, 0.5], 0.7);
  for (let i = 0; i < 26; i++) strich(z, x + (r() - 0.5) * 96, y + r() * 12, (r() - 0.5) * 0.3, 10 + r() * 16, 3 + r() * 3, reihe(MOOS, 0.02 + r() * 0.1), 0.5, i, { form: 1 });
  for (const [dx, g] of [[-40, 13], [36, 15], [-16, 9], [14, 8], [52, 8]]) koerper(z, Array.from({ length: 8 }, (_v, j): P2 => { const w = (j / 8) * 6.283, d = g * (0.8 + r() * 0.4); return [x + dx + Math.cos(w) * d * 1.2, y + 6 + Math.sin(w) * d * 0.8]; }), STEIN, licht, { rund: g * 0.3, rau: 0.5, seed: seed + dx, grund: 0.04, strich: [6, 1.6] });
  for (let i = 0; i < 300; i++) { const X = x + (r() + r() - 1) * 74; strich(z, X, y + 8 + r() * 18, 1.5 + (r() - 0.5) * 1.2, 3 + r() * 5, 0.9 + r() * 0.8, reihe(MOOS, 0.22 + r() * 0.42), 0.88, i, { form: 1 }); }
  for (let i = 0; i < 9; i++) bueschel(z, x - 56 + i * 14 + r() * 6, y + 16 + r() * 8, 16 + r() * 14, 9, MOOS, 0.75, seed + i);
}

/** Höhe der beiden Bogenfüße: links steht der Hang tiefer. */
const FUSS: P2 = [846, 806];

function insel(z: Bild): void {
  const linie = kamm([[0, 1100], [560, 940], ...INSEL, [1460, 940], [W, 1100]], 9, 31), r = zufall(33);
  fels(z, (x, y) => y - an(linie, x), STEIN, richtlicht([0.05, -0.9, 0.5], 0.8), { rund: 10, rau: 1, seed: 7, falten: [60, 110], feld: [560, 740, 1460, 920], ton: (_x, y) => -0.16 * glatt(840, 890, y) });
  bogen(z, 812, 622, 122, FUSS);
  for (let i = 0; i < 7600; i++) {
    const x = 600 + r() * 820, d = r() ** 1.6 * 70, mitte = Math.exp(-(((x - MX) / 260) ** 2));
    if (fbm(x / 44, d / 22, 3, 14) + glatt(24, 0, d) * 0.6 < 0.5) continue;
    strich(z, x, an(linie, x) + d, 1.5 + (r() - 0.5) * 1.2, 2 + r() * 5, 0.9 + r() * 0.8, reihe(MOOS, (0.3 + 0.5 * mitte) * (0.5 + r() * 0.7) - d * 0.003), 0.85, i, { form: 1 });
  }
  for (let i = 0; i < 40; i++) { const x = 640 + r() * 740; bueschel(z, x, an(linie, x) + 8, 14 + r() * 16, 10, MOOS, 0.8, i); }
  einbetten(z, 713, FUSS[0], 5);
  einbetten(z, 911, FUSS[1], 25);
}

/** Alter Baum: knorriger Stamm mit Wurzeln, breite Krone im Licht. */
function altbaum(z: Bild, s: Stimmung, x: number, y: number, k: number): void {
  const p = (q: P3[]): P3[] => q.map(([a, b, c]) => [x + a * k, y + b * k, c * k]), b = new Bild(W, H), holz = (q: P3[]) => {
    for (let i = 0; i < 6; i++) zug(b, p(q.map(([u, v, c]) => [u - c * i * 0.13, v - c * i * 0.05, c * (1 - i * 0.15)])), () => reihe(RINDE, 0.12 + i * 0.1));
  };
  const aeste: P3[][] = [[[-2, -120, 15], [-50, -170, 11], [-110, -196, 7], [-160, -236, 3]], [[4, -130, 15], [52, -186, 11], [104, -210, 7], [158, -240, 3]], [[0, -140, 16], [-22, -210, 11], [-60, -270, 7], [-74, -320, 3]], [[4, -150, 14], [24, -220, 10], [56, -280, 6], [70, -330, 3]], [[-3, -130, 11], [-30, -168, 8], [-52, -206, 3]], [[3, -128, 11], [30, -160, 8], [50, -200, 3]]];
  const ballen = streue(60, [x - 210 * k, y - 400 * k, x + 210 * k, y - 170 * k], (X, Y) => { const u = (X - x) / k / 205, v = ((Y - y) / k + 270) / 125; return u * u + v * v < 1 ? 1 : 0; }, [30 * k, 46 * k], 9);
  dach(z, s, ballen.slice(0, 26), LAUB, 5, () => 0.3, 3);
  for (const [a, b, c] of [[-70, 14, 5], [-36, 20, 6], [44, 20, 6], [78, 12, 5]]) holz([[a * 0.1, -34, c * 1.6], [a * 0.5, 0, c * 1.2], [a, b, 2]]);
  aeste.forEach(holz);
  stamm(b, s, { x: x - 4, b: 46 * k, y0: y + 10, y1: y - 152 * k, n: 5, seed: 4 }, RINDE, MOOS.map((c) => mix3(c, RINDE[1], 0.45)), 0.8);
  lege(z, pinsle(b, [x - 200, y - 350, x + 200, y + 40], 0.7), 0, 0);
  for (let i = 0; i < 9; i++) bueschel(z, x - 56 + i * 14, y + 18 + (i % 3) * 5, 16, 9, MOOS, 0.8, i + 70);
  dach(z, s, ballen.slice(26), LAUB, 5, (_x, Y) => 0.8 + 0.5 * glatt(y - 230 * k, y - 380 * k, Y), 5);
}

function mitte(s: Stimmung, welt: Bild): Bild {
  const z = new Bild(W, H);
  insel(z);
  altbaum(z, s, 1120, 806, 1);
  for (const [x, y, h, n] of [[690, 842, 34, 4], [1290, 838, 40, 5], [1370, 872, 26, 4], [968, 812, 24, 3]]) pilze(z, x, y, h, n, PILZ, GLUT, x);
  strahlen(s, z, 0.3, { von: [LOCH.x, -260], weit: 1150, ab: 300, kegel: [Math.PI / 2, 0.4], fein: 11, seed: 35 });
  nebel(z, s, [884, 16, 0.4], 41, (x) => 0.4 + 0.6 * glatt(260, 600, Math.abs(x - MX)));
  const ufer = new Float32Array(W).map((_v, x) => 890 + (fbm(x / 60, 3, 2, 8) - 0.5) * 6), bild = new Bild(W, H);
  wasser(bild, zusammen(welt, z), { linie: ufer, farbe: hex('#1c6a6c'), k: 0.16, tief: 0.5, glanz: hex('#dcfff0'), seed: 304, bahnen: [{ x: MX, f: hex('#e8ffe0'), k: 1.8, b: 130 }, { x: 1300, f: hex('#4cf0e0'), k: 0.5, b: 40 }, { x: 690, f: hex('#4cf0e0'), k: 0.4, b: 34 }], streck: 1.7, ruhig: 0.25 });
  lege(z, bild, 0, 0);
  funken(z, 90, [640, 260, 1380, 830], [1, 1, 0.8], 5);
  return z;
}

function vorn(): Bild {
  const z = new Bild(W, H), r = zufall(12), boden = kamm([[0, 900], [180, 940], [420, 1010], [700, 1082], [MX, 1112], [1350, 1084], [1640, 1010], [1850, 930], [W, 890]], 18, 93);
  const decke = kamm([[0, 330], [120, 250], [330, 130], [560, 58], [760, 10], [MX, -40], [1250, 6], [1460, 60], [1690, 140], [1880, 260], [W, 340]], 34, 71), links = kamm([[0, 0], [W, 0]], 60, 72);
  const za = zapfenform(zapfenreihe(19, 30, [30, W - 30], (x) => an(decke, x) - 16, [50, 270], (x) => glatt(250, 700, Math.abs(x - MX))));
  const rand = (x: number, y: number) => { const e = Math.min(x, W - 1 - x), t = y / H; return 118 + 92 * (t * 2 - 1.1) ** 2 + (fbm(y / 120, x < MX ? 3 : 8, 3, 6) - 0.5) * 90 + links[0] - e; };
  fels(z, (x, y) => Math.max(an(decke, x) - y, za(x, y), rand(x, y), y - an(boden, x)), STEIN, (x, y) => [punktlicht(MX, 400, 40, 1150, 0.62)(x, y)], { rund: 20, rau: 1.25, seed: 17, grund: 0, falten: [74, 260], strich: [19, 3.6], ton: (_x, y) => -0.1 * glatt(940, 1090, y) });
  for (let i = 0; i < 5200; i++) {
    const x = r() * W, oben = r() < 0.4, y = oben ? an(decke, x) - r() ** 2 * 90 : an(boden, x) + r() ** 2 * 70;
    if (y > 0 && fbm(x / 60, y / 40, 3, 15) > 0.5) strich(z, x, y, 1.5 + (r() - 0.5), 3 + r() * 7, 1.2 + r() * 1.2, reihe(MOOS, 0.14 + r() * 0.34 * (1 - Math.abs(x - MX) / 1400)), 0.8, i, { form: 1 });
  }
  for (let i = 0; i < 34; i++) { const x = i % 2 ? 90 + r() * 480 : W - 90 - r() * 480; ranke(z, x, an(decke, x) - 20, 90 + r() * 230, LAUB, 0.2 + 0.3 * glatt(0, 560, Math.min(x, W - x)), i + 40, 1.35); }
  for (let i = 0; i < 180; i++) { const x = r() * W; bueschel(z, x, an(boden, x) + 8, 16 + r() * 26, 9, MOOS, 0.35, i); }
  for (const [x, y, h, n] of [[196, 960, 92, 5], [330, 1000, 46, 4], [1800, 965, 104, 5], [1650, 1016, 50, 4]]) pilze(z, x, y, h, n, PILZ, GLUT, x);
  return z;
}

export function male(): Szene {
  const z = szene(), s = TIEFE;
  z.hinten = hinten(s);
  z.mitte = mitte(s, z.hinten);
  z.vorn = vorn();
  return abschluss(s, z);
}
