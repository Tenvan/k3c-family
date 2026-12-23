// Abbaubare Findlinge: helle Bruchflächen, deutliche Risse, Splitter am Fuß.
import { Blatt, hash2, hex, klemme, mix3, type Ebenen, type Stueck } from '../../core';
import { fertig, stein, still, stueck, type P2 } from './common';
import { brocken, riss } from './rock';

const f = (s: number) => stein(s, 0.45, hex('#9c9588'), hex('#6a6660'), hex('#c4baa4'));

function gross(): Ebenen {
  const b = new Blatt(110, 84, 5, -55, -74);
  brocken(b, { x: 23, y: 2, b: 40, h: 38, n: 17, seed: 44, f: f(4) });
  brocken(b, { x: -9, y: 3, b: 66, h: 62, n: 22, seed: 61, f: f(5) });
  brocken(b, { x: 13, y: 4.4, b: 26, h: 18, n: 13, seed: 12, f: f(6) });
  const RISSE: [P2[], number][] = [
    [[[-14, -57], [-10, -48], [-15, -41], [-8, -33], [-10, -24], [-3, -17], [-6, -8]], 1.5], [[[-8, -33], [1, -36], [6, -31], [12, -33]], 1], [[[-10, -24], [-18, -21], [-22, -14], [-29, -13]], 1.1], [[[-15, -41], [-23, -40], [-28, -34]], 0.8], [[[28, -33], [26, -25], [31, -18], [28, -10]], 1]];
  for (const [p, k] of RISSE) riss(b, p, k);
  splitter(b, 9, 40, 3);
  return fertig(b);
}

function klein(): Ebenen {
  const b = new Blatt(72, 56, 6, -36, -46);
  brocken(b, { x: 13, y: 1.6, b: 25, h: 21, n: 14, seed: 23, f: f(7) });
  brocken(b, { x: -5, y: 2.4, b: 40, h: 35, n: 18, seed: 35, f: f(8) });
  const RISSE: [P2[], number][] = [[[[-8, -32], [-5, -25], [-9, -19], [-3, -13], [-5, -5]], 1.2], [[[-9, -19], [-16, -17], [-20, -11]], 0.8], [[[-3, -13], [4, -15], [8, -11]], 0.8]];
  for (const [p, k] of RISSE) riss(b, p, k);
  splitter(b, 5, 23, 8);
  return fertig(b);
}

/** Abgeplatzte Stücke am Fuß. */
function splitter(b: Blatt, n: number, weit: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const s = hash2(i, seed), x = (hash2(i, seed + 1) * 2 - 1) * weit;
    brocken(b, { x, y: 3.6 + 1.6 * hash2(i, seed + 2), b: 5 + 7 * s, h: 3.4 + 4 * s, n: 10, seed: seed + i, f: (u, v) => mix3(f(9)(u, v), hex('#d8cdb6'), klemme(s * 0.4)) });
  }
}

export const felsen: Stueck[] = [stueck('objekte/felsen-gross', { idle: still(gross) }), stueck('objekte/felsen-klein', { idle: still(klein) })];
