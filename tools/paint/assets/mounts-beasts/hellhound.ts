// Höllenhund: kurzes, rußschwarzes Fell über Muskeln, Kamm aus Schlackedornen, wuchtiger Fang; unter der Haut glüht es (Zeichnung der Glut: embers.ts).
import { fbm, glatt, hex, mix, mix3, type Pt, type RGB } from '../../core';
import type { Abb } from '../king/chain';
import type { Figurenblatt } from '../king/sheet';
import { zuegelAn, type Stall } from './beast';
import { abbildungen, hund, type Hund } from './caninePose';
import { hinterlauf, vorderlauf, type Laufart } from './canineLegs';
import { glutLampen, glutrisse, glutzuegel, KAMM, KOPFMASS, RACHEN, RUTE, umglut } from './embers';
import { brustgeschirr, decke, riemen, type Zeug } from './tack';
import { kopfAbb } from './wolfHead';

const RUSS = hex('#4a4146');
const TIEF = hex('#1f1a1f');
const LICHT = hex('#96847f');
const ROST = hex('#6b3a30');
const HORN = hex('#2c272b');

/** Haut in Ruhelage: rußig gefleckt, an Bauch und Läufen rostig angehaucht. */
function haut(x: number, y: number, k = 1): RGB {
  const n = fbm(x / 40 + 4, y / 34 + 4, 4, 33) - 0.5, c = mix3(mix3(RUSS, n > 0 ? LICHT : TIEF, Math.abs(n) * 1.3), ROST, 0.4 * glatt(600, 730, y) * glatt(1000, 760, y));
  return [c[0] * k, c[1] * k, c[2] * k];
}
const fern = (x: number, y: number): RGB => mix3(haut(x, y, 0.55), hex('#221a26'), 0.4);

const RUMPF: Pt[] = [
  // Nacken wie ein Stier, hoher Widerrist, abfallender Rücken
  [950, 236], [890, 244], [832, 274], [782, 324], [734, 372], [680, 404], [600, 424], [510, 428], [420, 430], [340, 442], [276, 470], [240, 520], [236, 590],
  [262, 640], [340, 632], [420, 596], [500, 606], [570, 660], [640, 716], [740, 752], [830, 758], [906, 722], [958, 650], [990, 560], [1010, 470], [1018, 390], [1002, 300],
];

function rumpf(b: Figurenblatt, k: Hund): void {
  const { N, R, rN } = k;
  b.teil('rumpf').flaeche(RUMPF, N, { f: (X, Y) => haut(...rN(X, Y)), rund: 72, win: (X, Y) => (rN(X, Y)[0] > 780 ? 2 : 2.7), glanz: 0.15 });
  // Halsstränge, Schulterblatt, Brustmuskel
  b.falte([[930, 300, 26], [890, 400, 40], [850, 500, 34]], N, 0.6, 24, 0.12).falte([[980, 340, 20], [964, 460, 30], [920, 580, 34]], N, 0.55, 22, 0.1).falte([[952, 320, 8], [922, 430, 10], [880, 560, 10]], N, -0.8, 11, -0.22);
  b.falte([[770, 400, 20], [800, 480, 40], [820, 560, 40]], R, 0.6, 26, 0.12).falte([[728, 430, 9], [742, 520, 12], [770, 620, 12]], R, -0.7, 13, -0.24).falte([[900, 640, 30], [840, 700, 34]], N, 0.5, 20, 0.08);
  // Rippen unter gespannter Haut, eingefallene Flanke, Hüfthöcker
  for (let i = 0; i < 6; i++) b.falte([[520 + i * 40, 480, 5], [500 + i * 42, 570, 8], [536 + i * 38, 660 + i * 8, 5]], R, 0.55, 9, 0.12).falte([[540 + i * 40, 490, 4], [520 + i * 42, 580, 6], [554 + i * 38, 660 + i * 8, 4]], R, -0.5, 8, -0.2);
  b.falte([[430, 480, 16], [450, 560, 22], [430, 600, 12]], R, -0.75, 18, -0.25).falte([[320, 470, 26], [290, 560, 36]], R, 0.65, 24, 0.12);
}
/** Schlackedornen vom Genick bis zum Sattel, nach hinten geneigt. */
function kamm(b: Figurenblatt, k: Hund): void {
  b.teil('maehne');
  for (const [i, [x, y]] of [...KAMM].reverse().entries()) {
    const l = 46 + 20 * Math.sin(((i + 0.8) / KAMM.length) * Math.PI) + (i % 2 ? 9 : 0), form: Pt[] = [[x - 20, y + 16], [x - 26, y - l * 0.45], [x - 40, y - l, 1], [x - 4, y - l * 0.5], [x + 20, y + 14]];
    b.flaeche(form, k.N, { f: (X, Y) => mix3(HORN, LICHT, 0.35 * fbm(X / 9, Y / 14, 2, 6)), rund: 11, ao: 0.4, aoR: 9, win: 1.9, glanz: 0.4 });
  }
}

