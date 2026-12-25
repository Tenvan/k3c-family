// Skizzen für Bauten, die es nur in Britannien gäbe; reine Vorschläge ohne Regeln und Werte: Schwert im Stein, Halle der Tafelrunde, Turm des Zauberers.
import { fbm, glied, kurve, type Gl, type RGB } from '../../core';
import { druse, kristall } from '../shared/build/crystals';
import { efeu } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { BLAU, FENSTERLICHT, GOLD, HOLZ_FRISCH, stimme, type Ton } from '../shared/build/materials';
import { tuer } from '../shared/build/openings';
import { decke, dachspitze, kegel } from '../shared/build/roofs';
import { Haus } from '../houses/sheet';
import { balken, stange } from '../houses/timber';
import { GRUEN, STAHL } from '../houses/tones';
import { wappenschild } from '../houses/weapons';
import { spirale } from '../things-worlds/carving';
import { abschluss, fahne, lampe } from './home';
import { kreuzfenster, masswerk, rosette } from './parts';
import { ART, EICHE, EICHE_ALT, FELDSTEIN, WAID } from './stuffs';
import { KOENIG, OCKER, WEIN } from './troops';

const stein = (seed: number, k = 0) => (X: number, Y: number): RGB => stimme(FELDSTEIN, (fbm(X / 9, Y / 8, 4, seed) - 0.5) * 2.2 + k);
const MOOSGRUEN: Ton = GRUEN;

