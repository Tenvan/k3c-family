// Pfähle mit Zeichen: Axt, Spitzhacke, Signalhorn; dazu das Gestell für die Schilde und die Flaschenpost.
import { Blatt, glatt, glied, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type Stueck } from '../../core';
import { fertig, GOLD, GOLD_H, holz, kippe, lage, LEDER, metall, SEIL, STAHL, STAHL_D, STAHL_H, stein, still, stueck, type Farbe, type P2 } from './common';
import { axt } from './gearIcons';
import { Glut } from './glow';
import { brocken } from './rock';

const PFAHL = holz(4, 1.57), BRETT = holz(8, 0, hex('#8a6240'), hex('#4c3221'), hex('#b98a5a')), TAFEL = holz(8, 0, hex('#5f4430'), hex('#33221a'), hex('#80603f'));

/** Pfahl im Boden mit Steinen am Fuß. */
function pfahl(b: Blatt, x: number, oben: number, dick: number): void {
  b.form(kurve([[x - dick, 5, 1], [x - dick * 0.9, oben * 0.5], [x - dick * 0.95, oben + 2, 1], [x - dick * 0.2, oben, 1], [x + dick * 0.9, oben + 1.4, 1], [x + dick * 0.96, oben * 0.5], [x + dick * 1.1, 5, 1]]), { f: PFAHL, rund: dick * 0.8, win: 1.57 });
  for (const [u, l] of [[-0.3, 12], [0.4, 18]]) b.wulst(glied([[x + u * dick, oben * 0.3, 0.3], [x + u * dick + 0.5, oben * 0.3 - l * 0.5, 0.6], [x + u * dick, oben * 0.3 - l, 0.2]]), -1.1, 0.7, -0.6);
  for (const [u, w, s] of [[-5, 8, 3], [5, 7, 4], [0.5, 6, 5]]) brocken(b, { x: x + u, y: 4.6, b: w, h: w * 0.62, n: 11, seed: s, f: stein(s, 0.3) });
}

/** Zwei Bretter, leicht schief angenagelt; hält das Werkzeug. */
function tafel(b: Blatt): void {
  const l = lage(0, -49.4, -0.05);
  for (const [y0, y1, r] of [[-16, -0.4, 0.6], [0.4, 15, -0.8]]) b.form(kurve(l.pt([[-20 + r, y1, 1], [-21 - r, y0 + 3], [-20.4, y0, 1], [20 - r, y0 - 0.6, 1], [21 + r, y0 + 5], [20.4, y1 - 0.5, 1]])), { f: TAFEL, rund: 2, ao: 0.6, aoR: 2.4, win: -0.05 });
  for (const [x, y] of [[-17, -12], [17, -12.4], [-17, 11], [17, 10.6]] as P2[]) { const [u, v] = l.p(x, y); b.strich([[u, v, 0.9], [u + 0.1, v, 0.9]], STAHL_D, { glanz: 1, ao: 0.4, aoR: 0.7 }); }
}

/** Spitzhacke: Kopf in (x, y), Stiel nach unten. */
export function spitzhacke(b: Blatt, x: number, y: number, w: number, s: number): void {
  const l = lage(x, y, w, s);
  b.form(glied(l.gl([[0, -4, 1.5], [0, 12, 1.3], [0, 27, 1.8]])), { f: holz(3, 1.57, hex('#a87a50'), hex('#5a3b26'), hex('#d4a874')), rund: 1.4 * s, ao: 0.5, aoR: 1.6 * s, win: w + 1.57 });
  b.form(kurve(l.pt([[-18.6, 6, 1], [-11, -1.6], [-3, -4.4], [3, -4.4], [11, -1.6], [18.6, 6, 1], [10, 2.6], [3, 1.4], [-3, 1.4], [-10, 2.6]])), { f: metall(STAHL, mix3(STAHL, STAHL_D, 0.6), STAHL_H, w, 13 * s, 4), rund: 1.9 * s, ao: 0.6, aoR: 1.6 * s, glanz: 0.9, win: w });
  b.strich(l.gl([[-15, 2, 0.4], [-9, -2, 0.6], [0, -3.8, 0.6], [9, -2, 0.6], [15, 2, 0.4]]), [1.05, 1.08, 1.1], { glanz: 1 });
}

