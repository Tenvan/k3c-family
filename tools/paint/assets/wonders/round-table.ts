// Halle der Tafelrunde (B-1418): runde Halle, vorn offen, der Tisch im Licht der Rosette. Die Ritter am Tisch sind ein eigenes Blatt (n1 bis n4), je Ritter
// der Tafelrunde sitzt einer mehr.
import { fbm, glied, kurve, type RGB } from '../../core';
import { wand } from '../shared/build/masonry';
import { FENSTERLICHT, GOLD, HOLZ, HOLZ_FRISCH, stimme, type Ton } from '../shared/build/materials';
import { decke, dachspitze, kegel } from '../shared/build/roofs';
import { kiste } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken, stange } from '../houses/timber';
import { STAHL } from '../houses/tones';
import { wappenschild } from '../houses/weapons';
import { abschluss, fahne } from '../houses-britannien/home';
import { kreuzfenster, masswerk, rosette } from '../houses-britannien/parts';
import { ART, EICHE, EICHE_ALT } from '../houses-britannien/stuffs';
import { KOENIG, OCKER, WEIN } from '../houses-britannien/troops';
import { bild, geruest, schaden } from './common';

const D = 1.19, BREIT = 330, HOCH = 340, W = 128, TISCH = -36, { stoff } = ART[5];

function lehnen(h: Haus): void {
  for (let i = -3; i <= 3; i++) { const x = i * 23, o = TISCH - 42 + i * i * 1.4; h.form(kurve([[x - 8, TISCH - 6, 1], [x - 8, o + 8, 1], [x, o - 3, 1], [x + 8, o + 8, 1], [x + 8, TISCH - 6, 1]], true, 3), { f: stimme(EICHE, 0.2), rund: 3, ao: 0.6, aoR: 4 }); h.strich([[x - 1, o + 14, 3.4], [x + 1, o + 14, 3.4]], stimme([KOENIG, WEIN, OCKER][Math.abs(i) % 3], 0.4)); }
}

/** Tisch mit goldenen Speichen und zwei Leuchtern. */
function tisch(h: Haus): void {
  const y = TISCH, B = 88;
  h.form(kurve([[-B, y], [-B * 0.68, y - 10], [0, y - 14], [B * 0.68, y - 10], [B, y], [B * 0.68, y + 10], [0, y + 14], [-B * 0.68, y + 10]], true, 8), { f: (X, Y) => { const w = Math.atan2((Y - y) * 6.3, X); return stimme(Math.floor((w + 3.1416) / 0.5236) % 2 ? HOLZ_FRISCH : KOENIG, 0.1 + (fbm(X / 14, Y / 3, 2, 5) - 0.5)); }, rund: 4, glanz: 0.4, ao: 0.6, aoR: 6 });
  h.form(kurve([[-B, y, 1], [-B * 0.68, y + 10], [0, y + 14], [B * 0.68, y + 10], [B, y, 1], [B - 2, y + 7, 1], [B * 0.68, y + 17], [0, y + 21], [-B * 0.68, y + 17], [-B + 2, y + 7, 1]], true, 6), { f: stimme(EICHE_ALT, 0), rund: 3, ao: 0.6, aoR: 5 });
  h.form(kurve([[-21, y], [0, y - 4], [21, y], [0, y + 4]], true, 6), { f: stimme(GOLD, 0.3), rund: 2, glanz: 0.8 });
  for (const [i, x] of [-44, 44].entries()) { h.form(glied([[x, y - 2, 3], [x, y - 14, 1.6]]), { f: stimme(GOLD, 0), rund: 1.6, glanz: 0.7 }); h.form(glied([[x, y - 15, 1.6], [x, y - 23, 0.5]]), { f: [1, 0.8, 0.4], ao: 0 }).leuchte([1, 0.7, 0.26]); h.licht(x, y - 18, 60, 0.4, i ? 'licht2' : 'licht'); }
}

function rund(h: Haus): void {
  wand(h, { x0: -W, x1: W, oben: -146, unten: 4, stoff, seed: 3, rund: true, dicht: 0.9, anlauf: 3 });
}

function saal(h: Haus): void {
  h.form(kurve([[-98, -14, 1], [-98, -92], [-56, -128], [0, -138], [56, -128], [98, -92], [98, -14, 1]], true, 8), { f: (x, y): RGB => { const k = 0.7 + 0.3 * fbm(x / 20, y / 16, 3, 4); return [0.24 * k, 0.17 * k, 0.12 * k]; }, rund: 8, lk: 0.55, ao: 0.7, aoR: 9 }).leuchte((x, y) => { const v = 0.55 * Math.exp(-((x / 80) ** 2) - ((y + 66) / 62) ** 2); return [FENSTERLICHT[0] * v, FENSTERLICHT[1] * v, FENSTERLICHT[2] * v]; });
}