function rute(b: Figurenblatt, k: Hund): void {
  b.teil('schweif').glied(RUTE, k.W, { f: (X, Y) => haut(X, Y * 0.6 + 200, 0.95), rund: 18, win: 2 });
  // Die ersten vier lägen unter dem Umhang und stächen hindurch
  for (let i = 4; i < 9; i++) {
    const t = i / 9, j = Math.min(5, Math.floor(t * 6)), f = t * 6 - j, x = mix(RUTE[j][0], RUTE[j + 1][0], f), y = mix(RUTE[j][1], RUTE[j + 1][1], f), w = mix(RUTE[j][2], RUTE[j + 1][2], f);
    b.flaeche([[x - w - 4, y - 6], [x - w - 22 + 10 * t, y - 16, 1], [x - w * 0.4, y + 14]], k.W, { f: HORN, rund: 6, ao: 0.2, aoR: 5, glanz: 0.4 });
  }
}

const SCHAEDEL: Pt[] = [
  [-66, -16], [-50, -56], [-8, -80], [42, -76], [72, -60], [88, -38], [116, -33], [152, -31], [184, -25], [200, -8], [200, 12], [192, 30], [176, 40], [150, 38], [126, 40], [104, 52], [84, 76], [30, 100], [-26, 98], [-64, 60],
];
const KIEFER: Pt[] = [[44, 72], [84, 84], [120, 94], [154, 92], [178, 82], [188, 90], [180, 110], [150, 122], [104, 120], [54, 112], [16, 92]];

function ohr(b: Figurenblatt, H: Abb, [x0, y0]: [number, number], w: number, weit: boolean): void {
  const c = Math.cos(w), s = Math.sin(w), O: Abb = (x, y) => H(x0 + x * c - y * s, y0 + x * s + y * c), lk = weit ? 0.5 : 1;
  // Zurückgelegt und eingerissen
  b.flaeche([[-28, 18], [-34, -22], [-30, -70], [-34, -112, 1], [-14, -84], [-6, -88, 1], [2, -62], [14, -66, 1], [24, -22], [28, 18]], O, { f: weit ? TIEF : haut(400, 500, 0.9), rund: 13, lk, ao: weit ? 0 : 0.4, aoR: 9, win: 1.8 + w });
  if (!weit) b.flaeche([[-12, 8], [-18, -30], [-22, -76, 1], [2, -46], [14, -14], [14, 8]], O, { f: hex('#4a1a14'), rund: 8, flach: -0.8, ao: 0.1, aoR: 4, lk: 0.7 });
}
function kopf(b: Figurenblatt, k: Hund): void {
  const H = kopfAbb(k, ...KOPFMASS), f = (X: number, Y: number) => haut(...k.rK(X, Y));
  b.teil('pferdekopf');
  ohr(b, H, [40, -58], -0.42 + k.h.ohr[1] * 0.6, true);
  b.flaeche(RACHEN, H, { f: hex('#7a1c0e'), rund: 8, ao: 0 }).flaeche(KIEFER, H, { f, rund: 15, ao: 0.3, aoR: 9, lk: 0.85, win: 0.1 });
  for (const [x, y, l, w] of [[168, 92, 34, 7], [150, 95, 14, 5], [135, 96, 13, 5], [119, 94, 12, 5]]) zahn(b, H, [x, y], -l, w);
  b.flaeche(SCHAEDEL, H, { f, rund: 28, ao: 0.4, aoR: 14, win: 0.3, glanz: 0.15 });
  for (const [x, y, l, w] of [[184, 34, 36, 7.5], [161, 36, 15, 5], [145, 36, 16, 5], [128, 38, 14, 5]]) zahn(b, H, [x, y], l, w);
  // Brauenwulst, Backenmuskel, Lefze, Falten auf der Nase
  b.falte([[36, -54, 12], [72, -46, 13], [98, -28, 7]], H, 1, 9, 0.16).falte([[14, 24, 34], [54, 44, 26]], H, 0.85, 17, 0.18).falte([[92, -6, 9], [110, 24, 9], [100, 52, 7]], H, -0.7, 9, -0.25);
  for (const x of [112, 128, 144]) b.falte([[x, -32, 3], [x + 7, -14, 4], [x + 3, 4, 2]], H, -0.7, 5, -0.22);
  b.falte([[126, 28, 6], [160, 26, 7], [186, 22, 5]], H, 0.7, 7, 0.12);
  b.flaeche([[178, -30], [192, -32], [207, -20], [210, -4], [200, 6], [188, 2], [181, -12]], H, { f: TIEF, rund: 7, ao: 0.3, aoR: 5, glanz: 1 });
  b.flaeche([[56, -30], [74, -40], [96, -30], [106, -16, 1], [84, -14], [66, -18]], H, { f: [0.02, 0.01, 0.01], rund: 6, ao: 0.4, aoR: 9, lk: 0.5 });
  ohr(b, H, [-2, -52], -0.5 + k.h.ohr[0] * 0.6, false);
}
function zahn(b: Figurenblatt, H: Abb, [x, y]: [number, number], l: number, w: number): void {
  b.flaeche([[x - w, y, 1], [x - w * 0.5, y + l * 0.6], [x + w * 0.4, y + l, 1], [x + w, y, 1]], H, { f: hex('#e6d8bc'), rund: 4, ao: 0.2, aoR: 3, glanz: 0.6 }, 5);
}

