// Lichtstern: fünf facettierte Zacken aus hellem Gold, wiegt sich in der Schwebe, Strahlen und Funken kreisen um ihn.
import { Blatt, hash2, hex, mix3, type Ebenen, type Stueck } from '../../core';
import { fertig, inUnits, kippe, lage, stueck, type P2 } from './common';
import { Glut, GLUT_GOLD, GLUT_WEISS } from './glow';

const TAU = Math.PI * 2, HELL = hex('#ffe79c'), MITTE = hex('#eaaa34'), TIEF = hex('#a8641a');
const lagePunkt = (t: number): P2 => [0, -22.4 + 1.6 * Math.sin(TAU * t)];

function stern(i: number, n: number): Ebenen {
  const b = new Blatt(64, 64, 6, -32, -54), t = i / n, [x, y] = lagePunkt(t), w = 0.13 * Math.sin(TAU * t + 0.8), R = 14.5, r = 6.4, l = lage(x, y, w);
  const ecke = (k: number): P2 => { const a = -Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; };
  b.form(l.li(Array.from({ length: 10 }, (_v, k) => ecke(k))), { f: MITTE, rund: 3, glanz: 1 });
  for (let k = 0; k < 10; k++) {
    const a = ecke(k), c = ecke(k + 1), m = Math.atan2(a[1] + c[1], a[0] + c[0]) + w, hell = 0.5 - 0.5 * Math.sin(m - 0.6) * (k % 2 ? 1 : 0.55);
    b.form(l.li([[0, 0], a, c]), { f: mix3(k % 2 ? TIEF : MITTE, HELL, hell), rund: 1.6, ao: 0, glanz: 1, win: m });
    kippe(b, Math.cos(m) * 0.6, Math.sin(m) * 0.6);
  }
  const e = fertig(b), g = new Glut(e), puls = 0.5 + 0.5 * Math.sin(TAU * t);
  g.eigen(0.46 + 0.1 * puls, [1, 0.88, 0.58]).schein(x, y, 25, GLUT_GOLD, 0.4 + 0.12 * puls, 1.5);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + 0.2 * Math.sin(TAU * t), lang = (k % 2 ? 15 : 20.5) + 1.6 * Math.sin(TAU * (t * (k % 2 ? 2 : 1) + k * 0.37));
    g.zug([[x + Math.cos(a) * 9, y + Math.sin(a) * 9, 1], [x + Math.cos(a) * lang, y + Math.sin(a) * lang, 0.1]], (u) => [GLUT_GOLD, 0.6 * (1 - u)]);
  }
  for (let k = 0; k < 7; k++) {
    const a = hash2(k, 1) * TAU + TAU * t, d = 15 + 6 * hash2(k, 2), hell = 0.5 + 0.5 * Math.sin(TAU * (t * 2 + hash2(k, 3)));
    g.schein(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55, 1.9, GLUT_WEISS, 0.35 + 0.75 * hell, 1);
  }
  return e;
}

export const lichtstern: Stueck = stueck('objekte/stern', { idle: { frames: 12, fps: 10, male: stern, punkte: (i, n) => inUnits({ licht: lagePunkt(i / n) }) } });
