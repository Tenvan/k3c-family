// Radar-Zeichen der Lebenden: Gegner, Schar, Boss und die Könige. Blau trägt ein Banner, Weinrot einen runden Schild; gestürzt fehlt die Krone.
import { glied, hex, klemme, kurve, mix3, type Blatt, type Ebenen, type RGB } from '../../core';
import { GOLD, GOLD_H, goldlauf, oval, type P2 } from './common';
import { FORM, HELL, radarblatt, zeichen } from './radarKit';

const GLUT = hex('#ffe36a'), HORN = hex('#f3e2bf'), DROHT = hex('#ffb09a');

/** Gehörnte rote Fratze bei (x, y), `s`-fach. */
function fratze(b: Blatt, x: number, y: number, s: number): void {
  const P = (l: P2[]): P2[] => l.map(([u, v]) => [x + u * s, y + v * s]), haut = (_X: number, Y: number): RGB => mix3(hex('#ff5a3c'), hex('#8c1420'), klemme((Y - y + 26 * s) / (28 * s)));
  for (const e of [-1, 1]) b.form(glied([[x + e * 8 * s, y - 20 * s, 4 * s], [x + e * 15 * s, y - 27 * s, 2.8 * s], [x + e * 15 * s, y - 37 * s, 0.5 * s]]), { f: HORN, ...FORM, glanz: 0.6 });
  b.form(kurve(P([[-14, -15], [-9, -26], [0, -28], [9, -26], [14, -15], [8, -4], [0, 0], [-8, -4]])), { f: haut, rund: 6 * s, ao: 0.7, aoR: 3 * s, glanz: 0.5 });
  for (const e of [-1, 1]) b.form(P([[e * 2, -13], [e * 11, -20], [e * 9, -10.6]]), { f: GLUT, rund: 0.8, flach: -0.2, ao: 0.6, aoR: 1.4 });
}

export function gegner(): Ebenen {
  const b = radarblatt();
  fratze(b, 0, 0, 1.02);
  return zeichen(b, DROHT, 13);
}

/** Drei Fratzen dicht beieinander: Hier kommt mehr als einer. */
export function schar(): Ebenen {
  const b = radarblatt();
  for (const [x, y, s] of [[-17, -4, 0.8], [17, -4, 0.8], [0, 0, 1.08]]) fratze(b, x, y, s);
  return zeichen(b, DROHT, 26);
}

/** Breiter Knochenschädel mit ausladenden Hörnern und glühenden Augen. */
export function boss(): Ebenen {
  const b = radarblatt(84), knochen = (x: number, y: number): RGB => mix3(hex('#fff2d6'), hex('#a8845e'), klemme((y + 40) / 46 + x * 0.008));
  for (const e of [-1, 1]) b.form(glied([[e * 13, -32, 6.4], [e * 26, -34, 5.4], [e * 34, -44, 3.8], [e * 33, -58, 0.6]]), { f: (x, y) => mix3(hex('#7a2018'), hex('#2a0a10'), klemme((Math.sin((Math.abs(x) - y) * 0.7) + 1) * 0.35)), ...FORM, rund: 4, glanz: 0.7 });
  b.form(kurve([[-20, -24], [-15, -42], [0, -47], [15, -42], [20, -24], [14, -13], [11, 0, 1], [-11, 0, 1], [-14, -13]]), { f: knochen, rund: 7, ao: 0.7, aoR: 3, glanz: 0.4 });
  for (const e of [-1, 1]) {
    b.form([[e * 2.6, -22], [e * 15.6, -31], [e * 15, -18], [e * 6, -15.6]], { f: hex('#3a0608'), rund: 1.6, flach: -0.8, ao: 0.4, aoR: 1.6 });
    b.form(oval(e * 9, -22, 3.6, 3.2), { f: hex('#ff5a1e'), rund: 1, ao: 0 }).form(oval(e * 9, -22, 1.6, 1.5), { f: hex('#fff0a0'), rund: 0.6, ao: 0 });
  }
  b.form([[0, -17], [3.4, -10], [-3.4, -10]], { f: hex('#3a0608'), rund: 0.6, flach: -1, ao: 0 });
  for (const x of [-6, 0, 6]) b.strich([[x, -7, 0.9], [x, 0, 0.9]], hex('#4a2418'), { ao: 0 });
  return zeichen(b, hex('#ff8a5a'), 22);
}

