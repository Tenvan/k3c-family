// Skizzen für Bauten, die es nur in Sengoku gäbe; reine Vorschläge ohne Regeln und Werte: Trommelturm, Teehaus am Teich, großes Torii.
import { fbm, glied, kurve } from '../../core';
import { GOLD, LEINEN, SEIL, stimme } from '../shared/build/materials';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { baum, lampion, standarte, steinlampe } from './goods';
import { abschluss, haus, schirm } from './home';
import { dach, fachwand, giebel, papier, schiebetuer, sockel, steinwall, vorhang } from './parts';
import { ART, FELS, INDIGO, LACK, ZINNOBER } from './stuffs';

/** Turm mit offener Halle, darin eine mannshohe Trommel; ihr Schlag ruft die Truppen. */
export function trommelturm(): Haus {
  const h = new Haus(240, 390), { holz } = ART[4];
  steinwall(h, { x0: -62, x1: 62, oben: -70, anlauf: 18, ton: ART[4].stein, seed: 3, lage: 15 });
  fachwand(h, 4, { x0: -52, x1: 52, oben: -138, unten: -69, n: 4, seed: 4, bretter: 34 });
  for (const x of [-26, 26]) papier(h, 4, x, -112, 14, 18);
  dach(h, 4, { x: 0, y: -135, h: 26, first: 58, traufe: 88, wand: 52, seed: 5 });
  h.form([[-46, -160], [-46, -262], [46, -262], [46, -160]], { f: [0.13, 0.08, 0.06], rund: 5, lk: 0.5 }).leuchte((x, y) => { const v = 0.5 * Math.exp(-((x / 34) ** 2) - ((y + 214) / 40) ** 2); return [v, v * 0.6, v * 0.26]; });
  // Trommel mit genageltem Fell
  const rund = (r: number): [number, number][] => Array.from({ length: 28 }, (_v, i) => [Math.cos(i * 0.2244) * r, -212 + Math.sin(i * 0.2244) * r]);
  h.form(rund(38), { f: stimme(ZINNOBER, -0.1), rund: 6, ao: 0.7, aoR: 6, glanz: 0.3 }).form(rund(31), { f: (x, y) => stimme(LEINEN, (fbm(x / 12, y / 12, 2, 6) - 0.5) - 0.1), rund: 5, ao: 0.4, aoR: 3 });
  for (let i = 0; i < 24; i++) h.strich([[Math.cos(i * 0.2618) * 34, -212 + Math.sin(i * 0.2618) * 34, 1.5], [Math.cos(i * 0.2618) * 34 + 0.4, -212 + Math.sin(i * 0.2618) * 34, 1.5]], GOLD.h, { glanz: 0.7 });
  for (let k = 0; k < 3; k++) { const a = k * 2.094 - 1.57; h.form(glied([[Math.cos(a) * 3, -212 + Math.sin(a) * 3, 3], [Math.cos(a + 0.5) * 13, -212 + Math.sin(a + 0.5) * 13, 7], [Math.cos(a + 1.5) * 20, -212 + Math.sin(a + 1.5) * 20, 0.6]], 6), { f: stimme(LACK, 0.1), rund: 1.4, ao: 0 }); }
  for (const x of [-48, 48]) balken(h, [x, -158, x, -266], 4, 10 + x, holz);
  for (const y of [-162, -176]) balken(h, [-62, y, 62, y], 2, 12 - y, ZINNOBER);
  for (let i = 0; i <= 8; i++) balken(h, [-62 + i * 15.5, -158, -62 + i * 15.5, -178], 1.6, 20 + i, ZINNOBER);
  dach(h, 4, { x: 0, y: -262, h: 68, first: 34, traufe: 86, wand: 48, seed: 30, ecke: 13 });
  giebel(h, 0, -266, 40, 44, 4, 31, true);
  schiebetuer(h, 4, -18, 18, 2, 48, 2, 0);
  for (const q of [-1, 1]) { lampion(h, q * 70, -112, undefined, 1.5, 80, 0.5); standarte(h, q * 96 - 7, 3, 150, 84, 9, 40 + q, q < 0 ? ZINNOBER : undefined); }
  abschluss(h, 4, { first: [0, -325, 34], gras: [-112, 112], seed: 50 });
  return h;
}

