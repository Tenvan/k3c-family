// Münze mit geprägter Krone (dreht sich um die Hochachse) und ihr Platz im Stein: leer als Prägung, gefüllt mit Münze.
import { Blatt, glied, hex, kurve, mix3, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { FEIN, fertig, kippe, lage, oval, stein, still, stueck, type P2 } from './common';
import { Glut, GLUT_GOLD, puls } from './glow';

export const RAND = hex('#f2b93c'), FELD = hex('#a8661a'), PRAEGE = hex('#ffd96a'), KANTE = hex('#8a5a1e');
/** Halbmesser und halbe Dicke. */
const R = 12.6, D = 1.9;
export const KRONE: Pt[] = [[-5.6, 4.2, 1], [-6.6, -4, 1], [-2.9, -0.2, 1], [0, -6.2, 1], [2.9, -0.2, 1], [6.6, -4, 1], [5.6, 4.2, 1]];

/** Zugewandte Seite: Rand, vertieftes Feld, erhabene Krone; `schmal` = Breite durch die Drehung. */
function seite(b: Blatt, x: number, y: number, schmal: number, r: number, neigung: number): void {
  const farbe = (_u: number, v: number): RGB => mix3(RAND, hex('#c98a26'), Math.min(1, Math.max(0, (v - y) / (r * 2) + 0.4)));
  b.form(oval(x, y, r * schmal, r), { f: farbe, rund: 2.4, ao: 0, glanz: 1, win: 0.7 });
  kippe(b, neigung, -0.12);
  if (schmal < 0.24) return;
  b.form(oval(x, y, r * 0.76 * schmal, r * 0.76), { f: FELD, rund: 1.6, flach: -1.1, ao: 0.2, aoR: 0.8, glanz: 0.6, win: 0.7 });
  kippe(b, neigung, -0.12, 0.7);
  b.strich([[x - 6.4 * schmal, y + 6.1, 0.7], [x, y + 7.2, 0.7], [x + 6.4 * schmal, y + 6.1, 0.7]], RAND, { glanz: 1 });
  const k = KRONE.map(([u, v, e]): Pt => [x + u * schmal * (r / 12.6), y + v * (r / 12.6) + 0.6, e]);
  b.form(kurve(k, true, 3), { f: PRAEGE, rund: 1.4, ao: 0.5, aoR: 1, glanz: 1, win: 1.5 });
  kippe(b, neigung, -0.2, 0.6);
}

/** Münze um `dreh` gedreht: Rückseite, Rändel, zugewandte Seite. */
function muenze(b: Blatt, x: number, y: number, dreh: number): void {
  const c = Math.cos(dreh), s = Math.sin(dreh), vorn = Math.sign(c) || 1, breite = Math.max(0.05, Math.abs(c)), weg = D * s * vorn;
  const hinten = oval(x - weg, y, R * breite, R), halb = hinten.length / 2;
  if (Math.abs(weg) > 0.3) {
    const o = oval(x + weg, y, R * breite, R), n = o.length, q = halb / 2;
    // Hülle beider Ellipsen: eine Hälfte von der Rückseite, eine von der Vorderseite
    const teil = (l: P2[], a: number) => Array.from({ length: halb + 1 }, (_v, i) => l[(a + i) % n]);
    const huelle = weg > 0 ? [...teil(hinten, q), ...teil(o, q + halb)] : [...teil(o, q), ...teil(hinten, q + halb)];
    b.form(huelle, { f: KANTE, rund: 1.6, ao: 0, glanz: 0.8, win: 0 });
    kippe(b, -Math.sign(weg) * Math.abs(c) * 0.8, 0);
    for (let i = 1; i < 14; i++) {
      const v = -Math.cos((i / 14) * Math.PI) * R, u = Math.sqrt(1 - (v / R) ** 2) * R * breite;
      for (const z of [-1, 1]) if (z === -Math.sign(weg) || breite < 0.2) b.strich([[x - weg + z * u, y + v, 0.36], [x + weg + z * u, y + v, 0.36]], RAND, { glanz: 1 });
    }
  }
  seite(b, x + weg, y, breite, R, s * vorn * 0.85);
}

const LINKS_OBEN: P2 = [-6.6, -21];

function drehbild(i: number, n: number): Ebenen {
  const b = new Blatt(46, 46, 10, -23, -36), w = (i / n) * Math.PI;
  muenze(b, 0, -12.4, w);
  const e = fertig(b, FEIN), g = new Glut(e, FEIN), schmal = Math.abs(Math.cos(w)), hell = puls(i / n, 0.16, 0.09);
  g.eigen(0.42 + 0.14 * hell).schein(0, -12.4, 20, GLUT_GOLD, 0.16 + 0.1 * hell, 1.6);
  g.stern(LINKS_OBEN[0] * schmal + 1, LINKS_OBEN[1], 8.5, 0.95 * hell);
  return e;
}

/** Münzplatz: runder Pflasterstein mit gepresster Mulde, darin die Krone als Umriss. */
function platz(voll: boolean): Ebenen {
  const b = new Blatt(44, 44, 10, -22, -38), y = -15.4, l = lage(0, y);
  const rand: Pt[] = [[-15.2, -2], [-12.4, -10.4], [-4.4, -14.8], [5.6, -14.6], [13, -9.4], [15.3, 0.8], [12.2, 10.2], [3.8, 14.9], [-6.2, 14.2], [-13.4, 8.4]];
  b.form(kurve(l.pt(rand)), { f: stein(5, 0.3, hex('#cfc6b4'), hex('#9a938a'), hex('#e8dfca')), rund: 4, win: 0.6 });
  for (const p of [[[-14, -3, 0.2], [-12.4, 0.6, 0.5], [-13.2, 4, 0.2]], [[8, 13.4, 0.2], [10, 10.4, 0.5], [12.6, 8.6, 0.2]], [[2, -14.4, 0.2], [3.4, -12.6, 0.4], [7, -12.6, 0.2]]] as [number, number, number][][]) b.wulst(glied(l.gl(p)), -1, 0.7, -0.6);
  b.form(oval(0, y, 12.3, 12.3), { f: (u, v) => mix3(stein(9)(u, v), hex('#4a4641'), 0.3), rund: 2, flach: -1.5, ao: 0, lk: 0.8, win: 0.6 });
  if (voll) muenze(b, 0, y + 0.3, 0);
  else {
    b.form(oval(0, y, 9.4, 9.4), { f: (u, v) => mix3(stein(9)(u, v), hex('#b0a797'), 0.35), rund: 1.4, ao: 0.3, aoR: 0.8, win: 0.6 });
    b.form(kurve(l.pt(KRONE.map(([u, v, e]): Pt => [u * 0.86, v * 0.86 + 0.5, e])), true, 3), { f: hex('#35322f'), rund: 1, flach: -1.4, ao: 0, lk: 0.7 });
  }
  const e = fertig(b, FEIN);
  if (voll) new Glut(e, FEIN).eigen((x, v) => (Math.hypot(x, v - y) < R ? 0.45 : 0)).schein(0, y, 19, GLUT_GOLD, 0.24, 1.5).stern(-6.4, y - 8, 7, 0.75);
  return e;
}

export const muenzen: Stueck[] = [
  stueck('icons/muenze', { idle: { frames: 12, fps: 12, male: drehbild } }, FEIN),
  stueck('icons/muenze-platz', { idle: still(() => platz(false)), voll: still(() => platz(true)) }, FEIN),
];
