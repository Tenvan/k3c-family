// Zeichen über der Zeile des Tages: Sonne, sinkende Sonne, Mond, gekreuzte Klingen (Welle), dazu der Lichtstern für Glanz und Funken.
import { Blatt, glied, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { ebenenzeichen } from './depths';
import { fertig, GOLD, GOLD_D, GOLD_H, goldlauf, lage, lichtstern, oval, SILBER, SILBER_D, SILBER_H, still, stueck, type P2 } from './common';

const DICHTE = 2;
const blatt = () => new Blatt(84, 84, 9, -42, -42);

/** Strahl vom Kreis `von` bis `bis`: gerade (Dreieck) oder geschwungen (Flamme). */
function strahl(b: Blatt, w: number, [von, bis, breit]: [number, number, number], geschwungen: boolean, f: (x: number, y: number) => RGB): void {
  const l = lage(0, 0, w), m = (von + bis) / 2, biegung = geschwungen ? 2.6 : 0;
  const p: Pt[] = [[von, -breit], [m, -breit * 0.62 - biegung], [bis, 0, 1], [m, breit * 0.62 - biegung], [von, breit]];
  b.form(kurve(l.pt(p), true, 6), { f, rund: breit * 0.8, ao: 0.3, aoR: 1.4, glanz: 0.9, win: w });
}

function sonne(): Ebenen {
  const b = blatt();
  for (let i = 0; i < 16; i++) strahl(b, (i / 16) * Math.PI * 2 - Math.PI / 2, i % 2 ? [15, 28, 3.2] : [15, 37, 4], i % 2 === 1, (x, y) => mix3(GOLD, GOLD_H, klemme(1.2 - Math.hypot(x, y) / 36)));
  b.form(oval(0, 0, 18.6, 18.6), { f: GOLD_D, rund: 2, ao: 0.6, aoR: 2.4, glanz: 1 });
  b.form(oval(0, 0, 17, 17), { f: goldlauf(-19, 24), rund: 11, ao: 0.2, glanz: 0.9 });
  b.strich([[-10, -7, 0.5], [-5.4, -11.4, 1.1], [1, -13, 0.5]], hex('#fff6d6'), { glanz: 1, a: 0.85 });
  return fertig(b, DICHTE, [0, 0], 3.6);
}

const GLUT_O = hex('#ffcf74'), GLUT_M = hex('#ee7a35'), GLUT_U = hex('#a8352a');
const glut = (_x: number, y: number): RGB => { const t = klemme((y + 22) / 26); return t < 0.5 ? mix3(GLUT_O, GLUT_M, t * 2) : mix3(GLUT_M, GLUT_U, t * 2 - 1); };

/** Halbe Sonne hinter einem goldenen Horizont, darunter ihr Schein auf dem Wasser. */
function abend(): Ebenen {
  const b = blatt(), y = 8;
  const oben = (p: P2[]) => p.map(([u, v]): P2 => [u, Math.min(v + y, y)]);
  for (let i = 0; i <= 8; i++) { const w = -Math.PI + (i / 8) * Math.PI, l = lage(0, y, w), r = i % 2 ? 29 : 38, d = i % 2 ? 3 : 4; b.form(l.li([[17, -d], [r, 0], [17, d]]).map(([u, v]): P2 => [u, Math.min(v, y)]), { f: glut, rund: 2.6, ao: 0.3, aoR: 1.4, glanz: 0.8, win: w }); }
  b.form(oben(oval(0, 0, 18.4, 18.4, 0, 60)), { f: GLUT_U, rund: 2, ao: 0.6, aoR: 2.4, glanz: 0.9 });
  b.form(oben(oval(0, 0, 16.6, 16.6, 0, 60)), { f: (x, v) => glut(x, v - 10), rund: 11, ao: 0.2, glanz: 0.8 });
  b.strich([[-38, y + 2.4, 0.4], [-14, y + 2.2, 1.7], [14, y + 2.2, 1.7], [38, y + 2.4, 0.4]], GOLD, { glanz: 1, ao: 0.6, aoR: 2 });
  for (const [v, r] of [[9.4, 21], [15.4, 13], [20.6, 6]]) b.strich([[-r, y + v, 0.3], [-r * 0.2, y + v - 0.4, 1.5], [r * 0.3, y + v + 0.3, 1.3], [r, y + v, 0.3]], mix3(GLUT_M, GLUT_O, 0.35), { glanz: 0.8, ao: 0.4, aoR: 1.4 });
  return fertig(b, DICHTE, [0, 0], 3.6);
}

/** Vierzackiger Stern aus Silber. */
function stern(b: Blatt, x: number, y: number, r: number): void {
  const p = Array.from({ length: 8 }, (_v, i): P2 => { const w = (i / 8) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.3 : r; return [x + Math.cos(w) * q, y + Math.sin(w) * q]; });
  b.form(p, { f: SILBER_H, rund: r * 0.4, ao: 0.3, aoR: 1.4, glanz: 1 });
}

function mond(): Ebenen {
  const b = blatt(), n = 40, R = 27, r = 23, mx = 13, my = -3, d = Math.hypot(mx, my), phi = Math.atan2(my, mx), q = (R * R - r * r + d * d) / (2 * d);
  // Sichel: Kreis R ohne den Kreis r um (mx, my), von Schnittpunkt zu Schnittpunkt
  const u = Math.acos(q / R), v = Math.acos((q - d) / r), bogen = (cx: number, cy: number, g: number, von: number, bis: number): P2[] => Array.from({ length: n + 1 }, (_v, i) => { const w = von + ((bis - von) * i) / n; return [cx + Math.cos(w) * g, cy + Math.sin(w) * g]; });
  const sichel = [...bogen(0, 0, R, phi + u, phi + Math.PI * 2 - u), ...bogen(mx, my, r, phi + Math.PI * 2 - v, phi + v)];
  const f = (x: number, y: number): RGB => { const t = klemme((x + y + 40) / 62); return t < 0.5 ? mix3(SILBER_H, SILBER, t * 2) : mix3(SILBER, SILBER_D, t * 1.6 - 0.8); };
  b.form(sichel, { f, rund: 8, glanz: 1, win: (x, y) => Math.atan2(y, x) + 1.57 });
  for (const [x, y, r] of [[-19, -5, 2.2], [-18, 6, 1.5], [-12, 16.4, 1.9]]) b.form(oval(x, y, r, r), { f: mix3(SILBER, SILBER_D, 0.4), rund: 1.2, flach: -1, ao: 0.1, aoR: 0.6, glanz: 0.5 });
  stern(b, 10, -6, 10);
  stern(b, 26, 4, 5.6);
  stern(b, 13, 14, 4.4);
  return fertig(b, DICHTE, [0, 0], 3.6);
}

const KLINGE = hex('#a7b1bd'), KLINGE_D = hex('#5d6777'), KLINGE_H = hex('#eef4f8');

/** Schwert mit dem Knauf bei `v` > 0 und der Spitze nach oben, um w gedreht. */
export function klinge(b: Blatt, x: number, y: number, w: number, s: number): void {
  const l = lage(x, y, w, s);
  b.form(l.li([[-3.2, 0], [-2.8, -38], [0, -45], [0, 0]]), { f: mix3(KLINGE, KLINGE_D, 0.55), rund: 1.6 * s, ao: 0.5, aoR: 1.8 * s, glanz: 0.6, win: w + 1.57 });
  b.form(l.li([[0, 0], [0, -45], [2.8, -38], [3.2, 0]]), { f: mix3(KLINGE, KLINGE_H, 0.6), rund: 1.6 * s, ao: 0, glanz: 1, win: w + 1.57 });
  b.form(glied(l.gl([[0, 1, 1.7], [0, 10.4, 1.6]])), { f: hex('#6b2a20'), rund: 1.4 * s, ao: 0.4 });
  const stange: Gl[] = [[-10, -0.8, 1.6], [-4, 0.8, 1.6], [4, 0.8, 1.6], [10, -0.8, 1.6]];
  b.form(glied(l.gl(stange)), { f: GOLD, rund: 1.6 * s, ao: 0.6, aoR: 1.6 * s, glanz: 1, win: w });
  b.form(oval(...l.p(0, 12.6), 3 * s, 3 * s), { f: GOLD_H, rund: 2 * s, ao: 0.5, aoR: 1.4 * s, glanz: 1 });
}

function klingen(): Ebenen {
  const b = blatt();
  klinge(b, 18.6, 17, -0.8, 1.14);
  klinge(b, -18.6, 17, 0.8, 1.14);
  b.form(oval(0, -1, 6.8, 6.8), { f: GOLD_D, rund: 2.4, ao: 0.7, aoR: 2.4, glanz: 1 });
  b.form(oval(0, -1, 5, 5), { f: (x, y) => mix3(hex('#ff7a44'), hex('#8a1c22'), klemme((x + y + 8) / 15)), rund: 5, ao: 0.4, aoR: 1.4, glanz: 1 });
  return fertig(b, DICHTE, [0, 0], 3.6);
}

export const tageszeichen: Stueck[] = [
  stueck('zeichen', DICHTE, { tag: still(sonne), abend: still(abend), nacht: still(mond), welle: still(klingen), ...ebenenzeichen }),
  stueck('funke', DICHTE, { ruhe: still(() => lichtstern(40, DICHTE)) }),
];
