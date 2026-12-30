// Hängende Laterne und kleines Giebeldach der Schilder.
import { fbm, glied, kurve, type Gl, type RGB } from '../../core';
import { EISEN, stimme, type Ton } from '../shared/build/materials';
import { ring, type Schildblatt } from './kit';

/** Hängende Laterne mit eisernem Gestell; (x, y) = Haken. */
export function laterne(b: Schildblatt, x: number, y: number, s: number, rahmen: Ton = EISEN, f: RGB = [1, 0.68, 0.28], r = 60, k = 0.75): void {
  b.strich([[x, y, 0.6 * s], [x, y + 4 * s, 0.6 * s]], stimme(rahmen, 0.2));
  b.form(kurve([[x - 3.6 * s, y + 6 * s, 1], [x - 4.2 * s, y + 14 * s, 1], [x + 4.2 * s, y + 14 * s, 1], [x + 3.6 * s, y + 6 * s, 1]]), { f: [f[0] * 0.8, f[1] * 0.75, f[2] * 0.6], rund: 2, ao: 0.4, aoR: 2 }).leuchte((X, Y) => { const q = 0.45 + 0.75 * Math.exp(-(((X - x) / (2.4 * s)) ** 2) - ((Y - y - 10.5 * s) / (3 * s)) ** 2); return [f[0] * q, f[1] * q, f[2] * q]; });
  b.form(kurve([[x - 5.2 * s, y + 6.6 * s, 1], [x, y + 2.6 * s, 1], [x + 5.2 * s, y + 6.6 * s, 1]]), { f: stimme(rahmen, 0), rund: 1.2, glanz: 0.6, ao: 0.4, aoR: 1.4 });
  ring(b, x, y + 14.4 * s, 4.6 * s, 0.9 * s, stimme(rahmen, 0.1), 0.6);
  for (const q of [-1, 1]) b.strich([[x + q * 3.7 * s, y + 6.6 * s, 0.55 * s], [x + q * 4.2 * s, y + 14 * s, 0.55 * s]], stimme(rahmen, 0), { glanz: 0.5 });
  b.licht(x, y + 11 * s, r, k, undefined, f);
}
/** Kleines Dach aus zwei Brettern, `ueber` steht über. */
export function giebel(b: Schildblatt, x: number, y: number, w: number, h: number, d: number, t: Ton, seed: number, schwung = 0): void {
  for (const s of [-1, 1]) {
    const p: Gl[] = [[x, y - h, d], [x + s * w * 0.55, y - h * (0.42 - schwung * 0.18), d], [x + s * w, y - schwung * h * 0.12, d * (1 - schwung * 0.25)]];
    b.form(glied(p), { f: (X, Y) => stimme(t, (fbm(X / 12 + seed, Y / 2.4, 3, seed + s) - 0.5) * 2.2), rund: d * 0.8, ao: 0.6, aoR: 4, win: s * Math.atan2(h, w) }).neige(0, -0.35);
    for (let i = 1; i < 4; i++) { const u = i / 4, X = x + s * w * u, Y = y - h * (1 - u); b.wulst(glied([[X, Y - d, 0.4], [X + s * 0.6, Y + d, 0.4]]), -0.7, 0.6, -0.4); }
  }
}