function stufen(h: Haus): void {
  for (const y of [2, -5]) h.form([[-W - 10 - y * 1.4, y + 6], [-W - 10 - y * 1.4, y - 2], [W + 10 + y * 1.4, y - 2], [W + 10 + y * 1.4, y + 6]], { f: stimme(stoff.mauer, 0.3 + y * 0.03), rund: 2, ao: 0.6, aoR: 5 });
}

function halle(): Haus {
  const h = new Haus(BREIT, HOCH);
  rund(h);
  saal(h);
  for (const [i, x] of [-74, -44, 44, 74].entries()) wappenschild(h, x + Math.sign(x) * 6, -72 - (i === 1 || i === 2 ? 10 : 0), 17, 30 + i, [WEIN, OCKER, KOENIG, WEIN][i], GOLD);
  rosette(h, 5, 0, -104, 16);
  lehnen(h);
  tisch(h);
  for (const q of [-1, 1]) { h.form(glied([[q * 100, 3, 8], [q * 100, -10, 7.4], [q * 100, -100, 6.4], [q * 100, -112, 9]]), { f: stimme(stoff.mauer, 0.3), rund: 6, ao: 0.7, aoR: 7 }); for (const y of [-14, -100]) h.strich([[q * 100 - 8, y, 1.8], [q * 100 + 8, y, 1.8]], stimme(GOLD, 0.2), { glanz: 0.7 }); }
  stufen(h);
  for (const q of [-1, 1]) masswerk(h, 5, q * 117, -52, 7, 60, 1.1);
  h.dunkle([[-W, -146], [W, -146], [W, -130], [-W, -130]], 0.5, 8);
  decke(h, kegel({ x: 0, y: -140, r: 146, h: 118, schwung: 0.12 }), stoff, 40);
  h.form(glied([[-46, -226, 4], [0, -220, 5], [46, -226, 4]]), { f: stimme(GOLD, 0.1), rund: 3, glanz: 0.7, ao: 0.6, aoR: 5 });
  for (const x of [-26, 0, 26]) kreuzfenster(h, 5, x, -228, 7, 17);
  decke(h, kegel({ x: 0, y: -244, r: 52, h: 60, schwung: 0.1 }), stoff, 41);
  dachspitze(h, 0, -302, stoff, 1.2);
  // Die Fahnen hängen an der Traufe statt an eigenen Masten daneben
  for (const q of [-1, 1]) { fahne(h, q * 138, -128, 11, 52, 60 + q, q < 0 ? WEIN : undefined); balken(h, [q * 150, -130, q * 122, -132], 1.8, 64 + q, EICHE); }
  abschluss(h, 1, { gras: [-138, 138], seed: 72 });
  return h;
}

const ROECKE: Ton[] = [WEIN, KOENIG, OCKER, KOENIG];

/** Ritter am Tisch, hinter der Platte sitzend: Helm mit Goldfeder, Wappenrock; der Kelch steht vor ihm. */
function ritter(h: Haus, i: number): void {
  const x = [-23, 23, -58, 58][i], y = TISCH - 9 + (i > 1 ? 2 : 0), q = x < 0 ? 1 : -1, rock = ROECKE[i];
  h.form(kurve([[x - 11, y + 2, 1], [x - 13, y - 14], [x - 7, y - 22], [x + 7, y - 22], [x + 13, y - 14], [x + 11, y + 2, 1]], true, 5), { f: (a, c) => stimme(rock, 0.25 + Math.sin(a * 0.6 + c * 0.1) * 0.3), rund: 6, ao: 0.7, aoR: 5 });
  for (const s of [-1, 1]) h.form(kurve([[x + s * 6, y - 22], [x + s * 13, y - 20], [x + s * 15, y - 13], [x + s * 8, y - 13]], true, 4), { f: stimme(STAHL, 0.3), rund: 3, glanz: 0.8, ao: 0.5, aoR: 2 });
  h.form(kurve([[x - 6.5, y - 23, 1], [x - 7.5, y - 32], [x - 4, y - 39], [x + 4, y - 39], [x + 7.5, y - 32], [x + 6.5, y - 23, 1]], true, 5), { f: stimme(STAHL, 0.35), rund: 5, glanz: 0.9, ao: 0.6, aoR: 3 });
  h.strich([[x + q * 1, y - 31, 1.3], [x + q * 7, y - 31, 1.2]], [0.07, 0.06, 0.07]);
  h.strich([[x + q * 3, y - 37, 0.9], [x + q * 3, y - 25, 0.9]], GOLD.h, { glanz: 0.8 });
  h.form(glied([[x, y - 38, 1.6], [x - q * 4, y - 48, 3], [x - q * 12, y - 47, 2.4], [x - q * 17, y - 40, 0.6]], 6), { f: (a, c) => stimme(GOLD, 0.5 + Math.sin(a + c) * 0.4), rund: 2, ao: 0.5, aoR: 2 }).leuchte([0.2, 0.13, 0.03]);
  h.form(kurve([[x + q * 10 - 3, y - 6, 1], [x + q * 10 + 3, y - 6, 1], [x + q * 10 + 1, y], [x + q * 10 + 2.4, y + 4, 1], [x + q * 10 - 2.4, y + 4, 1], [x + q * 10 - 1, y]], true, 4), { f: GOLD.h, rund: 1.6, glanz: 0.9, ao: 0.6, aoR: 2 });
}