/** Schwere Krone, unterer Rand bei y. */
function krone(b: Blatt, y: number, s: number): void {
  const zacken: P2[] = [[-14, 0], [-17, -17], [-7.6, -9], [0, -21], [7.6, -9], [17, -17], [14, 0]];
  b.form(zacken.map(([u, v]) => [u * s, y + v * s]), { f: goldlauf(y - 21 * s, y + 2), rund: 2.4, ao: 0.7, aoR: 2.4, glanz: 1 });
  for (const [u, v] of [[-17, -18], [0, -22.4], [17, -18]]) b.form(oval(u * s, y + v * s, 2.9 * s, 2.9 * s), { f: GOLD_H, rund: 1.4, ao: 0.3, aoR: 1, glanz: 1 });
}

/** Farben eines Königs: hell, satt, tief. */
type Tracht = [RGB, RGB, RGB];
const BLAU: Tracht = [hex('#7cc0ff'), hex('#2470e0'), hex('#0c2c78')], ROT: Tracht = [hex('#ff6f92'), hex('#b8143e'), hex('#4c0418')];
const matt = (t: Tracht): Tracht => t.map((f) => mix3(f, hex('#55606a'), 0.55)) as Tracht;
const tuch = ([hell, mitte, tief]: Tracht) => (x: number, y: number): RGB => mix3(mix3(hell, mitte, klemme((x + 22) / 20)), tief, klemme((x + y * 0.4 + 6) / 30));

/** Banner mit Schwalbenschwanz am Querholz. */
export function blau(steht: boolean): Ebenen {
  const b = radarblatt(), t = steht ? BLAU : matt(BLAU);
  b.form([[-15, -33], [15, -33], [15.6, 0], [0, -11], [-15.6, 0]], { f: tuch(t), rund: 4, ao: 0.5, aoR: 2, glanz: 0.5 });
  b.form([[-3.4, -31], [3.4, -31], [3.4, -11], [0, -13], [-3.4, -11]], { f: steht ? HELL : hex('#8e979c'), rund: 1.2, ao: 0.3, aoR: 1, nur: true });
  b.form(glied([[-19, -34, 2.8], [19, -34, 2.8]]), { f: steht ? GOLD : hex('#7c7464'), rund: 2, ao: 0.4, aoR: 1.4, glanz: 0.9 });
  if (steht) krone(b, -37, 0.98);
  return zeichen(b, steht ? hex('#d8efff') : hex('#8fa2b0'), 15);
}

/** Runder Schild mit Goldrand, Kreuzband und Buckel. */
export function rot(steht: boolean): Ebenen {
  const b = radarblatt(), t = steht ? ROT : matt(ROT), rand = steht ? GOLD : hex('#7c7464');
  b.form(oval(0, -18, 19, 18), { f: rand, rund: 3, ao: 0.5, aoR: 2, glanz: 1 }).form(oval(0, -18, 14.6, 13.8), { f: tuch(t), rund: 3, ao: 0.6, aoR: 2, glanz: 0.6 });
  for (const p of [[[-3, -33], [3, -33], [3, -3], [-3, -3]], [[-16, -21], [16, -21], [16, -15], [-16, -15]]] as P2[][]) b.form(p, { f: rand, rund: 1.4, ao: 0.5, aoR: 1.4, glanz: 0.8, nur: true });
  b.form(oval(0, -18, 5.4, 5.2), { f: steht ? GOLD_H : hex('#9a9484'), rund: 3, ao: 0.7, aoR: 2, glanz: 1 });
  if (steht) krone(b, -34, 0.98);
  return zeichen(b, steht ? hex('#ffe0e6') : hex('#a89a9e'), 15);
}