/** Königsschwert in einem Findling auf dem Hügel, dahinter Menhire mit leuchtenden Spiralen. */
export function schwertimstein(): Haus {
  const h = new Haus(420, 300);
  for (const [i, [x, w, o, n]] of ([[-158, 17, -122, -5], [-100, 21, -176, 2], [104, 22, -184, -3], [162, 16, -116, 6]] as const).entries()) {
    h.form(kurve([[x - w, 6, 1], [x - w * 1.08, o * 0.42], [x - w * 0.84 + n, o * 0.8, 1], [x - w * 0.36 + n, o * 0.97, 1], [x + w * 0.3 + n, o, 1], [x + w * 0.76 + n, o * 0.84, 1], [x + w * 0.94, o * 0.46], [x + w * 1.08, 6, 1]], true, 5), { f: stein(20 + i, 0.25), rund: 8, ao: 0.6, aoR: 8 });
    for (let k = 0; k < 4; k++) h.wulst(glied([[x - w * 0.6 + k * w * 0.42, o * 0.86, 0.8], [x - w * 0.5 + k * w * 0.4, o * 0.4, 2.4], [x - w * 0.66 + k * w * 0.44, 0, 1]]), k % 2 ? 0.5 : -0.5, 3, k % 2 ? 0.14 : -0.14);
    h.form(kurve([[x - w * 0.8 + n, o * 0.8], [x - w * 0.36 + n, o * 0.97, 1], [x + w * 0.3 + n, o, 1], [x + w * 0.72 + n, o * 0.85], [x + w * 0.2 + n, o * 0.9], [x - w * 0.3 + n, o * 0.82]], true, 5), { f: (X, Y) => stimme(MOOSGRUEN, (fbm(X / 4, Y / 3, 3, i) - 0.5) * 2 + 0.2), rund: 3, ao: 0.4, aoR: 3, a: 0.9 });
    for (const v of [0.42, 0.68]) spirale(h, { x: x + n * v, y: o * v, r: w * 0.46, f: [0.5, 0.84, 0.95], d: 1.3, licht: 0.75 });
  }
  h.form(kurve([[-150, 8, 1], [-108, -14], [-56, -34], [0, -42], [58, -34], [112, -13], [150, 8, 1]], true, 8), { f: (x, y) => stimme(MOOSGRUEN, (fbm(x / 8, y / 5, 4, 3) - 0.5) * 2.2 - 0.1), rund: 18, ao: 0.6, aoR: 8 });
  h.form(kurve([[-60, -20, 1], [-66, -46], [-52, -72, 1], [-30, -82, 1], [-14, -97, 1], [18, -96, 1], [34, -78, 1], [54, -66, 1], [64, -40], [58, -18, 1], [0, -10]], true, 5), { f: (x, y) => (y < -70 + 10 * Math.sin(x / 9) && fbm(x / 7, y / 6, 3, 9) > 0.46 ? stimme(MOOSGRUEN, 0.3) : stein(31, 0.3)(x, y)), rund: 12, ao: 0.7, aoR: 9 });
  for (const [i, p] of ([[[-30, -82, 0.8], [-20, -58, 2.6], [-34, -24, 1]], [[34, -78, 0.8], [18, -56, 2.6], [30, -20, 1]], [[-52, -72, 0.6], [-44, -50, 2], [-54, -26, 0.8]], [[54, -66, 0.6], [42, -46, 2], [50, -24, 0.8]]] as Gl[][]).entries()) h.wulst(glied(p), i % 2 ? 0.6 : -0.6, 4, i % 2 ? 0.16 : -0.16);
  h.form(kurve([[-13, -92, 1], [-4, -99], [6, -99], [14, -92, 1], [2, -88]], true, 4), { f: [0.1, 0.1, 0.11], rund: 2, ao: 0.4, aoR: 3 });
  // Schwert: Klinge steckt im Stein, Griff ragt auf
  h.form([[-6, -92], [-7, -176], [7, -176], [6, -92]], { f: stimme(STAHL, 0.7), rund: 3, glanz: 0.9, ao: 0.3, aoR: 3 }).leuchte([0.16, 0.24, 0.28]);
  h.strich([[0, -94, 1.2], [0, -172, 1.2]], stimme(STAHL, -0.2), { glanz: 0.6 });
  h.form(glied([[-33, -174, 3.4], [-20, -180, 4.4], [0, -181, 5.4], [20, -180, 4.4], [33, -174, 3.4]], 6), { f: stimme(GOLD, 0.2), rund: 3.4, glanz: 0.8, ao: 0.5, aoR: 4 });
  h.form(glied([[0, -183, 4.4], [0, -212, 4]]), { f: (_x, y) => stimme(BLAU, Math.sin(y * 1.3) * 0.7), rund: 3, ao: 0.4, aoR: 3 });
  h.form(Array.from({ length: 18 }, (_v, i): [number, number] => [Math.cos(i * 0.349) * 9.4, -221 + Math.sin(i * 0.349) * 9.4]), { f: stimme(GOLD, 0.3), rund: 4, glanz: 0.8 }).form(Array.from({ length: 12 }, (_v, i): [number, number] => [Math.cos(i * 0.5236) * 4.6, -221 + Math.sin(i * 0.5236) * 4.6]), { f: [0.45, 0.86, 1], rund: 3, glanz: 1 }).leuchte([0.35, 0.8, 1]);
  h.licht(0, -150, 130, 0.32, undefined, [0.55, 0.85, 1]);
  spirale(h, { x: -26, y: -52, r: 11, f: [0.5, 0.84, 0.95], d: 1.4, licht: 0.7 });
  spirale(h, { x: 26, y: -48, r: 9, f: [0.5, 0.84, 0.95], d: 1.3, licht: 0.7 });
  abschluss(h, 1, { gras: [-180, 180], seed: 70 });
  return h;
}