function zeichentafel(werkzeug: (b: Blatt) => void): Ebenen {
  const b = new Blatt(66, 84, 6, -33, -74);
  pfahl(b, 0, -66, 3.1);
  tafel(b);
  werkzeug(b);
  const e = fertig(b);
  new Glut(e).eigen((_x, y) => 0.22 * glatt(-24, -40, y));
  return e;
}

/** Signalhorn am Lederriemen: Elfenbein mit Messingringen, am Pfahl mit Querholz. */
function hornpfahl(): Ebenen {
  const b = new Blatt(66, 84, 6, -33, -74), horn: Gl[] = [[-21.4, -47, 1.7], [-17, -35.4, 2.9], [-6, -27.4, 4.7], [7, -28.6, 6.6], [16, -39, 8.8]];
  pfahl(b, 0, -67, 3.2);
  b.form(glied([[-13.4, -57.4, 1.9], [0, -58.6, 2.2], [13.4, -57, 1.9]]), { f: BRETT, rund: 1.6, ao: 0.6, aoR: 2, win: 0 });
  for (const d of [-1.8, 0.6]) b.strich([[-3.6, -61.4 + d, 0.9], [3.8, -55.6 + d, 0.9]], SEIL, { ao: 0.4, aoR: 1 });
  b.strich([[-10.6, -57, 1.1], [-14, -46, 1.1], [-13, -33, 1.1]], LEDER, { ao: 0.4, aoR: 1.4 }).strich([[8, -57, 1.1], [8.6, -46, 1.1], [6, -32, 1.1]], LEDER, { ao: 0.4, aoR: 1.4 });
  const bein: Farbe = (x, y) => mix3(mix3(hex('#f6ead0'), hex('#c39c62'), klemme((x + 14) / -12 + 0.35)), hex('#8f6b40'), klemme((Math.sin((x - y) * 0.9) - 0.4) * 0.35));
  b.form(glied(horn), { f: bein, rund: 4, ao: 0.7, aoR: 3, glanz: 0.6, win: (x) => 0.5 + x * 0.04 });
  const l = lage(18.2, -41.6, 0.86);
  b.form(kurve(l.pt([[-10.6, 0], [0, -4.4], [10.6, 0], [0, 4.4]])), { f: GOLD, rund: 1.6, ao: 0.4, aoR: 1.4, glanz: 1 });
  b.form(kurve(l.pt([[-8.2, 0], [0, -3], [8.2, 0], [0, 3]])), { f: hex('#2a1c14'), rund: 1.4, flach: -1, ao: 0, lk: 0.4 });
  for (const [x, y, w, r] of [[-15.6, -33.6, 0.95, 3.6], [1, -27.6, -0.02, 6]]) b.strich(lage(x, y, w + 1.57).gl([[-r, 0, 1], [r, 0, 1]]), GOLD_H, { glanz: 1, ao: 0.5, aoR: 1 });
  b.strich([[-21.8, -48.4, 2.1], [-21, -46.4, 2.1]], GOLD, { glanz: 1, ao: 0.4, aoR: 0.8 });
  const e = fertig(b);
  new Glut(e).stern(12.6, -47, 6, 0.4);
  return e;
}

/** Gestell für die Schilde des Gruppenführers: Brett auf zwei Böcken, oben 30 über dem Boden. */
function gestell(): Ebenen {
  const b = new Blatt(74, 50, 6, -37, -42);
  for (const [k, lk] of [[-1.6, 0.55], [1.6, 1]]) for (const s of [-1, 1]) for (const v of [-1, 1]) b.form(glied([[s * 20 + v * 1.4, -27, 1.8], [s * 20 + v * 6 + k, 3 + (k > 0 ? 1 : -1), 2]]), { f: PFAHL, rund: 1.6, ao: 0.5, aoR: 2, lk, win: 1.57 });
  b.form(glied([[-21, -11, 1.5], [0, -10.4, 1.6], [21, -11.4, 1.5]]), { f: BRETT, rund: 1.4, ao: 0.6, aoR: 2, win: 0 });
  b.form(kurve([[-28, -27, 1], [28.4, -26.6, 1], [27, -31.4, 1], [-26.4, -31.8, 1]]), { f: (x, y) => mix3(BRETT(x, y), hex('#d3a672'), 0.25), rund: 1.8, ao: 0.4, win: 0 });
  kippe(b, 0, -0.6, 0.7);
  b.form(kurve([[-28.2, -23.4, 1], [28.4, -23, 1], [28.4, -27, 1], [-28.2, -27.4, 1]]), { f: BRETT, rund: 1.6, ao: 0.4, aoR: 1.4, win: 0 });
  for (const x of [-20, 20]) for (const d of [-1.6, 0.6, 2.8]) b.strich([[x + d - 1, -28.4, 0.9], [x + d, -24, 1], [x + d + 0.6, -20.6, 0.8]], SEIL, { ao: 0.4, aoR: 1 });
  return fertig(b);
}

