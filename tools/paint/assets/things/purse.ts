// Münzbeutel des Königs: Leder mit geprägter Krone und Goldkordel. Offen mit Goldschimmer, voll mit überquellenden Münzen.
import { Blatt, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type Stueck } from '../../core';
import { FEIN, fertig, GOLD, GOLD_D, GOLD_H, lage, oval, stoff, still, stueck } from './common';
import { Glut, GLUT_GOLD } from './glow';

const FARBE = stoff(hex('#a2602f'), hex('#4f2a16'), 13, 6), INNEN = hex('#2a1710');

/** Offener Rand oben, Falten laufen zur Kordel. */
export function beutel(b: Blatt, inhalt: () => void): void {
  const hinten: Pt[] = [[-19, -52, 1], [-11, -57.4], [0, -59.4], [11, -57.6], [19, -52, 1], [13, -45], [-13, -45]];
  b.form(kurve(hinten), { f: (x, y) => mix3(FARBE(x, y), INNEN, 0.55), rund: 3, lk: 0.7 });
  b.form(oval(0, -50.4, 16.4, 6.4), { f: INNEN, rund: 3, flach: -1, ao: 0, lk: 0.5 });
  inhalt();
  const leib: Pt[] = [[-13.4, -42], [-19, -36], [-26.4, -22], [-26, -7], [-16, 0.4], [0, 1.4], [16, 0.4], [26, -7], [26.4, -22], [19, -36], [13.4, -42]];
  b.form(kurve(leib), { f: FARBE, rund: 13, ao: 0.6, aoR: 4, win: (x) => 1.57 - x / 50 });
  const F: [Gl[], number][] = [[[[-9.6, -41, 0.6], [-15, -30, 1.5], [-17.4, -17, 0.6]], -1], [[[-4.4, -41, 0.6], [-6.6, -30, 1.6], [-7, -21, 0.5]], 1], [[[1, -41, 0.6], [1, -31, 1.4], [0.6, -24, 0.4]], -1], [[[6, -41, 0.6], [8.6, -30, 1.6], [9.4, -21, 0.5]], 1], [[[10.4, -41, 0.6], [16, -29, 1.4], [18.4, -16, 0.6]], -1]];
  for (const [p, k] of F) b.wulst(glied(p), k, 1.7, k > 0 ? 0.2 : -0.34);
  // Kragen über der Kordel, nach außen geschlagen
  b.form(kurve([[-13, -42, 1], [-17, -46.4], [-21.4, -51.4, 1], [-14.6, -48.6], [-8, -46.2], [0, -47.6], [8, -46], [14.6, -48.8], [21.4, -51.6, 1], [17, -46.4], [13, -42, 1], [0, -39.6]]), { f: (x, y) => mix3(FARBE(x, y), hex('#d28d4c'), 0.32), rund: 3, ao: 0.6, aoR: 2.4 });
  for (const x of [-9, -3.4, 3, 8.6]) b.wulst(glied([[x * 1.25, -48, 0.6], [x, -42, 1.1]]), x < 0 ? -1 : 1, 1.1, x < 0 ? -0.3 : 0.2);
  for (const [d, f] of [[0, GOLD], [2.2, mix3(GOLD, GOLD_D, 0.3)]] as const) b.strich([[-14, -41.6 + d, 1.2], [-6, -39.6 + d, 1.3], [6, -39.6 + d, 1.3], [14, -41.8 + d, 1.2]], f, { glanz: 1, ao: 0.5, aoR: 1.4 });
  b.strich([[7, -38.6, 1.1], [12, -33, 1.1], [11.4, -26, 1]], GOLD, { glanz: 1, ao: 0.5, aoR: 1.4 }).strich([[6, -38.4, 1], [6.6, -31, 1], [4.6, -26.4, 1]], GOLD, { glanz: 1, ao: 0.5, aoR: 1.4 });
  for (const [x, y] of [[11.4, -24], [4.4, -24.4]]) b.strich([[x, y - 1.6, 1.7], [x - 0.2, y + 2.6, 2.1]], GOLD_H, { glanz: 1, ao: 0.4, aoR: 1 });
  const l = lage(-3.4, -14.6, 0, 1.5);
  b.form(kurve(l.pt([[-5.6, 4.2, 1], [-6.6, -4, 1], [-2.9, -0.2, 1], [0, -6.2, 1], [2.9, -0.2, 1], [6.6, -4, 1], [5.6, 4.2, 1]]), true, 3), { f: (x, y) => mix3(GOLD, x + y < -16 ? GOLD_H : GOLD_D, 0.45), rund: 2, ao: 0.6, aoR: 1.6, glanz: 1 });
  b.strich(l.gl([[-5, 2.4, 0.4], [5, 2.4, 0.4]]), GOLD_D);
}