/** Tisch mit goldenen Speichen, dahinter die hohen Lehnen der Ritter. */
function tafel(h: Haus, y: number): void {
  for (let i = -4; i <= 4; i++) { const x = i * 21, o = y - 42 + i * i * 0.9; h.form(kurve([[x - 8, y - 6, 1], [x - 8, o + 8, 1], [x, o - 3, 1], [x + 8, o + 8, 1], [x + 8, y - 6, 1]], true, 3), { f: stimme(EICHE, 0.2), rund: 3, ao: 0.6, aoR: 4 }); h.strich([[x - 1, o + 14, 3.4], [x + 1, o + 14, 3.4]], stimme([KOENIG, WEIN, OCKER][Math.abs(i) % 3], 0.4)); }
  h.form(kurve([[-108, y], [-74, y - 11], [0, y - 15], [74, y - 11], [108, y], [74, y + 11], [0, y + 15], [-74, y + 11]], true, 8), { f: (X, Y) => { const w = Math.atan2((Y - y) * 7, X); return stimme(Math.floor((w + 3.1416) / 0.5236) % 2 ? HOLZ_FRISCH : KOENIG, 0.1 + (fbm(X / 14, Y / 3, 2, 5) - 0.5)); }, rund: 4, glanz: 0.4, ao: 0.6, aoR: 6 });
  h.form(kurve([[-108, y, 1], [-74, y + 11], [0, y + 15], [74, y + 11], [108, y, 1], [106, y + 7, 1], [74, y + 18], [0, y + 22], [-74, y + 18], [-106, y + 7, 1]], true, 6), { f: stimme(EICHE_ALT, 0), rund: 3, ao: 0.6, aoR: 5 });
  h.form(kurve([[-24, y], [0, y - 4], [24, y], [0, y + 4]], true, 6), { f: stimme(GOLD, 0.3), rund: 2, glanz: 0.8 });
  for (const x of [-52, 52]) { h.form(glied([[x, y - 2, 3], [x, y - 14, 1.6]]), { f: stimme(GOLD, 0), rund: 1.6, glanz: 0.7 }); h.form(glied([[x, y - 15, 1.6], [x, y - 23, 0.5]]), { f: [1, 0.8, 0.4], ao: 0 }).leuchte([1, 0.7, 0.26]); h.licht(x, y - 18, 60, 0.4); }
}

/** Runde Halle, vorn offen: Der Tisch ohne Kopfende steht im Licht der Rosette. */
export function tafelrunde(): Haus {
  const h = new Haus(500, 350), { stoff } = ART[5];
  wand(h, { x0: -172, x1: 172, oben: -146, unten: 4, stoff, seed: 3, rund: true, dicht: 0.9, anlauf: 3 });
  h.form(kurve([[-126, -14, 1], [-126, -92], [-70, -128], [0, -138], [70, -128], [126, -92], [126, -14, 1]], true, 8), { f: (x, y): RGB => { const k = 0.7 + 0.3 * fbm(x / 20, y / 16, 3, 4); return [0.24 * k, 0.17 * k, 0.12 * k]; }, rund: 8, lk: 0.55, ao: 0.7, aoR: 9 }).leuchte((x, y) => { const v = 0.55 * Math.exp(-((x / 92) ** 2) - ((y + 66) / 62) ** 2); return [FENSTERLICHT[0] * v, FENSTERLICHT[1] * v, FENSTERLICHT[2] * v]; });
  for (const [i, x] of [-84, -50, 50, 84].entries()) wappenschild(h, x + Math.sign(x) * 13, -66 - (i === 1 || i === 2 ? 10 : 0), 19, 30 + i, [WEIN, OCKER, KOENIG, WEIN][i], GOLD);
  rosette(h, 5, 0, -102, 16);
  tafel(h, -36);
  for (const q of [-1, 1]) for (const x of [66, 128]) { h.form(glied([[q * x, 3, 8], [q * x, -10, 7.4], [q * x, -100, 6.4], [q * x, -112, 9]]), { f: stimme(stoff.mauer, 0.3), rund: 6, ao: 0.7, aoR: 7 }); for (const y of [-14, -100]) h.strich([[q * x - 8, y, 1.8], [q * x + 8, y, 1.8]], stimme(GOLD, 0.2), { glanz: 0.7 }); }
  for (const y of [2, -5]) h.form([[-186 + -y * 2, y + 6], [-186 - y * 2, y - 2], [186 + y * 2, y - 2], [186 + y * 2, y + 6]], { f: stimme(stoff.mauer, 0.3 + y * 0.03), rund: 2, ao: 0.6, aoR: 5 });
  for (const q of [-1, 1]) masswerk(h, 5, q * 150, -52, 9, 60, 1.1);
  h.dunkle([[-172, -146], [172, -146], [172, -130], [-172, -130]], 0.5, 8);
  const d = kegel({ x: 0, y: -140, r: 196, h: 128, schwung: 0.12 });
  decke(h, d, stoff, 40);
  h.form(glied([[-52, -236, 4], [0, -230, 5], [52, -236, 4]]), { f: stimme(GOLD, 0.1), rund: 3, glanz: 0.7, ao: 0.6, aoR: 5 });
  for (const x of [-30, 0, 30]) kreuzfenster(h, 5, x, -238, 7, 17);
  decke(h, kegel({ x: 0, y: -254, r: 58, h: 62, schwung: 0.1 }), stoff, 41);
  dachspitze(h, 0, -314, stoff, 1.3);
  for (const q of [-1, 1]) { fahne(h, q * 196, -92, 15, 58, 60 + q, q < 0 ? WEIN : undefined); stange(h, [[q * 212, 4, 2.4], [q * 212, -112, 2]], 62 + q, EICHE); balken(h, [q * 214, -96, q * 178, -96], 1.8, 64 + q, EICHE); }
  druse(h, -222, 4, 24, 26, 4, 70, 0.8);
  abschluss(h, 1, { gras: [-226, 226], seed: 72 });
  return h;
}

