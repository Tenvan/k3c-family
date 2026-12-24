// Gleisbock im Mittelgrund: Joche mit Kreuzstreben, Bohlen, Schienen, darauf Loren mit Erz und kleine Laternen. Art „stamm“.
import { fbm, reihe, zufall, type Ebenen, type Gl, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { alsStamm, EISEN, familie, HOLZ } from './common';
import { laterne } from './lantern';
import { brocken, halde } from './rubble';
import { balken, reif, splitter } from './timber';

const kreis = (x: number, y: number, r: number, n = 18): [number, number][] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);

/** Lore auf der Schienenoberkante y; `s` = 1 ist 78 Punkte lang, `kipp` neigt sie. */
export function lore(b: Bau, x: number, y: number, s: number, seed: number, kipp = 0): void {
  const c = Math.cos(kipp), q = Math.sin(kipp), P = (u: number, v: number): [number, number] => [x + (u * c - v * q) * s, y + (u * q + v * c) * s], r = zufall(seed);
  for (const u of [-21, 21]) {
    b.form(kreis(...P(u, -9), 9.4 * s), { f: EISEN[1], rund: 2.4 * s, ao: 0.4, aoR: 5, glanz: 0.5 }).form(kreis(...P(u, -9), 6.4 * s), { f: EISEN[0], rund: 1.4 * s, ao: 0 });
    for (let k = 0; k < 5; k++) b.strich([[...P(u, -9), 1.1 * s] as Gl, [...P(u + Math.cos(k * 1.2566 + seed) * 7, -9 + Math.sin(k * 1.2566 + seed) * 7), s] as Gl], EISEN[2]);
    b.form(kreis(...P(u, -9), 2.4 * s, 10), { f: EISEN[3], rund: 1.4 * s, ao: 0.4, aoR: 3, glanz: 0.8 });
  }
  balken(b, P(-36, -15), P(36, -15), 2.6 * s, { seed: seed + 1 });
  for (let i = 0; i < 34; i++) {
    const u = (r() + r() - 1) * 34, [X, Y] = P(u, -45 - 16 * (1 - (u / 36) ** 2) * Math.sqrt(r()));
    brocken(b, X, Y, (3.4 + r() * 4.6) * s, seed * 7 + i, r() < 0.6);
  }
  b.form([P(-39, -50), P(39, -50), P(32, -17), P(-32, -17)], { f: HOLZ[1], rund: 4 * s, ao: 0.5, aoR: 7 * s });
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4, h = 38.5 - 6 * t, v = -50 + 33 * t;
    balken(b, P(-h, v), P(h, v), 4 * s, { seed: seed + 10 + i, ao: 0.4 });
  }
  for (const u of [-33, -1, 31]) b.form([P(u - 2.2, -51), P(u + 2.8, -51), P(u * 0.86 + 2.6, -16), P(u * 0.86 - 2, -16)], { f: (X, Y) => reihe(EISEN, 0.3 + 0.5 * fbm(X / 4, Y / 4, 2, seed)), rund: 1.6 * s, ao: 0.5, aoR: 4, glanz: 0.6 });
  balken(b, P(-40, -50.5), P(40, -50.5), 2 * s, { farben: EISEN, seed: seed + 30 });
}

/** Joch: zwei gespreizte Beine, Mittelpfosten, Strebe und Kopfholz. */
function joch(b: Bau, x: number, y: number, d: number, seed: number): void {
  balken(b, [x - 34, 4], [x - 15, y + 12], d * 0.8, { seed, lk: 0.6 });
  balken(b, [x + 44, 4], [x + 18, y + 12], d, { seed: seed + 1, rund: 0.35 });
  balken(b, [x - 8, 4], [x, y + 12], d, { seed: seed + 2, rund: 0.35 });
  balken(b, [x - 28, y / 2 - 22], [x + 38, y / 2 + 24], d * 0.6, { seed: seed + 3 });
  balken(b, [x - 38, y + 16], [x + 44, y + 16], d, { seed: seed + 4, rund: 0.35 });
}

interface Bruecke { breit: number; hoch: number; seed: number; loren: readonly number[]; laterne: readonly number[]; bruch?: boolean }
const BRUECKEN: readonly Bruecke[] = [
  { breit: 860, hoch: 136, seed: 700, loren: [-350, -96, 6, 108], laterne: [-226, 300] },
  { breit: 640, hoch: 136, seed: 760, loren: [-120], laterne: [70], bruch: true },
];

function bruecke(q: Bruecke): Ebenen {
  const { seed } = q, m = q.breit / 2, y = -q.hoch, b = new Bau(q.breit + 90, q.hoch + 110, 14, 2), d = 6.4, n = Math.round(q.breit / 124);
  for (let i = 0; i < n; i++) {
    const x = -m + 58 + (i * (q.breit - 116)) / (n - 1);
    if (i < n - 1) balken(b, [x + 14, i % 2 ? -8 : y + 24], [x + 100, i % 2 ? y + 24 : -8], d * 0.55, { seed: seed + 60 + i, lk: 0.75 });
    joch(b, x, y, d, seed + i * 9);
  }
  halde(b, -m + 10, 6, 78, 46, 70, 9, seed + 90, 0.5);
  balken(b, [-m, y + 9], [m, y + 9], d * 0.95, { seed: seed + 100, rund: 0.3 });
  if (q.bruch) splitter(b, [m, y + 9], 7, 26, 0.3, { seed: seed + 101 });
  for (let x = -m + 8; x < m - 6; x += 17) b.form([[x - 4.4, y + 0.5], [x + 4.4, y + 0.5], [x + 4.6, y + 6.5], [x - 4.4, y + 6.8]], { f: reihe(HOLZ, 0.42 + 0.3 * fbm(x, 3, 2, seed)), rund: 1.6, ao: 0.4, aoR: 4 });
  balken(b, [-m + 2, y - 0.6], [m, y - 0.6], 1.9, { farben: EISEN, seed: seed + 102, hell: 1.2 });
  for (const x of q.laterne) {
    balken(b, [x, y + 6], [x + 1, y - 88], 5, { seed: seed + 110 + x });
    balken(b, [x - 34, y - 80], [x + 14, y - 82], 3.6, { seed: seed + 111 + x });
    reif(b, [x, y - 6], 5, seed + 112, Math.PI / 2, 3);
    laterne(b, x - 28, y - 58, 0.86);
  }
  q.loren.forEach((x, i) => lore(b, x, y - 2, 1, seed + 120 + i * 40));
  if (q.bruch) lore(b, m + 6, y + 16, 1, seed + 300, 0.62);
  return alsStamm(b.fertig(), 1.12);
}

export const gleise: Stueck[] = familie('gleisbock', BRUECKEN, bruecke);