/** Stilles Haus auf Pfählen über einem Teich, davor eine rote Bogenbrücke. */
export function teehaus(): Haus {
  const h = new Haus(520, 280);
  baum(h, 140, 0, 230, 71, 'kirsche', 0.12);
  baum(h, -176, 0, 150, 72, 'kiefer', 0.18);
  haus(h, 5, { x: 20, w: 76, traufe: -106, h: 60, seed: 10, n: 5, fuss: 20, first: 46, ueber: 28 });
  giebel(h, 20, -110, 42, 44, 5, 12);
  schiebetuer(h, 5, -30, 70, -21, 60, 4, 2);
  vorhang(h, 21, 45, -88, 16, 13, INDIGO);
  sockel(h, 2, -70, 110, -20, 14);
  for (const x of [-66, 104]) lampion(h, x, -84, undefined, 1.3, 76, 0.5);
  h.form(kurve([[-196, 6], [-150, -7], [0, -10], [130, -7], [196, 6]], true, 8), { f: (x, y) => stimme({ g: [0.2, 0.4, 0.46], d: [0.08, 0.18, 0.26], h: [0.62, 0.8, 0.8] }, (fbm(x / 26, y / 2, 3, 4) - 0.45) * 2.2), rund: 2, glanz: 0.7, ao: 0.3, aoR: 3 });
  // Bogenbrücke
  const Y = (u: number) => -6 - 34 * (1 - u * u);
  for (const v of [-22, -10]) h.form(glied(Array.from({ length: 9 }, (_q, i) => [-126 + (i / 4 - 1) * 58, Y(i / 4 - 1) + v, 1.8]), 4), { f: stimme(ZINNOBER, 0.2), rund: 1.6, ao: 0.5, aoR: 3 });
  for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; balken(h, [-126 + u * 58, Y(u), -126 + u * 58, Y(u) - 27], 2.2, 80 + i, ZINNOBER); h.strich([[-128 + u * 58, Y(u) - 28, 2], [-124 + u * 58, Y(u) - 28, 2]], GOLD.g, { glanz: 0.6 }); }
  h.form(glied(Array.from({ length: 9 }, (_q, i) => [-126 + (i / 4 - 1) * 60, Y(i / 4 - 1) + 2, 4]), 4), { f: stimme(ZINNOBER, -0.2), rund: 3, ao: 0.6, aoR: 5 });
  for (const [x, w] of [[-66, 13], [122, 16], [176, 12], [-192, 14]]) h.form(kurve([[x - w, 7], [x - w * 0.7, -w * 0.6], [x + w * 0.2, -w * 0.9], [x + w, 7]], true, 6), { f: (a, c) => stimme(FELS, (fbm(a / 6, c / 5, 3, x) - 0.5) * 1.8), rund: 8, ao: 0.6, aoR: 5 });
  steinlampe(h, 152, 2, 62, 90);
  schirm(h, 118, -20, 30, 52);
  abschluss(h, 5, { first: [20, -161, 46], gras: [-194, 194], seed: 95 });
  return h;
}

