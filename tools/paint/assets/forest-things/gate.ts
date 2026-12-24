// Gatter des Welt-Reittiers: grob behauene Pfosten, zwei Stangenreihen mit Seil gebunden, Heu und ein Trog. Das Tier steht davor.
import { Blatt, glied, hash2, hex, zufall, type Ebenen, type Gl, type Stueck } from '../../core';
import { fertig, HOLZ_D, HOLZ_H, holz, SEIL, still, stueck } from '../things/common';

const PFOSTEN = [-112, -40, 36, 110], HEU = [hex('#8f7434'), hex('#c9a551'), hex('#ecd58c')];

/** Stange mit leichtem Durchhang und heller Oberkante. */
function stange(b: Blatt, p: Gl[], seed: number): void {
  const w = Math.atan2(p[p.length - 1][1] - p[0][1], p[p.length - 1][0] - p[0][0]);
  b.form(glied(p), { f: holz(seed, w), rund: 3, ao: 0.6, aoR: 4, win: w });
  b.strich(p.map(([x, y, d]): Gl => [x, y - d * 0.6, 0.5]), HOLZ_H, { nur: true, a: 0.6 });
}

function pfosten(b: Blatt, x: number, i: number): void {
  const h = 82 + 8 * hash2(i, 4), n = (hash2(i, 7) - 0.5) * 7;
  b.form([[x - 6, 4], [x - 5 + n, -h + 6], [x - 1 + n, -h - 2], [x + 2 + n, -h], [x + 5.4 + n, -h + 8], [x + 6.4, 4]], { f: holz(i + 20), rund: 5, ao: 0.6, aoR: 5 });
  b.form([[x - 4.6 + n, -h + 6], [x - 1 + n, -h - 2], [x + 2 + n, -h], [x + 5 + n, -h + 8]], { f: HOLZ_H, rund: 1.4, ao: 0, nur: true });
  for (let k = 0; k < 4; k++) b.strich([[x - 3 + k * 2 + n * 0.8, -h + 12 + k * 5, 0.4], [x - 3.4 + k * 2.2 + n * 0.4, -30 - k * 6, 0.9], [x - 3 + k * 2, -8, 0.3]], HOLZ_D, { nur: true, a: 0.7 });
  for (const y of [-64, -30]) for (let k = -1; k <= 1; k++) b.strich([[x - 7 + n * 0.6, y + k * 2.8 + 2, 1.2], [x + n * 0.6, y + k * 2.8 - 0.6, 1.5], [x + 7.4 + n * 0.6, y + k * 2.8 - 2, 1.2]], SEIL, { ao: 0.4, aoR: 1.4 });
}

function heu(b: Blatt, x: number, y: number, w: number, h: number, seed: number): void {
  const r = zufall(seed);
  b.form(glied([[x - w * 0.3, y - h * 0.3, h * 0.36], [x, y - h * 0.42, h * 0.5], [x + w * 0.3, y - h * 0.3, h * 0.34]]), { f: HEU[0], rund: h * 0.3, ao: 0.6, aoR: 5 });
  for (let i = 0; i < 230; i++) {
    const u = (r() + r() - 1) * w * 0.56, v = r() * h * 0.86 * (1 - (u / (w * 0.62)) ** 2), a = (r() - 0.5) * 1.7 + (u > 0 ? 0.4 : -0.4), l = 5 + r() * 9;
    b.strich([[x + u, y - v, 0.55], [x + u + Math.cos(a) * l * 0.5, y - v + Math.sin(a) * l * 0.4 - 0.6, 0.6], [x + u + Math.cos(a) * l, y - v + Math.sin(a) * l * 0.5 + 1, 0.2]], HEU[Math.floor(r() * 2.99)], { ao: 0.22, aoR: 1 });
  }
}

/** Wassertrog aus einem halben Stamm. */
function trog(b: Blatt, x: number): void {
  b.form([[x - 27, -17], [x + 27, -17], [x + 22, 5], [x - 22, 5]], { f: holz(41, 0), rund: 6, ao: 0.6, aoR: 5, win: 0 });
  b.form(glied([[x - 23, -17, 2.6], [x, -17.4, 3], [x + 23, -17, 2.6]]), { f: hex('#2c4654'), rund: 1.4, ao: 0.4, aoR: 2, glanz: 0.9 });
  b.strich([[x - 27, -14.6, 1.4], [x, -14, 1.6], [x + 27, -14.6, 1.4]], HOLZ_H, { ao: 0.3, aoR: 1 });
  for (const s of [-15, 15]) b.strich([[x + s, -14, 1.4], [x + s * 0.96, 4, 1.4]], HOLZ_D, { ao: 0.3, aoR: 1 });
}

function gatter(): Ebenen {
  const b = new Blatt(264, 112, 5, -132, -102);
  for (let i = 0; i < 3; i++) for (const [j, y] of [-64, -30].entries()) {
    const a = PFOSTEN[i], c = PFOSTEN[i + 1], s = i * 3 + j;
    stange(b, [[a - 10, y + (hash2(s, 1) - 0.5) * 8, 4], [(a + c) / 2, y + 2 + hash2(s, 2) * 2, 4.4], [c + 10, y + (hash2(s, 3) - 0.5) * 8, 3.6]], s + 3);
  }
  PFOSTEN.forEach((x, i) => pfosten(b, x, i));
  heu(b, -76, 5, 62, 34, 9);
  trog(b, 78);
  return fertig(b);
}

export const reittiergatter: Stueck = stueck('objekte/gatter', { idle: still(gatter) });
