// Zeichen der fünf Rohstoffe, je an Form und Farbe erkennbar: Rundhölzer, Quader, Klumpen, Barren, Kristallspitzen.
import { Blatt, fbm, glied, hex, klemme, kurve, mix3, zufall, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { FEIN, fertig, holz, kippe, lage, metall, oval, SEIL, stein, still, stueck, type Farbe, type P2 } from './common';
import { Glut, GLUT_WEISS } from './glow';
import { brocken } from './rock';

/** Zeichen behalten nachts ihre Farbe: ein Teil leuchtet von selbst. */
export const zeichenglut = (e: Ebenen, k = 0.24): Glut => new Glut(e, FEIN).eigen(k, [1, 0.95, 0.88]);

const blatt = () => new Blatt(72, 56, 9, -33, -48);

/** Rundholz: Rinde nach hinten rechts, vorn die helle Schnittfläche mit Jahresringen. */
function rundholz(b: Blatt, x: number, y: number, r: number, seed: number): void {
  const lang: P2 = [15, -5.5], z = zufall(seed);
  b.form(glied([[x, y, r], [x + lang[0] * 0.5, y + lang[1] * 0.5, r * 0.98], [x + lang[0], y + lang[1], r * 0.94]]), { f: holz(seed, -0.35, hex('#80593c'), hex('#4a3122'), hex('#a98058')), rund: 5, ao: 0.6, aoR: 2.6, win: -0.35 });
  for (let i = 0; i < 6; i++) {
    const v = (z() * 1.7 - 0.85) * r, a = z() * 6;
    b.wulst(glied([[x + 5 + a, y + v - 2, 0.2], [x + 9 + a, y + v - 3.4, 0.6], [x + 13 + a, y + v - 4.6, 0.2]]), -1, 0.6, -0.7);
  }
  const ring: Farbe = (u, v) => {
    const d = Math.hypot(u - x - 0.6, (v - y + 0.5) * 1.04), k = Math.sin(d * 4.3 + Math.sin(Math.atan2(v - y, u - x) * 3 + seed) * 0.5) * 0.5 + 0.5;
    return mix3(hex('#e0b27a'), hex('#a8713e'), k * 0.75 + klemme(1 - d / 2.4) * 0.4);
  };
  b.form(oval(x, y, r * 0.92, r), { f: hex('#4a3226'), rund: 1, ao: 0 });
  b.form(oval(x, y, r * 0.78, r * 0.86), { f: ring, rund: 1.6, ao: 0.2, aoR: 0.7, win: (u, v) => Math.atan2(v - y, u - x) + 1.57 });
  kippe(b, -0.25, -0.05);
  for (let i = 0; i < 3; i++) {
    const w = z() * 6.28;
    b.strich([[x + 0.6, y, 0.25], [x + Math.cos(w) * r * 0.75, y + Math.sin(w) * r * 0.8, 0.4]], hex('#5b3820'));
  }
}

function hoelzer(): Ebenen {
  const b = blatt();
  rundholz(b, 7.5, -10, 9.6, 4);
  rundholz(b, -13, -10, 9.8, 5);
  rundholz(b, -3.5, -27.5, 9.6, 6);
  for (const d of [0, 2.2]) b.strich([[8 + d, -37.6, 1], [14.4 + d, -30, 1.2], [21 + d, -19, 1.2], [21.6 + d, -8, 1]], SEIL, { ao: 0.5, aoR: 1.2 });
  const e = fertig(b, FEIN);
  zeichenglut(e);
  return e;
}

/** Behauener Quader: Vorderseite, Oberseite, rechte Seite; je Fläche eine eigene Neigung, Kanten angeschlagen. */
export function quader(b: Blatt, [x, y]: P2, [w, h, t]: [number, number, number], seed: number): void {
  const r = zufall(seed), k = () => (r() - 0.5) * 1.7, dx = t * 0.62, dy = t * 0.42, f = stein(seed, 0, hex('#93908a'), hex('#605f62'), hex('#b9b5aa'));
  b.form(kurve([[x + w + k() * 0.4, y, 1], [x + w + dx, y - dy, 1], [x + w + dx + k(), y - h - dy, 1], [x + w, y - h, 1]]), { f: (u, v) => mix3(f(u, v), hex('#4c4b52'), 0.3), rund: 2, ao: 0.5, aoR: 3 });
  kippe(b, 0.75, 0.1);
  b.form(kurve([[x + k(), y - h, 1], [x + dx + k(), y - h - dy, 1], [x + w * 0.5 + dx, y - h - dy + k() * 0.7, 1], [x + w + dx, y - h - dy, 1], [x + w, y - h, 1]]), { f: (u, v) => mix3(f(u, v), hex('#d3cdbd'), 0.35), rund: 2, ao: 0.3, aoR: 2, win: 0 });
  kippe(b, 0.05, -0.8);
  b.form(kurve([[x, y - 1, 1], [x + 1.5, y + 0.6, 1], [x + w, y, 1], [x + w + k() * 0.3, y - h + 1.4, 1], [x + w - 1.6, y - h, 1], [x + w * 0.45, y - h + 0.8], [x + 1.2, y - h, 1], [x + k() * 0.4, y - h + 1.5, 1]]), { f, rund: 2.4, ao: 0.2, aoR: 1, win: 0.5 });
  kippe(b, -0.15, 0.05, 0.6);
  for (let i = 0; i < 7; i++) {
    const u = x + 2 + r() * (w - 5), v = y - 2 - r() * (h - 4);
    b.wulst(glied([[u, v, 0.3], [u + 1.6 + r() * 2, v - 1.2 + r() * 1.4, 0.6]]), r() < 0.5 ? 1 : -1, 0.8, r() < 0.5 ? 0.3 : -0.4);
  }
  b.wulst(glied([[x + w * 0.6, y - h + 0.5, 0.5], [x + w * 0.52, y - h * 0.7, 0.4], [x + w * 0.64, y - h * 0.45, 0.2]] as Gl[]), -1.2, 0.6, -0.8);
}

function steine(): Ebenen {
  const b = blatt();
  quader(b, [-3, 0], [21, 17, 12], 12);
  quader(b, [-24, 0.6], [19, 15, 12], 13);
  quader(b, [-15.5, -16.4], [23, 16.5, 12], 14);
  const e = fertig(b, FEIN);
  zeichenglut(e);
  return e;
}

/** Kupfer: gediegene, kantige Klumpen, blank in den Flächen, Grünspan in den Kerben. */
function kupfer(): Ebenen {
  const b = blatt(), f = metall(hex('#d4703c'), hex('#94401f'), hex('#ffb684'), 0.5, 13, 2);
  const farbe: Farbe = (x, y) => mix3(f(x, y), hex('#63b096'), 0.8 * klemme((fbm(x / 6, y / 5, 2, 31) - 0.6) * 9));
  brocken(b, { x: 13, y: 0, b: 25, h: 19, n: 12, seed: 5, f: farbe, glanz: 0.8 });
  brocken(b, { x: -7, y: 0.6, b: 39, h: 38, n: 17, seed: 22, f: farbe, glanz: 0.8 });
  brocken(b, { x: 5, y: 1.4, b: 15, h: 10, n: 10, seed: 9, f: farbe, glanz: 0.8 });
  const e = fertig(b, FEIN);
  zeichenglut(e).stern(-9, -31, 7, 0.55, [1, 0.8, 0.62]);
  return e;
}

/** Eisenbarren: Trapez von vorn, oben und an der Seite eine Fläche; geschichtet zu dritt. */
function barren(b: Blatt, x: number, y: number, seed: number): void {
  const f = metall(hex('#737a88'), hex('#343843'), hex('#c5ced8'), 0, 11, seed), o: P2 = [7.5, -4.6];
  b.form([[x + 23, y], [x + 23 + o[0], y + o[1]], [x + 19.5 + o[0], y - 13 + o[1]], [x + 19.5, y - 13]], { f: (u, v) => mix3(f(u, v), hex('#2b2e38'), 0.35), rund: 1.6, ao: 0.6, aoR: 3, glanz: 0.5 });
  kippe(b, 0.8, -0.1);
  b.form([[x + 3.5, y - 13], [x + 3.5 + o[0], y - 13 + o[1]], [x + 19.5 + o[0], y - 13 + o[1]], [x + 19.5, y - 13]], { f: (u, v) => mix3(f(u, v), hex('#dfe6ec'), 0.45), rund: 1.4, ao: 0.2, aoR: 1.4, glanz: 0.8, win: 0 });
  kippe(b, 0.1, -0.85);
  b.form(kurve([[x, y, 1], [x + 23, y, 1], [x + 19.5, y - 13, 1], [x + 3.5, y - 13, 1]]), { f, rund: 2, ao: 0.2, aoR: 1, glanz: 0.7, win: 0 });
  b.form(kurve([[x + 5.6, y - 3.2, 1], [x + 17.4, y - 3.2, 1], [x + 15.6, y - 9.6, 1], [x + 7.4, y - 9.6, 1]]), { f: (u, v) => mix3(f(u, v), hex('#4a505e'), 0.6), rund: 1.2, flach: -1.4, ao: 0, glanz: 0.5, win: 0 });
  b.strich([[x + 3.8, y - 13, 0.45], [x + 19.2, y - 13, 0.45]], hex('#eef3f6'), { glanz: 1 });
}

function eisen(): Ebenen {
  const b = blatt();
  barren(b, -1.5, 0, 3);
  barren(b, -27, 0.4, 4);
  barren(b, -14.6, -17.6, 5);
  const e = fertig(b, FEIN);
  zeichenglut(e).stern(5, -31, 6, 0.4, [0.8, 0.9, 1]);
  return e;
}

/** Kristallspitze: linke Fläche dunkel, rechte hell, dazwischen ein schmaler Grat. */
function spitze(b: Blatt, [x, y]: P2, h: number, w: number, dreh: number, hell: number): void {
  const l = lage(x, y, dreh), t = hex('#1f7f9a'), m = hex('#4fc3dc'), k = hex('#c8f6ff'), f = (a: RGB, c: RGB): Farbe => (_u, v) => mix3(a, c, klemme((y - v) / h + hell));
  b.form(l.li([[-w, 0], [-w, -h * 0.72], [0.1 * w, -h], [0.2 * w, -h * 0.6], [0.2 * w, 1]]), { f: f(t, m), rund: 1.6, ao: 0.4, aoR: 2, glanz: 0.7, win: dreh + 1.57 });
  kippe(b, -0.55, -0.2);
  b.form(l.li([[0.2 * w, 1], [0.2 * w, -h * 0.6], [0.1 * w, -h], [w, -h * 0.66], [w, 0]]), { f: f(m, k), rund: 1.6, ao: 0, glanz: 0.9, win: dreh + 1.57 });
  kippe(b, 0.6, -0.25);
  b.strich(l.gl([[0.2 * w, 0, 0.3], [0.2 * w, -h * 0.6, 0.55], [0.1 * w, -h * 0.98, 0.2]]), [1.1, 1.2, 1.2], { glanz: 1 });
}

function kristall(): Ebenen {
  const b = blatt(), SPITZEN: [P2, number, number, number, number][] = [[[-12, -4], 21, 4.4, -0.62, -0.1], [[12, -4], 23, 4.6, 0.58, 0], [[-7, -3], 31, 5.2, -0.26, -0.05], [[7.5, -3], 27, 5, 0.24, 0.1], [[0, -2], 40, 6.4, 0.02, 0.08]];
  for (const [p, h, w, d, k] of SPITZEN) spitze(b, p, h, w, d, k);
  b.form(kurve([[-21, 0.6], [-19, -6], [-10, -8.4], [-3, -5.4], [4, -8], [12, -7.6], [20, -5], [21.4, 0.8]]), { f: stein(17, 0, hex('#5d6068'), hex('#33353d'), hex('#8b8f96')), rund: 3, ao: 0.5, aoR: 2.4 });
  for (const p of [[[-12, -7, 0.3], [-9, -3, 0.6], [-11, 0, 0.3]], [[6, -7, 0.3], [4, -3, 0.6], [7, 0, 0.3]]] as Gl[][]) b.wulst(glied(p), -1, 0.8, -0.5);
  const e = fertig(b, FEIN), g = new Glut(e, FEIN);
  g.eigen((_x, y) => 0.34 * klemme((-4 - y) / 14), [0.7, 1, 1.1]).schein(0, -20, 26, [0.3, 0.8, 0.95], 0.2, 1.8);
  g.stern(1, -36, 8, 0.75, [0.85, 1, 1]).stern(11, -24, 5, 0.4, GLUT_WEISS);
  return e;
}

export const rohstoffe: Stueck[] = Object.entries({ holz: hoelzer, stein: steine, kupfer, eisen, kristall }).map(([n, male]) => stueck(`icons/icon-${n}`, { idle: still(male) }, FEIN));