const GLUTZEUG: Zeug = {
  tuch: [hex('#7c1a1c'), hex('#380a10')], borte: hex('#d09a3c'), metall: hex('#7a7276'), metallHell: hex('#d8cfc8'), riemen: hex('#3a2c2a'), sattel: hex('#2e2220'), stein: hex('#ff5a1e'), krone: hex('#e8b44a'), zerrissen: true,
};
const LAUF: Laufart = { fell: (x, y) => haut(x, y), fern, tief: TIEF, hell: LICHT, kralle: hex('#0c090a'), dick: 1.24, behang: 0, pfote: 1.24 };

/** Eisenstacheln am Brustriemen. */
function stacheln(b: Figurenblatt, k: Hund): void {
  for (const [x, y] of [[776, 494], [828, 532], [872, 556]]) b.flaeche([[x - 9, y + 2], [x + 6, y - 32, 1], [x + 12, y + 6]], k.N, { f: GLUTZEUG.metall, rund: 6, ao: 0.4, aoR: 6, glanz: 1 });
}

/** Stachelhalsband mit Ring für die Zügel, statt Halfter: Der Fang bleibt frei. Oben und unten läuft es schmal um den Hals herum. */
function halsband(b: Figurenblatt, H: Abb): void {
  const band: [number, number, number][] = [[-46, -66, 3], [-40, -44, 9], [-28, -8, 13], [-10, 40, 14], [20, 84, 13], [52, 110, 10], [76, 120, 4]];
  b.teil('sattel');
  for (const [x, y] of [[-36, -30], [-22, 16], [2, 62]]) b.flaeche([[x - 4, y - 12], [x - 40, y + 14, 1], [x + 6, y + 12]], H, { f: GLUTZEUG.metall, rund: 7, ao: 0.4, aoR: 6, glanz: 1 });
  riemen(b, H, band, GLUTZEUG);
  b.knopf(44, 104, 13, H, GLUTZEUG.metall).knopf(44, 104, 7, H, TIEF);
}

export const hoellenhund: Stall = (h) => {
  const k = hund(h, h.gang === 'stand' ? 0.03 : 0.08, -0.05), H = kopfAbb(k, ...KOPFMASS), zuegel = zuegelAn(h, H(44, 104));
  return {
    zuegel, abb: { ...abbildungen(k), maehne: k.N },
    male: (b) => {
      hinterlauf(b, k.hf, LAUF, true);
      vorderlauf(b, k.vf, LAUF, true);
      rute(b, k);
      kamm(b, k);
      rumpf(b, k);
      hinterlauf(b, k.hn, LAUF, false);
      vorderlauf(b, k.vn, LAUF, false);
      brustgeschirr(b, h, GLUTZEUG);
      stacheln(b, k);
      kopf(b, k);
      halsband(b, H);
      decke(b, h, GLUTZEUG);
    },
    aufTier: (l) => glutrisse(l, k), umTier: (l, los) => { umglut(l, k); glutzuegel(l, zuegel, los); }, lampen: glutLampen(k),
  };
};
