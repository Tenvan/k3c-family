// Tageszeit-Uhr (B-1576): ein Himmel, der im Kreis von Tag zu Nacht wechselt, im Goldreif, in der Mitte die Burg. Mittag oben, Abend rechts, Mitternacht unten, Morgen links.
import { Blatt, fbm, glatt, hex, klemme, kurve, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { fertig, GOLD_D, GOLD_H, goldlauf, lage, oval, SILBER, SILBER_H, still, stueck, type P2 } from './common';
import { kaemme } from './radarKit';

const DICHTE = 2.5, R = 42, TAU = Math.PI * 2;
/** Viertel ab Mittag im Uhrzeigersinn: Himmel innen und außen. */
const HIMMEL: [RGB, RGB][] = [
  [hex('#a9dcf0'), hex('#3f8fcf')], [hex('#ffb35a'), hex('#a53a3c')], [hex('#33498c'), hex('#0d1434')], [hex('#ffd0a8'), hex('#8a6a9e')],
];
const blatt = () => new Blatt(116, 116, 9, -58, -58);
/** Punkt beim Anteil `t` des Tages (0 = Mittag, oben) im Abstand `r`. */
const an = (t: number, r: number): P2 => [Math.sin(t * TAU) * r, -Math.cos(t * TAU) * r];

/** Himmelsfarbe am Punkt; `hart` 0..1 = wie scharf die Viertel aneinanderstoßen. */
function himmel(x: number, y: number, hart: number): RGB {
  const t = ((Math.atan2(x, -y) / TAU + 1) % 1) * 4, i = Math.floor(t), q = glatt(0.5 - 0.5 * (1 - hart), 0.5 + 0.5 * (1 - hart), t - i);
  const farbe = (k: number) => mix3(HIMMEL[k % 4][0], HIMMEL[k % 4][1], klemme((Math.hypot(x, y) - 8) / 34));
  const wolke = klemme((fbm(x / 13 + 4, y / 6, 4, 11) - 0.52) * 3.4), nacht = klemme((y + 6) / 26), f = mix3(farbe(i), farbe(i + 1), q);
  return mix3(f, mix3(hex('#fff4e2'), hex('#53669c'), nacht), wolke * (0.5 - 0.22 * nacht));
}

function reif(b: Blatt): void {
  b.form(oval(0, 0.8, R + 8.4, R + 8.4, 0, 80), { f: hex('#4a2a12'), rund: 2, ao: 0.6, aoR: 3 });
  b.form(oval(0, 0, R + 7, R + 7, 0, 80), { f: goldlauf(-R, R + 6), rund: 4.4, ao: 0.4, glanz: 1 });
  b.form(oval(0, 0, R + 1.6, R + 1.6, 0, 80), { f: GOLD_D, rund: 1.6, flach: -1, ao: 0.5, aoR: 2, glanz: 0.8 });
}

function sonne(b: Blatt, [x, y]: P2, s: number): void {
  for (let i = 0; i < 12; i++) { const l = lage(x, y, (i / 12) * TAU - Math.PI / 2, s); b.form(l.li([[8.4, -2.2], [i % 2 ? 13 : 16.4, 0], [8.4, 2.2]]), { f: GOLD_H, rund: 1.2, ao: 0.4, aoR: 1.2, glanz: 0.8 }); }
  b.form(oval(x, y, 8.2 * s, 8.2 * s), { f: (_u, v) => mix3(hex('#fff2b0'), hex('#f0a42e'), klemme((v - y + 8) / 17)), rund: 5 * s, ao: 0.4, aoR: 1.6, glanz: 0.9 });
}

/** Halbe Sonne auf dem Horizont: `auf` = Morgen, sonst Abend. */
function halbsonne(b: Blatt, [x, y]: P2, s: number, auf: boolean): void {
  const hell = auf ? hex('#fff0c0') : hex('#ffd070'), tief = auf ? hex('#f09a86') : hex('#d8452c'), f = (_u: number, v: number): RGB => mix3(hell, tief, klemme((v - y + 11 * s) / (13 * s)));
  for (let i = 0; i < 7; i++) { const l = lage(x, y, -Math.PI + (i / 6) * Math.PI, s); b.form(l.li([[9, -1.9], [i % 2 ? 15.4 : 13, 0], [9, 1.9]]).map(([u, v]): P2 => [u, Math.min(v, y)]), { f: hell, rund: 1.2, ao: 0.3, aoR: 1, glanz: 0.7 }); }
  b.form(oval(x, y, 8.4 * s, 8.4 * s, 0, 40).map(([u, v]): P2 => [u, Math.min(v, y)]), { f, rund: 4.4 * s, ao: 0.4, aoR: 1.4, glanz: 0.8 });
  b.strich([[x - 14 * s, y + 0.8, 0.4], [x, y + 0.8, 1.3], [x + 14 * s, y + 0.8, 0.4]], auf ? hex('#fff0d0') : GOLD_H, { glanz: 0.9, ao: 0.5, aoR: 1.2 });
  for (const [d, r] of [[4.4, 8.6], [7.8, 4.6]]) b.strich([[x - r * s, y + d * s, 0.3], [x, y + d * s, 0.95], [x + r * s, y + d * s, 0.3]], tief, { glanz: 0.5, ao: 0.3, aoR: 1 });
}

function mond(b: Blatt, [x, y]: P2, s: number): void {
  const n = 26, a = 0.92, c = 1.12, l = lage(x, y, -0.25, s);
  const aussen = Array.from({ length: n + 1 }, (_v, i): P2 => { const w = a + ((TAU - 2 * a) * i) / n; return [Math.cos(w) * 10, Math.sin(w) * 10]; });
  const innen = Array.from({ length: n + 1 }, (_v, i): P2 => { const w = -c - ((TAU - 2 * c) * i) / n; return [6.06 - 3.6 + Math.cos(w) * 8.2 * 0.98, Math.sin(w) * 8.84]; });
  b.form(l.li([...aussen, ...innen]), { f: (u, v) => mix3(SILBER_H, SILBER, klemme((u - x + v - y + 12) / 26)), rund: 3 * s, ao: 0.5, aoR: 1.6, glanz: 1 });
}

function stern(b: Blatt, [x, y]: P2, r: number): void {
  b.form(Array.from({ length: 8 }, (_v, i): P2 => { const w = (i / 8) * TAU - Math.PI / 2, q = i % 2 ? r * 0.32 : r; return [x + Math.cos(w) * q, y + Math.sin(w) * q]; }), { f: SILBER_H, rund: r * 0.4, ao: 0.2, aoR: 1, glanz: 1 });
}
const sterne = (b: Blatt, l: [number, number, number][]) => { for (const [t, r, g] of l) stern(b, an(t, r), g); };

/** Umriss der Burg in der Mitte. */
const BURG: P2[] = [[-9.6, 6], [-9.6, -4], [-10.6, -4], [-10.6, -7.6], [-8.8, -7.6], [-8.8, -6], [-7.4, -6], [-7.4, -7.6], [-5.6, -7.6], [-5.6, -4], [-5.6, 0], [-3.4, 0], [-3.4, -9], [-4.4, -9], [0, -15.6], [4.4, -9], [3.4, -9], [3.4, 0], [5.6, 0], [5.6, -7.6], [7.4, -7.6], [7.4, -6], [8.8, -6], [8.8, -7.6], [10.6, -7.6], [10.6, -4], [9.6, -4], [9.6, 6]];

function himmelskreis(): Ebenen {
  const b = blatt();
  reif(b);
  b.form(oval(0, 0, R, R, 0, 80), { f: (x, y) => himmel(x, y, 0.15), rund: 2.4, ao: 0.4, aoR: 2, glanz: 0.4 });
  sterne(b, [[0.4, 34, 3], [0.44, 24, 1.7], [0.565, 25, 1.9], [0.6, 35, 3.2], [0.36, 26, 1.6], [0.65, 28, 1.7]]);
  sonne(b, an(0, 28.6), 0.78); halbsonne(b, an(0.25, 29.4), 0.72, false); mond(b, an(0.5, 29), 0.94); halbsonne(b, an(0.75, 29.4), 0.72, true);
  b.form(oval(0, 0, 16.4, 16.4, 0, 60), { f: goldlauf(-15, 17), rund: 2.6, ao: 0.8, aoR: 3, glanz: 1 });
  b.form(oval(0, 0, 13.6, 13.6, 0, 60), { f: (_x, y) => mix3(hex('#3f6a4c'), hex('#14261e'), klemme((y + 13) / 26)), rund: 2, flach: -1, ao: 0.4, aoR: 1.6, glanz: 0.6 });
  b.form(lage(0, 3.4, 0, 0.86).li(BURG), { f: goldlauf(-10, 9), rund: 1.3, ao: 0.7, aoR: 1.6, glanz: 1 });
  kaemme(b);
  return fertig(b, DICHTE, [0, 0], 4);
}

/** Der Edelstein auf dem Reif, nach oben; das Spiel dreht ihn um die Mitte. */
function spitze(): Ebenen {
  const b = blatt();
  b.form(kurve([[0, -29, 1], [-6.8, -43], [-5.2, -53], [0, -57, 1], [5.2, -53], [6.8, -43]]), { f: goldlauf(-58, -22), rund: 2.4, ao: 0.9, aoR: 2.4, glanz: 1 });
  b.form(oval(0, -45.6, 4.5, 6.4), { f: (x, y) => mix3(hex('#ff9a78'), hex('#c01c30'), klemme((x + y + 53) / 13)), rund: 3, ao: 0.5, aoR: 1.2, glanz: 1 });
  kaemme(b);
  return fertig(b, DICHTE, [0, 0], 2.4);
}

export const uhr: Stueck = stueck('uhr', DICHTE, { himmel: still(himmelskreis), spitze: still(spitze) });
