// Ladeplätze am Steg: Pfahl mit Ausleger, daran schaukelt ein Schild mit Münzen, Schwert und Schild oder Kiste. Dazu die Fracht an Deck: Beutel und Kiste.
import { Blatt, glied, hash2, hex, klemme, kurve, mix3, type Bewegung, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { EISEN, EISEN_D, fertig, GOLD, GOLD_D, GOLD_H, holz, inUnits, kippe, lage, oval, SEIL, STAHL, stein, still, stoff, stueck, type P2 } from './common';
import { schwert } from './gearIcons';
import { Glut } from './glow';
import { brocken } from './rock';
import { rundschild, WAPPEN } from './shield';

type Lage = ReturnType<typeof lage>;
const TAU = Math.PI * 2, STAMM = holz(61, 1.57, hex('#7a6552'), hex('#43362c'), hex('#a8917a')), BRETT = holz(62, 0, hex('#8d6846'), hex('#4f3625'), hex('#bd9160')), TAFEL = holz(66, 0, hex('#5b4332'), hex('#32231a'), hex('#7d5e44')), BLAU = hex('#2f62b8');

/** Pfahl des Stegs mit Tauwerk, Ausleger nach rechts, Steine und Tang am Fuß. */
function steg(b: Blatt): void {
  b.form(glied([[-15, 5, 3.6], [-15.4, -30, 3.3], [-15, -62, 3.1]]), { f: STAMM, rund: 2.8, win: 1.57 });
  b.form(oval(-15, -62.4, 3.4, 1.6), { f: hex('#b39c80'), rund: 1, ao: 0.4, aoR: 1 });
  b.form(glied([[-15, -41, 1.5], [-5, -54, 1.4]]), { f: STAMM, rund: 1.2, ao: 0.5, aoR: 2 });
  b.form(glied([[-20, -56, 2], [2, -56.8, 2], [21, -56.4, 1.8]]), { f: holz(64, 0, hex('#7a6552'), hex('#43362c'), hex('#a8917a')), rund: 1.7, ao: 0.6, aoR: 2, win: 0 });
  for (const d of [-2.4, 0, 2.4]) b.strich([[-18.6, -58 + d, 1.1], [-15, -56 + d, 1.3], [-11.6, -57.4 + d, 1.1]], SEIL, { ao: 0.5, aoR: 1.2 });
  for (let i = 0; i < 4; i++) b.strich([[-18.8, -9 - i * 2.2, 1.1], [-15.2, -7.6 - i * 2.2, 1.3], [-11.6, -9 - i * 2.2, 1.1]], mix3(SEIL, hex('#7a6748'), hash2(i, 3)), { ao: 0.5, aoR: 1.2 });
  b.strich([[-12, -10, 1], [-8.6, -5, 1], [-6.4, 3, 0.8]], SEIL, { ao: 0.4, aoR: 1 });
  for (const [x, w, h, s] of [[-21, 9, 6, 3], [-9, 8, 5, 4]]) brocken(b, { x, y: 5, b: w, h, n: 11, seed: s, f: stein(s, 0.5) });
  for (let i = 0; i < 6; i++) { const x = -19 + i * 1.7; b.strich([[x, 2, 1], [x + (hash2(i, 1) - 0.5) * 3, -4 - 4 * hash2(i, 2), 0.3]], mix3(hex('#33502f'), hex('#6f8040'), hash2(i, 5)), { ao: 0.2, aoR: 1 }); }
}

/** Hängendes Schild an zwei Ketten, gedreht um den Ausleger; liefert die Lage der Tafelmitte. */
function tafel(b: Blatt, w: number): Lage {
  const an = lage(4, -56, w);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.form(oval(...an.p(s * 11, 1.4 + i * 2.1), i % 2 ? 0.7 : 1.2, 1.4, w, 12), { f: EISEN, rund: 0.6, ao: 0.4, aoR: 0.8, glanz: 0.8 });
  const [mx, my] = an.p(0, 23), l = lage(mx, my, w);
  for (const [y0, y1, r] of [[-16, -5.4, 0.6], [-5, 5, -0.5], [5.4, 15.4, 0.4]]) b.form(kurve(l.pt([[-16 + r, y1, 1], [-16.6 - r, y0 + 2], [-16.2, y0, 1], [16 - r, y0 - 0.3, 1], [16.8 + r, y0 + 4], [16.2, y1 - 0.2, 1]])), { f: TAFEL, rund: 1.8, ao: 0.5, aoR: 1.6, win: w });
  for (const s of [-1, 1]) b.form(glied(l.gl([[s * 13.4, -16.4, 1.2], [s * 13.6, 15.8, 1.2]])), { f: EISEN, rund: 1, ao: 0.5, aoR: 1.4, glanz: 0.6 });
  for (const s of [-1, 1]) for (const v of [-12, 0, 11.6]) b.strich(l.gl([[s * 13.5, v, 0.7], [s * 13.5 + 0.1, v, 0.7]]), hex('#b9b7b2'), { glanz: 1 });
  return l;
}

/** Große Münze mit Krone, dem Betrachter zugewandt. */
function muenze(b: Blatt, [x, y]: P2, r: number): void {
  b.form(oval(x + 0.4, y + 0.8, r, r), { f: GOLD_D, rund: 1.4, ao: 0.8, aoR: 2, glanz: 0.7 });
  b.form(oval(x, y, r, r), { f: (u, v) => mix3(GOLD_H, GOLD, klemme((u - x + v - y) / r + 0.5)), rund: 1.5, ao: 0, glanz: 1 });
  b.form(oval(x, y, r * 0.72, r * 0.72), { f: mix3(GOLD, GOLD_D, 0.4), rund: 1, flach: -0.8, ao: 0.2, aoR: 0.6, glanz: 0.9 });
  const l = lage(x, y, 0, r / 10);
  b.form(l.li([[-4.4, 3.4], [-5, -3], [-2.1, -0.2], [0, -4.6], [2.1, -0.2], [5, -3], [4.4, 3.4]]), { f: GOLD_H, rund: 1, ao: 0.4, aoR: 0.6, glanz: 1 });
}

/** Kiste mit Kreuzleisten und Eckblechen: Mitte (0, 0) der Lage, halbe Breite w, halbe Höhe h. */
function kiste(b: Blatt, l: Lage, w: number, h: number, seed = 3): void {
  const f = holz(seed, 0, hex('#b98a58'), hex('#7a5535'), hex('#dcb27a')), leiste = holz(seed + 4, 0, hex('#d0a36c'), hex('#8c6540'), hex('#efca92'));
  b.form(l.li([[-w, h], [w, h], [w, -h], [-w, -h]]), { f, rund: 2, ao: 0.6, aoR: 2.4, win: 0 });
  for (const v of [-0.34, 0.34]) b.wulst(glied(l.gl([[-w, v * h, 0.5], [w, v * h, 0.5]])), -1.2, 0.7, -0.8);
  b.form(glied(l.gl([[-w * 0.8, h * 0.76, h * 0.13], [w * 0.8, -h * 0.76, h * 0.13]])), { f: leiste, rund: 1, ao: 0.6, aoR: 1.6 });
  for (const s of [-1, 1]) {
    b.form(l.li([[-w * 1.03, s * h * 0.72 - h * 0.17], [w * 1.03, s * h * 0.72 - h * 0.17], [w * 1.03, s * h * 1.03], [-w * 1.03, s * h * 1.03]]), { f: leiste, rund: 1.2, ao: 0.6, aoR: 1.6, win: 0 });
    for (const u of [-1, 1]) {
      b.form(l.li([[u * w * 1.05, s * h * 1.05], [u * w * 0.62, s * h * 1.05], [u * w * 0.72, s * h * 0.76], [u * w * 0.8, s * h * 0.62], [u * w * 1.05, s * h * 0.5]]), { f: (x, y) => mix3(STAHL, EISEN_D, klemme(0.12 + Math.sin(x + y) * 0.2)), rund: 1, ao: 0.6, aoR: 1, glanz: 0.8 });
      b.strich(l.gl([[u * w * 0.88, s * h * 0.84, 0.6], [u * w * 0.88 + 0.1, s * h * 0.84, 0.6]]), hex('#d0d2d4'), { glanz: 1 });
    }
  }
}

const ZEICHEN: Record<string, (b: Blatt, l: Lage, w: number) => void> = {
  muenzen: (b, l) => { muenze(b, l.p(-5.6, 4.6), 6.8); muenze(b, l.p(6, 5), 6.8); muenze(b, l.p(0.2, -5.4), 7.6); },
  truppen: (b, l, w) => { const [x, y] = l.p(7.6, 7.2); rundschild(b, ...l.p(-3.4, 3), 9.6, WAPPEN['@spieler1'], 4); schwert(b, x, y, w - 0.8, 0.84); },
  material: (b, l) => kiste(b, l, 11, 10.4),
};

function ladeplatz(art: string): Bewegung {
  return {
    frames: 8, fps: 6, punkte: () => inUnits({ schild: [4, -33] }),
    male: (i, n): Ebenen => {
      const b = new Blatt(62, 80, 6, -30, -70), w = 0.055 * Math.sin((TAU * i) / n) + 0.012;
      steg(b);
      ZEICHEN[art](b, tafel(b, w), w);
      const e = fertig(b);
      new Glut(e).eigen((x, y) => 0.3 * klemme((14 - Math.abs(x - 4)) / 3) * klemme((15 - Math.abs(y + 33)) / 3));
      return e;
    },
  };
}

/** Zugeschnürter Frachtsack mit Goldmünze als Siegel; ein paar Münzen liegen daneben. */
function beutel(): Ebenen {
  const b = new Blatt(54, 52, 7, -27, -44), leder = stoff(hex('#9a5f33'), hex('#4b2917'), 9, 4);
  b.form(kurve([[-5, -28, 1], [-11, -36, 1], [-4, -34.4], [1, -38], [5, -34.6], [11.6, -36.4, 1], [5.4, -28, 1]]), { f: (x, y) => mix3(leder(x, y), hex('#cf8f52'), 0.3), rund: 2.4 });
  b.form(kurve([[-5.4, -29], [-10, -25], [-17, -14], [-17, -4], [-10, 1], [0, 1.8], [10.4, 1], [17, -4], [16.6, -14], [10, -25], [5.6, -29]]), { f: leder, rund: 8, ao: 0.5, aoR: 3, win: (x) => 1.57 - x / 34 });
  for (const [p, k] of [[[[-3.6, -28, 0.5], [-8, -20, 1.4], [-10, -10, 0.5]], -1], [[[0, -28, 0.5], [0.4, -21, 1.2], [0, -17, 0.4]], 1], [[[3.6, -28, 0.5], [8, -20, 1.4], [11, -9, 0.5]], -1]] as [Gl[], number][]) b.wulst(glied(p), k, 1.4, k > 0 ? 0.18 : -0.32);
  for (const d of [0, 2]) b.strich([[-6.4, -28.6 + d, 1.2], [0, -27.4 + d, 1.3], [6.4, -28.6 + d, 1.2]], SEIL, { ao: 0.6, aoR: 1.4 });
  b.strich([[5, -26.4, 1], [9, -21, 0.9], [8, -16.6, 0.7]], SEIL, { ao: 0.5, aoR: 1.2 });
  muenze(b, [-0.6, -11.6], 7.4);
  for (const [x, y] of [[15.6, 1.4], [19, 0.2], [-18, 1.2]]) { b.form(oval(x, y, 3.8, 1.5), { f: GOLD_D, rund: 0.8, ao: 0.5, aoR: 1, glanz: 0.8 }); b.form(oval(x, y - 0.8, 3.7, 1.4), { f: GOLD_H, rund: 0.8, ao: 0, glanz: 1 }); }
  const e = fertig(b);
  new Glut(e).eigenGold(0, -8, 30, 0.3).stern(-3, -15, 5, 0.5);
  return e;
}

/** Frachtkiste mit Kreuzleiste, Eckblechen und Tau, blaues Königssiegel. */
function frachtkiste(): Ebenen {
  const b = new Blatt(56, 48, 7, -27, -41), W = 17, H = 14.6, T: P2 = [6, -4], y = -H + 1;
  const seite = holz(9, 0, hex('#6d4c31'), hex('#37251a'), hex('#8d6644')), hell: RGB = hex('#d8ad78');
  b.form([[W - 0.6, 1], [W + T[0], 1 + T[1]], [W + T[0], 1 + T[1] - 2 * H], [W - 0.6, 1 - 2 * H]], { f: seite, rund: 1.6, ao: 0.4 });
  kippe(b, 0.75, 0);
  b.form([[-W, 1.6 - 2 * H], [W, 1.6 - 2 * H], [W + T[0], 1 + T[1] - 2 * H], [-W + T[0], 1 + T[1] - 2 * H]], { f: (x, v) => mix3(BRETT(x, v), hell, 0.35), rund: 1.4, ao: 0.3, win: 0 });
  kippe(b, 0, -0.75);
  kiste(b, lage(0, y), W, H, 5);
  for (const p of [[[-7, 1.6, 1.1], [-7.4, -H, 1.2], [-7, 1 - 2 * H, 1.1], [-7 + T[0], 0.6 + T[1] - 2 * H, 1]], [[W + T[0] * 0.5, 1 + T[1] * 0.5, 0.9], [W + T[0] * 0.5, -H, 0.9], [W + T[0] * 0.5, 1 - 2 * H + T[1] * 0.5, 0.9]]] as Gl[][]) b.strich(p, SEIL, { ao: 0.6, aoR: 1.4 });
  b.form(oval(4.6, y, 6.2, 6.2), { f: BLAU, rund: 1.6, ao: 0.7, aoR: 1.6, glanz: 0.6 });
  b.form(lage(4.6, y + 0.4, 0, 0.8).li([[-4.4, 3.4], [-5, -3], [-2.1, -0.2], [0, -4.6], [2.1, -0.2], [5, -3], [4.4, 3.4]]), { f: GOLD_H, rund: 0.8, ao: 0.4, aoR: 0.6, glanz: 1 });
  const e = fertig(b);
  new Glut(e).eigen(0.14);
  return e;
}

export const hafenstuecke: Stueck[] = [
  ...Object.keys(ZEICHEN).map((art) => stueck(`objekte/ladeplatz-${art}`, { idle: ladeplatz(art) })),
  stueck('objekte/fracht-beutel', { idle: still(beutel) }),
  stueck('objekte/fracht-kiste', { idle: still(frachtkiste) }),
];