function runde(n: number): Haus {
  const h = new Haus(BREIT, HOCH);
  for (let i = n - 1; i >= 0; i--) ritter(h, i);
  for (let i = 0; i < n; i++) h.licht([-23, 23, -58, 58][i], TISCH - 18, 40, 0.32);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(BREIT, HOCH);
  wand(h, { x0: -W, x1: W, oben: -98, unten: 4, stoff, seed: 3, rund: true, dicht: 0.9, anlauf: 3 });
  h.form(kurve([[-98, -14, 1], [-98, -98, 1], [98, -98, 1], [98, -14, 1]], true, 2), { f: [0.2, 0.15, 0.11], rund: 8, lk: 0.55, ao: 0.7, aoR: 9 });
  stufen(h);
  for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; stange(h, [[u * 132, -140, 2.6], [u * 34, -236, 2.2]], 20 + i, i % 2 ? HOLZ_FRISCH : HOLZ); }
  balken(h, [-138, -140, 138, -140], 3.4, 31, HOLZ_FRISCH);
  balken(h, [-40, -237, 40, -237], 3, 32, HOLZ_FRISCH);
  geruest(h, { x0: -134, x1: 134, hoch: 182, lagen: [62, 126], seed: 40, leiterX: 24 });
  kiste(h, -20, 5, 34, 24, 60);
  for (let i = 0; i < 4; i++) h.form([[20 + i * 17, 4], [20 + i * 17, -10], [35 + i * 17, -10], [35 + i * 17, 4]], { f: stimme(stoff.mauer, 0.2 - i * 0.1), rund: 3, ao: 0.6, aoR: 4 });
  abschluss(h, 1, { gras: [-138, 138], seed: 72 });
  return h;
}

export const tafelbau = [
  bild('gebaeude-paper/tafelrunde', D, { stand: halle }),
  bild('gebaeude-paper/geruest-tafelrunde', D, { stand: baustelle }),
  bild('objekte/tafelrunde-ritter', D, Object.fromEntries([1, 2, 3, 4].map((n) => [`n${n}`, () => runde(n)]))),
  ...schaden('tafelrunde', { breit: 310, hoch: 300, dichte: D, bruch: '#efe9d8', holz: true, stellen: [
    { ab: 1, art: 'loch', x: -70, y: -176, b: 16, h: 13 }, { ab: 1, art: 'riss', x: 113, y: -130, b: 2.8, h: 60, w: 1.7 },
    { ab: 2, art: 'loch', x: 74, y: -168, b: 20, h: 15 }, { ab: 2, art: 'loch', x: -116, y: -26, b: 11, h: 13 }, { ab: 2, art: 'riss', x: -116, y: -128, b: 3, h: 60, w: 1.3 },
    { ab: 3, art: 'loch', x: -6, y: -186, b: 22, h: 17 }, { ab: 3, art: 'russ', x: -6, y: -198, b: 19, h: 44 }, { ab: 3, art: 'loch', x: 112, y: -36, b: 13, h: 15 }, { ab: 3, art: 'loch', x: 20, y: -272, b: 10, h: 10 }, { ab: 3, art: 'russ', x: 78, y: -176, b: 14, h: 34 },
  ] }),
];
