// Händlerstände: Tresen unter gestreiftem Tuchdach, Kauf rot mit Waren, Verkauf blau mit Waage, Kasse und Rohstoffen. Am Dach hängt eine Laterne.
import { Blatt, fbm, glatt, glied, hex, klemme, kurve, mix3, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { bespanne, fertig, GOLD, GOLD_D, holz, SEIL, stein, still, stueck, type P2 } from './common';
import { Glut } from './glow';
import { ballen, buch, fass, kiste, krug, laterne, laternenlicht, muenzstapel, sack, waage } from './goods';
import { brocken } from './rock';

interface Tuchfarbe { f: RGB; tief: RGB }
const ROT: Tuchfarbe = { f: hex('#b8322f'), tief: hex('#6b161d') }, BLAU: Tuchfarbe = { f: hex('#2f62b8'), tief: hex('#16295f') }, CREME: Tuchfarbe = { f: hex('#eadcb8'), tief: hex('#a68d64') };
const POSTEN = holz(31, 1.57), PLANKE = holz(32, 0, hex('#8a6242'), hex('#4b3222'), hex('#b88d5e')), LAMPE: P2 = [61, -80];
const VORN = 92, HINTEN = 72, OBEN = -147, TRAUFE = -106, STREIFEN = 9, REGAL = -72;

const pfosten = (b: Blatt, x: number, oben: number, r: number, lk = 1) => b.form(glied([[x, 4, r * 1.1], [x + 0.6, oben * 0.5, r], [x, oben, r * 0.95]]), { f: POSTEN, rund: r * 0.8, lk, ao: 0.4, aoR: 3, win: 1.57 });

/** Durchhang der Traufe zwischen den Pfosten. */
const hang = (x: number) => 4.4 * Math.cos((x / 80) * Math.PI * 1.5) ** 2 - 2;

/** Dachbahn mit Streifen, die nach vorn breiter werden, und Zacken am Rand. */
function dach(b: Blatt, t: Tuchfarbe): void {
  const n = 24, vorn = Array.from({ length: n + 1 }, (_v, i): P2 => { const x = VORN - (2 * VORN * i) / n; return [x, TRAUFE + hang(x)]; }), first = Array.from({ length: n + 1 }, (_v, i): P2 => { const x = -HINTEN + (2 * HINTEN * i) / n; return [x, OBEN + 3.4 * Math.sin((i / n) * Math.PI) + 1.2 * Math.sin(i * 1.4)]; });
  for (let i = 0; i < STREIFEN; i++) {
    const u = VORN - ((i + 0.5) / STREIFEN) * 2 * VORN, w = VORN / STREIFEN, f = i % 2 ? CREME : t, y = TRAUFE + hang(u) - 2;
    b.form(kurve([[u - w, TRAUFE + hang(u - w) - 3, 1], [u + w, TRAUFE + hang(u + w) - 3, 1], [u + w * 0.94, y + 9], [u, y + 14.6 + (i % 3)], [u - w * 0.94, y + 9]]), { f: (x, v) => mix3(f.f, f.tief, klemme((v - y) / 20 + (fbm(x / 5, v / 9, 2, i) - 0.4) * 0.7)), rund: 3, ao: 0.45, aoR: 2, win: 1.57 });
    b.strich([[u - w * 0.94, y + 9, 0.7], [u - w * 0.5, y + 13.4, 0.8], [u, y + 14.4 + (i % 3), 0.8], [u + w * 0.5, y + 13.4, 0.8], [u + w * 0.94, y + 9, 0.7]], mix3(GOLD, GOLD_D, 0.4), { glanz: 0.6 });
  }
  b.form([...first, ...vorn], { f: t.f, rund: 6, ao: 0.6, aoR: 5, win: 1.57 });
  bespanne(b, (x, y) => {
    const v = klemme((y - OBEN) / (TRAUFE - OBEN)), u = klemme((x / (HINTEN + (VORN - HINTEN) * v) + 1) / 2, 0, 0.999), k = Math.floor((1 - u) * STREIFEN), f = k % 2 ? CREME : t;
    const falte = Math.sin(u * STREIFEN * 6.283 + 1) * 0.5 + (fbm(u * 26, v * 2, 3, 7) - 0.5) * 1.6, sack2 = Math.sin(v * 3.1) * 0.3;
    return { f: mix3(f.f, f.tief, klemme(0.3 - falte * 0.3 + (fbm(x / 7, y / 11, 3, 8) - 0.5) * 0.7 + v * 0.12)), n: [klemme(Math.cos(u * STREIFEN * 6.283 + 1) * 0.32 + (x / VORN) * 0.18, -1, 1), -0.62 + sack2 + falte * 0.12], win: 1.57 + (x / VORN) * 0.5 * (1 - v) };
  });
  b.strich(vorn.map(([x, y]) => [x, y + 0.4, 1.1]), mix3(GOLD, GOLD_D, 0.3), { glanz: 0.7, ao: 0.4, aoR: 1.4 });
  b.strich(first.map(([x, y]) => [x, y + 0.6, 1]), mix3(t.tief, GOLD, 0.35));
}

/** Tresen: Planken, darüber ein Überwurf in der Farbe des Stands. */
function tresen(b: Blatt, t: Tuchfarbe): void {
  b.form([[-73, 3], [73, 3], [73, -42], [-73, -42]], { f: hex('#2a1c14'), rund: 2, lk: 0.6 });
  for (let i = 0; i < 9; i++) {
    const x = -73 + i * 16.3;
    b.form([[x, 3.4], [x + 15.4, 3.2], [x + 15.6, -42], [x + 0.2, -42]], { f: holz(40 + i, 1.57, hex('#7f5a3c'), hex('#452e20'), hex('#a98054')), rund: 2, ao: 0.4, aoR: 1.4, win: 1.57 });
  }
  b.form(glied([[-74, -7, 2.6], [0, -6.4, 2.6], [74, -7.4, 2.6]]), { f: PLANKE, rund: 2, ao: 0.6, aoR: 2.6, win: 0 });
  // Überwurf mit weichem Bogen, hängt vorn herab
  const saum: Pt[] = [];
  for (let i = 0; i <= 8; i++) saum.push([44 - i * 11, -24 + (i % 2 ? 5 : 0) - Math.abs(i - 4) * 0.8]);
  b.form(kurve([[-46, -46, 1], [46, -46, 1], [45, -34], ...saum, [-45, -34]]), { f: (x, y) => mix3(t.f, t.tief, klemme(0.2 + 0.4 * Math.sin(x * 0.42) + (fbm(x / 6, y / 12, 3, 9) - 0.5))), rund: 4, ao: 0.6, aoR: 3, win: 1.57 });
  for (let x = -40; x < 44; x += 11) b.wulst(glied([[x, -42, 0.6], [x + 1, -32, 1.6], [x, -24, 1]]), 0.9, 1.8, 0.16);
  b.strich(saum.map(([x, y]) => [x, y - 1.6, 0.9]), mix3(GOLD, GOLD_D, 0.3), { glanz: 0.7, ao: 0.3, aoR: 1 });
  b.form(kurve([[-79, -41, 1], [79, -41, 1], [74, -50, 1], [-74, -50, 1]]), { f: (x, y) => mix3(PLANKE(x, y), hex('#d8ad78'), 0.3), rund: 2, ao: 0.6, aoR: 4, win: 0 });
  b.form([[-79.4, -38.4], [79.4, -38.4], [79.4, -42.4], [-79.4, -42.4]], { f: PLANKE, rund: 1.8, ao: 0.4, aoR: 2, win: 0 });
}

/** Gerüst: hintere Pfosten, Querholz und Regalbrett. */
function geruest(b: Blatt, t: Tuchfarbe): void {
  for (const x of [-64, 64]) pfosten(b, x, OBEN + 4, 2.4, 0.6);
  b.form(kurve([[-65, -134, 1], [65, -134, 1], [64, -44, 1], [-64, -44, 1]]), { f: (x, y) => mix3(mix3(t.f, hex('#4a382e'), 0.55), mix3(t.tief, hex('#1c1416'), 0.5), klemme(0.42 + 0.4 * Math.sin(x * 0.33) + (fbm(x / 6, y / 20, 3, 2) - 0.5) * 0.8)), rund: 5, ao: 0, lk: 0.7, win: 1.57 });
  b.form([[-62, REGAL + 3.4], [44, REGAL + 3.4], [44, REGAL - 0.2], [-62, REGAL - 0.2]], { f: PLANKE, rund: 1.4, ao: 0.6, aoR: 2, win: 0 });
}

function rahmen(b: Blatt): void {
  for (const x of [-79, 79]) {
    pfosten(b, x, TRAUFE + 1, 3);
    for (const d of [-2, 0.4, 2.8]) b.strich([[x - 3.4, TRAUFE + 8 + d, 0.9], [x + 3.6, TRAUFE + 9 + d, 0.9]], SEIL, { ao: 0.4, aoR: 1 });
  }
}

/** Waren auf Regal und Tresen des Kaufstands, Fass und Kiste daneben. */
function warenKauf(b: Blatt): void {
  const R = REGAL, T = -45;
  krug(b, -50, R, 0.94, hex('#a4552f'), hex('#e9d9b0'));
  krug(b, -35, R, 0.8, hex('#4a7d86'), hex('#e9d9b0'));
  ballen(b, -20, R, 20, 5, hex('#8b2f5a'));
  ballen(b, -18, R - 9.6, 17, 4.6, hex('#d0913a'));
  krug(b, 17, R, 1, hex('#7f8f4a'), hex('#f0dfb0'));
  krug(b, 31, R, 0.74, hex('#a4552f'), hex('#3f6f7a'));
  for (const [x, n, f] of [[-6, 9, '#8a9a48'], [6, 7, '#a8402c'], [44, 6, '#8a9a48']] as [number, number, string][]) for (let i = 0; i < n; i++) b.strich([[x, -97, 0.5], [x + (i - n / 2) * 1.2, -88 + (i % 3) * 2, 1.4], [x + (i - n / 2) * 0.8, -81 + (i % 2) * 2, 0.4]], mix3(hex(f), hex('#22301a'), (i % 3) * 0.25), { ao: 0.3, aoR: 1 });
  sack(b, -60, T, 0.95, hex('#e6c477'), 2);
  sack(b, -40, T + 0.6, 0.86, hex('#8a3f2a'), 5);
  kiste(b, -26, T, 30, 11, ['#c9332b', '#d85a2c', '#b8241f'], 3);
  kiste(b, 9, T, 27, 10, ['#8fae3f', '#6f9a3a', '#b3c456'], 8);
  krug(b, 46, T, 1.05, hex('#c08a3e'), hex('#efe0b4'));
}

/** Verkaufsstand: Waage in der Mitte, Kasse, Münzen, Buch; im Regal Proben der Rohstoffe. */
function warenVerkauf(b: Blatt): void {
  const R = REGAL, T = -45, kupfer = (x: number, y: number): RGB => mix3(hex('#cf6c3b'), hex('#63b096'), klemme((fbm(x / 3, y / 3, 2, 3) - 0.58) * 8));
  for (const [x, y] of [[-52, -4], [-43.4, -4], [-47.7, -11.4]] as P2[]) { b.form(glied([[x, R + y, 4], [x + 8, R + y - 1.4, 3.8]]), { f: holz(3, 0, hex('#80593c'), hex('#4a3122'), hex('#a98058')), rund: 2.6, ao: 0.6, aoR: 1.6 }); b.strich([[x, R + y, 3], [x + 0.1, R + y, 3]], hex('#dcb07a')); }
  brocken(b, { x: -24, y: R, b: 19, h: 13, n: 13, seed: 8, f: stein(8, 0, hex('#93908a'), hex('#605f62'), hex('#b9b5aa')) });
  brocken(b, { x: -3, y: R, b: 17, h: 13, n: 13, seed: 22, f: kupfer, glanz: 0.8 });
  brocken(b, { x: 17, y: R, b: 15, h: 11, n: 12, seed: 5, f: stein(4, 0, hex('#6f7888'), hex('#333845'), hex('#c5ced8')), glanz: 0.8 });
  for (const [x, h, d] of [[29, 11, -0.3], [33, 16, 0.02], [37, 10, 0.32]]) b.form([[x - 2.2, R], [x + d * h - 1.8, R - h * 0.7], [x + d * h * 1.2, R - h], [x + d * h + 2, R - h * 0.66], [x + 2.2, R]], { f: (u) => mix3(hex('#2f93ad'), hex('#c8f6ff'), klemme((u - x + 3) / 6)), rund: 1.4, ao: 0.4, aoR: 1, glanz: 1 });
  waage(b, -22, T);
  buch(b, 15, T + 1);
  for (const [x, n] of [[-58, 4], [-49.6, 7], [-53.6, 2]]) muenzstapel(b, x, T + (n === 2 ? 1.4 : 0), n, x + 90);
  b.form(kurve([[37, T + 0.6, 1], [57, T + 0.6, 1], [57.6, T - 11, 1], [36.4, T - 11, 1]]), { f: holz(51, 0, hex('#6f452b'), hex('#3b2317'), hex('#9a6a44')), rund: 2, ao: 0.6, aoR: 2, win: 0 });
  b.form(kurve([[36, T - 10.6, 1], [37.4, T - 16], [42, T - 18.6], [52, T - 18.6], [56.6, T - 16], [58, T - 10.6, 1]]), { f: holz(52, 0, hex('#7b4e31'), hex('#42281a'), hex('#a8764c')), rund: 3.4, ao: 0.5, aoR: 1.4, win: 0 });
  for (const x of [41, 53]) b.strich([[x, T, 1.1], [x, T - 11, 1.1], [x, T - 18, 1]], GOLD, { glanz: 1, ao: 0.4, aoR: 1 });
  b.strich([[47, T - 10.6, 1.9], [47, T - 8, 1.5]], GOLD, { glanz: 1, ao: 0.4, aoR: 0.8 });
}

function stand(t: Tuchfarbe, waren: (b: Blatt) => void, daneben: (b: Blatt) => void): Ebenen {
  const b = new Blatt(208, 170, 3.6, -104, -158);
  geruest(b, t);
  tresen(b, t);
  waren(b);
  rahmen(b);
  dach(b, t);
  laterne(b, ...LAMPE, 8);
  daneben(b);
  const e = fertig(b), innen = (x: number, y: number) => Math.max(0, 1 - Math.hypot(x - LAMPE[0], (y - LAMPE[1]) * 1.25) / 92) ** 1.3 * glatt(-109, -96, y);
  laternenlicht(new Glut(e).eigen((x, y) => 0.95 * innen(x, y), [1, 0.72, 0.42]), ...LAMPE);
  return e;
}

const kauf = () => stand(ROT, warenKauf, (b) => { fass(b, -84, 4, 21, 29); sack(b, 85, 5, 1.05, hex('#e9dcc0'), 7); });
const verkauf = () => stand(BLAU, warenVerkauf, (b) => {
  for (const [x, y, s] of [[-91, 1, 61], [-79, 1.6, 62], [-85, -9, 63]]) { b.form(glied([[x, y - 4, 5.6], [x + 9, y - 6, 5.4]]), { f: holz(s, 0, hex('#80593c'), hex('#4a3122'), hex('#a98058')), rund: 3.6, ao: 0.6, aoR: 2.4 }); b.strich([[x - 0.6, y - 4, 4.4], [x - 0.5, y - 4, 4.4]], hex('#dcb07a'), { ao: 0.3, aoR: 1 }); b.strich([[x - 0.6, y - 4, 1.8], [x - 0.5, y - 4, 1.8]], hex('#b5824e')); }
  brocken(b, { x: 88, y: 5, b: 17, h: 14, n: 13, seed: 4, f: stein(6, 0.2) });
});

export const staende: Stueck[] = [
  stueck('objekte/haendlerstand-kauf', { idle: still(kauf, { laterne: LAMPE }) }),
  stueck('objekte/haendlerstand-verkauf', { idle: still(verkauf, { laterne: LAMPE }) }),
];