/** Flaschenpost: grünes Glas mit Korken und Schriftrolle, halb im Sand. */
function flaschenpost(): Ebenen {
  const b = new Blatt(84, 60, 6, -42, -48), l = lage(-2, -12, -0.42), koerper: Pt[] = [[-23, -7.6], [-24.6, 0], [-23, 7.6], [-14, 9], [4, 8.6], [12, 5.6], [16, 3.4, 1], [26, 3.2, 1], [26, -3.2, 1], [16, -3.4, 1], [12, -5.6], [4, -8.6], [-14, -9]];
  b.form(kurve(l.pt(koerper)), { f: hex('#1f4b45'), rund: 6, glanz: 0.6, lk: 0.7 });
  b.form(kurve(l.pt([[-17, -5.6, 1], [6, -5, 1], [6.6, 4.4, 1], [-17, 5, 1]])), { f: (x, y) => mix3(hex('#f0dfb4'), hex('#b28e58'), klemme(Math.abs(y + 12 + x * 0.4) / 9)), rund: 3.4, ao: 0.5, aoR: 2, win: -0.42 });
  b.strich(l.gl([[-5.4, -5.6, 1.3], [-5, 0, 1.5], [-5.4, 5, 1.3]]), hex('#b8263a'), { ao: 0.4, aoR: 1 });
  b.form(kurve(l.pt(koerper)), { f: (x, y) => mix3(hex('#4fa58c'), hex('#a9ecd0'), klemme(-(y + 12 + x * 0.42) / 10)), rund: 6, ao: 0, a: 0.27, glanz: 1, win: -0.42 });
  b.strich(l.gl([[-19, -6, 0.5], [-8, -7, 0.95], [3, -6.4, 0.4]]), [1.2, 1.3, 1.25], { glanz: 1, a: 0.9 }).strich(l.gl([[-19, 6.4, 0.4], [-6, 7.2, 0.6], [4, 6.6, 0.3]]), hex('#8fe0c4'), { a: 0.6 });
  b.form(glied(l.gl([[17, 0, 4], [19, 0, 4]])), { f: hex('#5fb89c'), rund: 1.4, glanz: 1, ao: 0.4, aoR: 1 });
  b.form(glied(l.gl([[25.4, 0, 2.7], [31, 0, 3.1]])), { f: hex('#b58a58'), rund: 1.8, ao: 0.5, aoR: 1 });
  b.form(kurve([[-34, 4, 1], [-28, -3.4], [-19, -6], [-10, -2.4], [2, -0.6], [16, -2.2], [27, 0.6], [35, 4, 1]]), { f: stein(21, 0, hex('#c8ab78'), hex('#94784e'), hex('#e6cf9e')), rund: 3, ao: 0.6, aoR: 3, win: 0 });
  const e = fertig(b), [x, y] = l.p(-9, -6.6);
  new Glut(e).eigen((_u, v) => (v < -5 ? 0.16 : 0), [0.8, 1.1, 1]).stern(x, y, 8, 0.75, [0.85, 1, 0.95]);
  return e;
}

export const pfaehle: Stueck[] = [
  stueck('objekte/schild-axt', { idle: still(() => zeichentafel((b) => axt(b, 1.4, -58, 0.42, 1.42))) }),
  stueck('objekte/schild-spitzhacke', { idle: still(() => zeichentafel((b) => spitzhacke(b, 3.4, -59, 0.36, 1.16))) }),
  stueck('objekte/horn-pfahl', { idle: still(hornpfahl) }),
  stueck('objekte/schild-gestell', { idle: still(gestell) }),
  stueck('objekte/flaschenpost', { stand: still(flaschenpost) }),
];