export function muenze(b: Blatt, x: number, y: number, r: number, platt: number, w: number, hell: number): void {
  b.form(oval(x + 0.3, y + 1, r, r * platt, w, 24), { f: hex('#8a5a1e'), rund: 1, ao: 0.6, aoR: 1.4, glanz: 0.6 });
  b.form(oval(x, y, r, r * platt, w, 24), { f: mix3(hex('#d8962a'), hex('#ffd96a'), hell), rund: 1.4, ao: 0, glanz: 1 });
  b.form(oval(x, y, r * 0.66, r * platt * 0.66, w, 20), { f: mix3(hex('#a8661a'), hex('#f0b944'), hell), rund: 1, flach: -0.8, ao: 0.2, aoR: 0.6, glanz: 0.8 });
}

function offen(): Ebenen {
  const b = new Blatt(72, 90, 9, -36, -84);
  beutel(b, () => { for (const [x, y, w, h] of [[-8, -49.4, -0.2, 0.3], [7.4, -49, 0.25, 0.5], [-0.6, -48, 0, 0.8]]) muenze(b, x, y, 6.2, 0.42, w, h); });
  const e = fertig(b, FEIN), g = new Glut(e, FEIN);
  g.eigen((_x, y) => 0.22 + 0.5 * Math.max(0, 1 - Math.abs(y + 50) / 8), [1, 0.9, 0.66]);
  g.schein(0, -52, 24, GLUT_GOLD, 0.62, 1.5, 0.75).stern(5, -51.4, 9, 0.9).stern(-10, -50, 5, 0.6);
  for (let i = 0; i < 9; i++) g.schein((hash2(i, 1) - 0.5) * 30, -56 - hash2(i, 2) * 10, 1.4, GLUT_GOLD, 1, 1);
  return e;
}

function voll(): Ebenen {
  const b = new Blatt(92, 102, 9, -46, -96);
  beutel(b, () => {
    for (let i = 0; i < 30; i++) { const t = i / 30, x = (hash2(i, 3) * 2 - 1) * (17 - 9 * (1 - t)), y = -62 + 14 * t + Math.abs(x) * 0.22; muenze(b, x, y, 5.6, 0.45 + 0.45 * hash2(i, 5), (hash2(i, 4) - 0.5) * 1.6, 0.25 + 0.75 * hash2(i, 6)); }
  });
  for (const [x, y, w, p, h] of [[-19, -45, 0.7, 0.7, 0.7], [18.6, -46, -0.6, 0.6, 0.9], [-29, -1.6, 0.05, 0.36, 0.5], [30, -1.4, -0.08, 0.38, 0.8], [24, 0.2, 0.1, 0.34, 0.3], [-22, -30, 1.1, 0.8, 0.8]]) muenze(b, x, y, 5.8, p, w, klemme(h));
  const e = fertig(b, FEIN), g = new Glut(e, FEIN);
  g.eigen(0.22, [1, 0.9, 0.66]).eigenGold(0, -52, 30, 0.4).schein(0, -54, 34, GLUT_GOLD, 0.46, 1.6, 0.8);
  g.stern(-6, -58, 9, 0.9).stern(11, -54, 6.5, 0.7).stern(30, -3, 4.5, 0.6);
  return e;
}

export const beutelstuecke: Stueck[] = [stueck('effekte/muenzbeutel', { idle: still(offen, { licht: [0, -52] }) }, FEIN), stueck('effekte/muenzbeutel-voll', { idle: still(voll, { licht: [0, -54] }) }, FEIN)];
