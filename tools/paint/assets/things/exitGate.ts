// Ausgang: Felsentor mit Holzrahmen, Stufen führen hinauf ins Licht, am Sturz hängt eine Tafel mit goldenem Pfeil.
import { Blatt, fbm, glatt, glied, hash2, hex, klemme, kurve, mix3, zufall, type Ebenen, type Pt, type Stueck } from '../../core';
import { fertig, GOLD, GOLD_H, holz, kippe, lage, MOOS, SEIL, stein, still, stueck, type P2 } from './common';
import { Glut } from './glow';
import { brocken } from './rock';

const BALKEN = holz(14, 1.57, hex('#7f5a3c'), hex('#412b1d'), hex('#ad7f54')), QUER = holz(15, 0, hex('#7f5a3c'), hex('#412b1d'), hex('#ad7f54'));
const TOR: Pt[] = [[-27, 3, 1], [-26, -56], [-22, -64, 1], [22, -64, 1], [26, -56], [27, 3, 1]], LICHT: P2 = [0, -52];

/** Felsen rund um das Tor, große hinten, kleine vorn. */
function fels(b: Blatt): void {
  const f = (s: number) => stein(s, 0.75, hex('#8f897e'), hex('#5c5954'), hex('#b8ae9a'));
  for (const [x, y, w, h, s] of [[1, 3, 92, 98, 71], [-33, 4, 38, 70, 52], [34, 4, 36, 62, 53], [-40, 5, 24, 34, 54], [41, 5, 23, 28, 55]]) brocken(b, { x, y, b: w, h, n: s === 71 ? 26 : 17, seed: s, f: f(s) });
}

/** Schacht mit Stufen, die nach hinten schmaler und heller werden. */
function treppe(b: Blatt): void {
  b.form(kurve(TOR), { f: hex('#120e10'), rund: 3, flach: -1, ao: 0, lk: 0.3 });
  const n = 7;
  for (let i = n - 1; i >= 0; i--) {
    const t = i / n, y = 3 - 44 * t ** 0.8, h = 9.6 * (1 - 0.45 * t), w = 26 - 9 * t, hell = 0.72 + 0.28 * t, f = stein(30 + i, 0.2, hex('#958c7c'), hex('#5d5850'), hex('#c4b99f'));
    b.form([[-w, y], [w, y], [w, y - h], [-w, y - h]], { f: (x, v) => mix3(hex('#1d1819'), f(x, v), hell), rund: 1.6, ao: 0, lk: hell, win: 0 });
    b.form(kurve([[-w - 0.6, y - h + 1.2, 1], [w + 0.6, y - h + 1.2, 1], [w - 1, y - h - 2.4, 1], [-w + 1, y - h - 2.4, 1]]), { f: (x, v) => mix3(f(x, v), hex('#efe2c0'), 0.3 + 0.3 * t), rund: 1, ao: 0.4, aoR: 1.6, lk: 0.5 + 0.5 * hell, win: 0 });
    kippe(b, 0, -0.75);
  }
}

function rahmen(b: Blatt): void {
  for (const s of [-1, 1]) {
    b.form(kurve([[s * 23, 5, 1], [s * 22.4, -30], [s * 23, -62, 1], [s * 30.4, -62, 1], [s * 31.4, -28], [s * 31, 5, 1]]), { f: BALKEN, rund: 3.4, ao: 0.7, aoR: 4, win: 1.57 });
    b.wulst(glied([[s * 27, -8, 0.4], [s * 26, -26, 0.8], [s * 27.4, -44, 0.3]]), -1.2, 0.8, -0.6);
    b.form(glied([[s * 23.4, -48, 2.2], [s * 14.6, -60, 2.2]]), { f: BALKEN, rund: 1.8, ao: 0.5, aoR: 2 });
  }
  b.form(kurve([[-38, -60.6, 1], [-39, -67], [-37.4, -72, 1], [38, -71, 1], [39.4, -66], [37, -60, 1], [0, -61.4]]), { f: QUER, rund: 3.4, ao: 0.7, aoR: 4, win: 0 });
  b.wulst(glied([[-30, -66, 0.4], [-8, -65, 0.8], [14, -67, 0.4]]), -1.2, 0.8, -0.6);
  for (const s of [-1, 1]) for (const d of [-2.2, 0.4, 3]) b.strich([[s * 27 + d - 1, -73, 1], [s * 27 + d, -66, 1.2], [s * 27 + d + 0.8, -58.6, 1]], SEIL, { ao: 0.5, aoR: 1.4 });
}

/** Tafel mit Pfeil nach oben. */
function pfeil(b: Blatt): void {
  const l = lage(0, -66, 0.03);
  for (const x of [-7.6, 7.6]) b.strich([[x, -72, 0.7], [x * 0.98, -79, 0.7]], SEIL);
  b.form(kurve(l.pt([[-12, 13, 1], [-12.6, -9, 1], [12.4, -9.8, 1], [12, 12.4, 1]])), { f: holz(18, 0, hex('#5a3d2a'), hex('#2e1d14'), hex('#805a3c')), rund: 2, ao: 0.7, aoR: 3, win: 0.03 });
  b.form(l.li([[0, -7], [8.4, 2], [3.4, 2], [3.4, 10], [-3.4, 10], [-3.4, 2], [-8.4, 2]]), { f: (x) => mix3(GOLD, GOLD_H, klemme(0.5 - x / 14)), rund: 1.6, ao: 0.6, aoR: 1.4, glanz: 1 });
}

/** Moos und Halme auf Fels und Balken. */
function bewuchs(b: Blatt): void {
  const r = zufall(12);
  for (let i = 0; i < 170; i++) {
    const x = (r() * 2 - 1) * 48, y = -96 + (x / 50) ** 2 * 50 + r() * 14;
    if (fbm(x / 9, y / 9, 2, 5) < 0.47) continue;
    b.strich([[x, y, 0.9], [x + (r() - 0.5) * 3, y + 2 + r() * 3, 1.2], [x + (r() - 0.5) * 6, y + 5 + r() * 6, 0.3]], mix3(hex('#3c4e28'), hex('#8a9a48'), r()), { nur: r() < 0.6, ao: 0.2, aoR: 1.2 });
  }
  for (let i = 0; i < 30; i++) b.strich([[-36 + i * 2.5, -71.6, 1.4], [-36 + i * 2.5 + hash2(i, 2) * 2, -69 + hash2(i, 1) * 5, 0.5]], mix3(MOOS, hex('#8a9a48'), hash2(i, 3)), { ao: 0.2, aoR: 1, a: hash2(i, 4) < 0.6 ? 1 : 0.01 });
}

function ausgang(): Ebenen {
  const b = new Blatt(132, 122, 4, -66, -108);
  fels(b);
  treppe(b);
  rahmen(b);
  bewuchs(b);
  pfeil(b);
  const e = fertig(b), g = new Glut(e), drin = (x: number, y: number) => Math.abs(x) < 22 && y > -58 && y < 3;
  g.eigen((x, y) => (drin(x, y) ? 0.5 * glatt(-4, -48, y) * glatt(22, 16, Math.abs(x)) : 0), [1, 0.9, 0.68]).eigenGold(0, -65, 15, 0.5);
  g.schein(...LICHT, 19, [1, 0.86, 0.56], 0.75, 1.5, 0.8).stern(-2, -70, 7, 0.5);
  return e;
}

export const ausgangstor: Stueck = stueck('objekte/ausgang', { idle: still(ausgang, { licht: LICHT }) });