/** Krummer Turm mit Erkern, Fernrohr und kreisenden Sternen über dem Dach. */
export function zauberturm(): Haus {
  const h = new Haus(280, 430), { stoff } = ART[4], X = (v: number) => Math.sin(v * 3.3) * 13 - 6, B = (v: number) => 46 - 20 * v + 12 * Math.max(0, v - 0.72) * 3;
  // Schaft in Trommeln, die gegeneinander versetzt sind
  for (let i = 0; i < 7; i++) { const v = i / 7, x = X(v), w = B(v), o = -40 - i * 38; wand(h, { x0: x - w, x1: x + w, oben: o, unten: i ? o + 39 : 4, stoff: { ...stoff, moosig: 0.6 - v * 0.5 }, seed: 5 + i, rund: true, dicht: 0.95, anlauf: 2 }); if (i % 2) h.form(glied([[x - w - 2, o + 1, 2.6], [x, o + 6, 2.8], [x + w + 2, o + 1, 2.6]]), { f: stimme(stoff.mauer, 0.5), rund: 2, ao: 0.6, aoR: 4 }); }
  tuer(h, { x: -8, y: 2, w: 15, h: 52, art: 'spitz', stoff, seed: 9 });
  for (const [x, y, w] of [[10, -98, 7], [-8, -150, 6.4], [8, -200, 6]] as const) masswerk(h, 4, x, y, w, 26, 1.1);
  efeu(h, { x: -46, y: 2, hoch: 150, breit: 26, zug: 12, n: 190, seed: 11 });
  // Runde Stube oben mit umlaufenden Fenstern
  const oben = -300;
  h.form([[-46, -262], [-58, -280], [50, -280], [38, -262]], { f: stimme(EICHE, 0), rund: 8, ao: 0.7, aoR: 7 });
  h.form([[-58, -278], [-58, oben - 14], [50, oben - 14], [50, -278]], { f: (x, y) => stimme(ART[4].fach, (fbm(x / 12, y / 9, 3, 6) - 0.5) * 1.4 - 0.2), rund: 14, ao: 0.6, aoR: 6 });
  for (const x of [-57, -30, -4, 22, 49]) balken(h, [x, -279, x, oben - 14], 2.6, 20 + x, EICHE);
  for (const x of [-44, -17, 9, 36]) kreuzfenster(h, 4, x, -284, 8, 24, 1.1);
  for (const y of [-279, oben - 13]) balken(h, [-62, y, 54, y], 3, 30 - y, EICHE);
  // Erker links auf Streben mit Fernrohr
  balken(h, [-60, -262, -100, -286], 3, 40, EICHE);
  balken(h, [-56, -288, -106, -288], 3.2, 41, EICHE);
  for (const x of [-104, -88, -72]) balken(h, [x, -288, x, -306], 1.6, 42 + x, EICHE_ALT);
  balken(h, [-108, -306, -62, -306], 1.8, 45, EICHE_ALT);
  for (const q of [-7, 7]) h.strich([[-86, -318, 1.2], [-86 + q, -290, 1.2]], stimme(EICHE, 0.3));
  for (const [i, [x, y, X, Y, d]] of ([[-62, -300, -78, -313, 2.6], [-76, -311, -96, -327, 3.8], [-94, -325.5, -118, -345, 5.2]] as const).entries()) h.form(glied([[x, y, d], [X, Y, d]]), { f: stimme(GOLD, i * 0.2 - 0.3), rund: d * 0.8, glanz: 0.8, ao: 0.5, aoR: 3 });
  for (const [x, y, d] of [[-77, -312, 5], [-95, -326.3, 6.4], [-118, -345, 7]]) h.strich([[x - d * 0.63, y + d * 0.78, 1.5], [x + d * 0.63, y - d * 0.78, 1.5]].map(([a, c, e]): Gl => [a + 0.4, c - 1.4, e]), stimme(GOLD, 0.9), { glanz: 0.8 });
  h.strich([[-123, -343, 1.6], [-115, -352, 1.6]], [0.6, 0.9, 1], { glanz: 1 });
  // Krummer Hut als Dach
  h.dunkle([[-58, oben - 14], [50, oben - 14], [50, oben - 2], [-58, oben - 2]], 0.5, 6);
  const dach = { ...stoff, dach: { g: [0.24, 0.24, 0.44] as RGB, d: [0.11, 0.1, 0.24] as RGB, h: [0.42, 0.44, 0.68] as RGB } };
  decke(h, kegel({ x: -4, y: oben - 8, r: 72, h: 96, schwung: 0.16 }), dach, 50);
  h.form(kurve([[-13, -386, 1], [-2, -406], [16, -412], [27, -404, 1], [14, -402], [6, -384, 1]], true, 6), { f: stimme(dach.dach, 0.1), rund: 5, ao: 0.6, aoR: 4 });
  const p: Gl[] = Array.from({ length: 25 }, (_v, i) => [-4 + Math.cos(i * 0.2618) * 84, -362 + Math.sin(i * 0.2618) * 17 - Math.cos(i * 0.2618) * 9, 1.2]);
  h.strich(p, stimme(GOLD, 0.3), { glanz: 0.8, a: 0.95 });
  for (const [x, y, r] of [[78, -374, 7], [-62, -368, 5], [34, -347, 4]]) { h.form(Array.from({ length: 10 }, (_v, i): [number, number] => { const w = i * 0.6283 - 1.57, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(w) * q, y + Math.sin(w) * q]; }), { f: [1, 0.9, 0.6], rund: 1.5, glanz: 1 }).leuchte([1, 0.82, 0.42]); h.licht(x, y, 34, 0.4, undefined, [1, 0.85, 0.5]); }
  kristall(h, { x: 62, y: 4, h: 44, b: 9, seed: 60, neig: 0.14, k: 0.9 });
  druse(h, 82, 4, 24, 26, 4, 61, 0.8);
  spirale(h, { x: 26, y: -40, r: 10, f: WAID, d: 1.3 });
  lampe(h, 4, -56, -60, 'licht', 1.2, 76);
  balken(h, [-48, -78, -60, -78], 2, 65, EICHE);
  abschluss(h, 1, { gras: [-124, 124], seed: 75 });
  return h;
}
