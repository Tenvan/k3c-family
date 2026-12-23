// Gefallene Krone: liegt schräg auf ihrem Reif, man sieht hinein. Zacken, Perlen und Rubin wie auf dem Kopf des Königs.
import { Blatt, hex, klemme, kurve, mix3, zufall, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { FEIN, fertig, GOLD, GOLD_H, lage, stueck } from './common';
import { Glut, GLUT_GOLD, puls } from './glow';

/** Reif: Halbmesser, Stauchung durch den Blick von oben, Höhe des Bands; Zahl der Zacken. */
const RB = 19, PLATT = 0.3, BAND = 8.4, ZACKEN = 9, KIPP = -0.2;
const INNEN = hex('#5c3a16'), TIEF = hex('#b97a28');
const L = lage(1, -5.6, KIPP);
type Raumpunkt = (a: number, h: number, k?: number) => [number, number];

/** Punkt auf dem Reif: Winkel a (0 = vorn), Höhe h, nach außen geneigt mit k. */
const reif: Raumpunkt = (a, h, k = 1) => [RB * k * Math.sin(a), RB * PLATT * k * Math.cos(a) - h];

/** Zacken einer Hälfte (vorn oder hinten), jeder eine Lilie im Kleinen: breiter Fuß, schlanke Spitze, Perle. */
function zacken(b: Blatt, vorn: boolean): void {
  for (let i = 0; i < ZACKEN; i++) {
    const a = ((i + 0.5) / ZACKEN) * Math.PI * 2 + Math.PI, ca = Math.cos(a);
    if (ca > 0 !== vorn) continue;
    const h = BAND + (i % 2 ? 15.5 : 19), k = 1.16, q = Math.PI / ZACKEN;
    const p: Pt[] = [[...reif(a - q, BAND - 1), 1], [...reif(a - q, BAND + 2, 1.03), 1], [...reif(a - q * 0.34, BAND + 9, 1.08)], [...reif(a, h, k), 1], [...reif(a + q * 0.34, BAND + 9, 1.08)], [...reif(a + q, BAND + 2, 1.03), 1], [...reif(a + q, BAND - 1), 1]];
    const hell: RGB = mix3(GOLD, TIEF, 0.15 + 0.5 * Math.abs(Math.sin(a)));
    b.form(kurve(L.pt(p), true, 5), { f: vorn ? hell : mix3(INNEN, TIEF, 0.35), rund: 3, ao: vorn ? 0.45 : 0.2, aoR: 2, glanz: vorn ? 0.9 : 0.2, lk: vorn ? 1 : 0.6, win: 1.5 });
    if (vorn) b.wulst(kurve(L.pt([[...reif(a - q * 0.3, BAND + 1.5)], [...reif(a, h - 4.5, 1.1)], [...reif(a + q * 0.3, BAND + 1.5)]]), true, 4), 0.8, 0.8, 0.2);
    const [x, y] = L.p(...reif(a, h + 1.2, k + 0.01));
    b.strich([[x, y, 2], [x + 0.2, y, 2]], vorn ? hex('#ffe6a0') : hex('#c08a40'), { glanz: 1, ao: 0.4, aoR: 1 });
  }
}

/** Band mit Perlrand oben und unten, Rubin in der Mitte, Saphire daneben. */
function band(b: Blatt): void {
  const bogen = (h: number, n = 12, w = 1.5708): [number, number][] => Array.from({ length: n + 1 }, (_v, i) => reif(-w + (2 * w * i) / n, h));
  b.form(kurve(L.pt([...bogen(BAND), ...bogen(-0.4).reverse()].map(([x, y]): Pt => [x, y]))), {
    f: (x, y) => mix3(GOLD, TIEF, klemme(0.1 + Math.abs(x - 1) / 34 + (y + 6) / 60)), rund: 3.4, ao: 0.5, aoR: 2.4, glanz: 0.9, win: 0,
  });
  for (const h of [BAND - 0.6, 0.6]) b.strich(L.gl(bogen(h).map(([x, y]) => [x, y, 0.8])), mix3(GOLD, GOLD_H, 0.45), { glanz: 1, ao: 0.4, aoR: 1 });
  for (const [a, f, r] of [[0, '#c01c2e', 2.5], [-0.72, '#2f5fc0', 1.8], [0.72, '#2f5fc0', 1.8], [-1.2, '#c01c2e', 1.3], [1.2, '#c01c2e', 1.3]] as [number, string, number][]) {
    const [x, y] = L.p(...reif(a, BAND / 2)), s = Math.cos(a) * 0.5 + 0.5;
    b.strich([[x, y, (r + 0.9) * s], [x + 0.1, y, (r + 0.9) * s]], TIEF, { ao: 0.3, aoR: 1 });
    b.strich([[x, y, r * s], [x + 0.1, y, r * s]], hex(f), { glanz: 1, rund: 1.4 });
    b.strich([[x - 0.7 * s, y - 0.8, 0.5], [x - 0.4 * s, y - 0.9, 0.5]], [1.2, 1.1, 1.1], { glanz: 1 });
  }
}

function krone(i: number, n: number): Ebenen {
  const b = new Blatt(74, 66, 9, -37, -55), t = i / n;
  zacken(b, false);
  const innen = Array.from({ length: 28 }, (_v, k): Pt => [...reif((k / 28) * Math.PI * 2, BAND - 0.5)] as Pt);
  b.form(kurve(L.pt(innen)), { f: (x) => mix3(INNEN, hex('#2c1a0c'), klemme(0.5 - x / 40)), rund: 4, flach: -1, ao: 0, lk: 0.55, win: 0 });
  zacken(b, true);
  band(b);
  const e = fertig(b, FEIN), g = new Glut(e, FEIN), r = zufall(3);
  g.eigen(0.36).schein(1, -16, 34, GLUT_GOLD, 0.16, 1.7, 0.8);
  // Der Glanz wandert über drei Zacken, dazu ein Blitzen im Rubin
  const spitze = (k: number) => L.p(...reif(((k + 0.5) / ZACKEN) * Math.PI * 2 + Math.PI, BAND + (k % 2 ? 16.5 : 20), 1.17));
  for (const [k, m, s] of [[3, 0.12, 9], [4, 0.36, 12], [6, 0.66, 8.5]]) g.stern(...spitze(k), s, puls(t, m, 0.07));
  g.stern(...L.p(...reif(0, BAND / 2 + 0.6)), 6, 0.7 * puls(t, 0.86, 0.06), [1, 0.62, 0.6]);
  for (let k = 0; k < 5; k++) {
    const p = (t + r()) % 1, x = (r() - 0.5) * 40;
    g.schein(x, -10 - 26 * p - r() * 8, 1.5, GLUT_GOLD, 0.9 * Math.sin(p * Math.PI), 1);
  }
  return e;
}

export const kronenzeichen: Stueck = stueck('icons/icon-krone', { idle: { frames: 16, fps: 8, male: krone } }, FEIN);