/** Riesiges Torii über dem Weg mit dickem Strohseil und Kristall im Schildfeld. */
export function grosstorii(): Haus {
  const h = new Haus(400, 340), f = (k: number) => (x: number, y: number) => stimme(ZINNOBER, k + (fbm(x / 9, y / 24, 3, 5) - 0.5) * 1.1);
  for (const q of [-1, 1]) {
    for (const u of [34, -30]) { h.form(glied([[q * 118 + u, 4, 7], [q * 116 + u, -112, 6]]), { f: f(-0.5), rund: 5, ao: 0.5, aoR: 5, lk: 0.8 }); balken(h, [q * 118 + u, -84, q * 112, -84], 3.4, 10 + u, ZINNOBER); }
    h.form(glied([[q * 120, 4, 15], [q * 114, -130, 13], [q * 108, -262, 11.5]]), { f: f(0), rund: 11, ao: 0.6, aoR: 7 });
    h.form(glied([[q * 120, 4, 17], [q * 119.4, -16, 16.4]]), { f: stimme(LACK, 0.2), rund: 10, glanz: 0.4, ao: 0.6, aoR: 5 });
  }
  balken(h, [-150, -204, 150, -204], 9, 20, ZINNOBER);
  const bogen = (y: number, d: number, breit: number) => glied([[-breit, y - 17, d * 0.8], [-breit * 0.7, y - 5, d], [0, y, d], [breit * 0.7, y - 5, d], [breit, y - 17, d * 0.8]], 6);
  h.form(bogen(-262, 9, 160), { f: f(0.1), rund: 7, ao: 0.6, aoR: 6 });
  h.form(bogen(-277, 8, 176), { f: stimme(LACK, 0.3), rund: 6, glanz: 0.5, ao: 0.6, aoR: 5 }).form(bogen(-286, 2.6, 178), { f: GOLD.g, rund: 2, glanz: 0.7, ao: 0.4, aoR: 2 });
  h.form([[-17, -210], [-19, -256], [19, -256], [17, -210]], { f: GOLD.g, rund: 3, glanz: 0.7, ao: 0.7, aoR: 5 }).form([[-12.5, -214], [-14, -252], [14, -252], [12.5, -214]], { f: stimme(INDIGO, -0.3), rund: 2, ao: 0.5, aoR: 3 });
  h.form(kurve([[0, -217, 1], [-7, -228, 1], [-5, -240, 1], [0, -249, 1], [6, -239, 1], [7, -227, 1]], true, 2), { f: [0.5, 0.86, 0.95], rund: 3, glanz: 0.9 }).leuchte([0.3, 0.75, 0.9]);
  h.licht(0, -233, 100, 0.5, undefined, [0.4, 0.85, 1]);
  h.form(glied([[-106, -186, 6], [-54, -166, 10], [0, -158, 13], [54, -166, 10], [106, -186, 6]], 8), { f: (x, y) => stimme({ g: [0.76, 0.66, 0.42], d: [0.46, 0.37, 0.2], h: [0.94, 0.86, 0.64] }, Math.sin(x * 0.5 + y * 0.9) * 0.6), rund: 9, ao: 0.6, aoR: 6 });
  for (const x of [-64, 0, 64]) { h.form(kurve([[x - 4, -160 - Math.abs(x) * 0.12, 1], [x + 4, -160 - Math.abs(x) * 0.12, 1], [x + 9, -124, 1], [x - 9, -124, 1]], true, 4), { f: (X) => stimme({ g: [0.74, 0.64, 0.4], d: [0.44, 0.35, 0.19], h: [0.92, 0.84, 0.6] }, Math.sin(X * 1.7) * 0.6), rund: 4, ao: 0.5, aoR: 4 }); h.strich([[x - 5, -154 - Math.abs(x) * 0.12, 1.4], [x + 5, -154 - Math.abs(x) * 0.12, 1.4]], SEIL); }
  for (const x of [-32, 32]) for (let k = 0; k < 4; k++) h.form([[x + (k % 2) * 7 - 7, -158 + k * 9], [x + (k % 2) * 7 + 3, -158 + k * 9], [x + (k % 2) * 7 + 4, -148 + k * 9], [x + (k % 2) * 7 - 6, -148 + k * 9]], { f: LEINEN.h, rund: 1.4, ao: 0.3, aoR: 2 });
  for (const q of [-1, 1]) steinlampe(h, q * 66, 3, 76, 60 + q);
  abschluss(h, 2, { gras: [-176, 176], seed: 70 });
  return h;
}
