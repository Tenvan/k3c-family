// Ägypten: Sandsteinstele mit Hohlkehle, Papyrusrolle, Ölschale.
import { glied, hex, kurve, mix3, zufall, type RGB } from '../../core';
import { GOLD, HOLZ, stimme } from '../shared/build/materials';
import { bodenschatten, BRONZE, flamme, fleck, geroell, LACK, ring, rolle, ton, type Schildblatt } from './kit';

export const LAPIS = ton('#2b4f93', '#16264e', '#6f97d6'), KALK = ton('#c9ad7c', '#7f6540', '#efdbb0'), PAPYRUS = ton('#d9bd84', '#8f7142', '#f4e2b4');

export function kehle(b: Schildblatt, y: number, w: number, h: number, f: (x: number, y: number) => RGB): void {
  b.form(kurve([[-w * 0.86, y, 1], [-w * 0.9, y - h * 0.5], [-w * 1.08, y - h, 1], [w * 1.08, y - h, 1], [w * 0.9, y - h * 0.5], [w * 0.86, y, 1]], true, 5), { f, rund: 2, ao: 0.45, aoR: 3 }).neige(0, 0.25);
  const n = Math.round(w / 3.4);
  for (let i = -n; i <= n; i++) { const x = (i / n) * w * 0.84; b.strich([[x, y - 0.6, 0.55], [x * 1.05, y - h * 0.5, 0.6], [x * 1.2, y - h * 0.94, 0.7]], i % 2 ? LAPIS.g : stimme(LACK, 0.1), { nur: true, a: 0.8 }); }
  ring(b, 0, y, w * 0.9, 1.1, stimme(GOLD, 0.1), 0.6);
}
export function sandfuss(b: Schildblatt, w: number, seed: number): void {
  const SAND = ton('#cba768', '#8a6b3c', '#ecd29a'), r = zufall(seed);
  bodenschatten(b, 0, w * 1.08, 5);
  // Drei Verwehungen statt eines Ovals: ungleich hoch, unten mit welligem Auslauf
  for (const [m, q, h] of [[-0.42, 0.62, 3.4], [0.5, 0.54, 2.2], [0.04, 0.6, 1.2]]) { const x = m * w, l = q * w; b.form(kurve([[x - l, 5.4], [x - l * 0.55, 1.6 - h * 0.4], [x - l * 0.05, -h], [x + l * 0.5, 0.8 - h * 0.3], [x + l, 5.2], [x + l * 0.62, 7.4], [x + l * 0.2, 6], [x - l * 0.3, 7.8], [x - l * 0.7, 6.2]], true, 5), { f: fleck(SAND, seed + m * 9, 4), rund: 3, ao: 0.3, aoR: 3 }); }
  for (let i = 0; i < 4; i++) { const x = (r() - 0.5) * 1.3 * w; b.wulst(glied([[x - w * 0.16, 3.6 + r() * 1.6, 0.3], [x, 2.8 + r() * 1.6, 0.7], [x + w * 0.16, 3.8 + r() * 1.4, 0.3]]), -0.6, 0.8, -0.16); }
  geroell(b, [[-0.8 * w, 5.4, 2.2], [0.72 * w, 5.8, 2.7], [0.86 * w, 6.4, 1.7]], ton('#b89a6a', '#70562f', '#e2c794'), seed);
  // Halme am Rand und davor, in der Farbe der Uferwiese
  for (let i = 0; i < Math.round(w * 0.95); i++) { const u = r() * 2 - 1, x = Math.sign(u) * Math.sqrt(Math.abs(u)) * 1.06 * w, h = 5 + r() * 8.5; b.strich([[x, 6.4 + r() * 1.6, 0.95], [x + (r() - 0.5) * h * 0.4, 4 - h * 0.6, 0.75], [x + (r() - 0.5) * h * 0.9, 4 - h, 0.15]], mix3(hex('#4f7424'), hex('#a9b84a'), r())); }
}
export function nil(b: Schildblatt, zu: boolean): void {
  const stein = fleck(KALK, 5, 7), schale = (x: number, y: number, s: number, r: number, k: number) => {
    b.form(kurve([[x - 8 * s, y - 6 * s, 1], [x - 5 * s, y - 1.6 * s], [x, y], [x + 5 * s, y - 1.6 * s], [x + 8 * s, y - 6 * s, 1]]), { f: fleck(BRONZE, 4), rund: 3, glanz: 0.8, ao: 0.5, aoR: 2 });
    flamme(b, x, y - 5 * s, 13 * s, 0.95); ring(b, x, y - 5.8 * s, 8 * s, 0.9 * s, stimme(GOLD, 0.2), 0.8); b.licht(x, y - 11 * s, r, k);
  };
  b.form(kurve([[-13, 7, 1], [-11, -34, 1], [11, -34, 1], [13, 7, 1]]), { f: stein, rund: 4, ao: 0.3 });
  b.form([[-11.4, -8], [-11, -13], [11, -13], [11.4, -8]], { f: LAPIS.g, rund: 1, ao: 0.2, aoR: 1 });
  for (const x of [-7, 0, 7]) b.strich([[x - 2.2, -9, 0.6], [x, -12, 0.75], [x + 2.2, -9, 0.6]], stimme(GOLD, 0.4), { glanz: 0.6 });
  // Auge ohne Buchstaben: Sonnenscheibe
  b.strich([[-0.2, -22.5, 4.4], [0.2, -22.5, 4.4]], stimme(LACK, 0.1), { rund: 2 }); b.strich([[-7.6, -19.6, 0.5], [-4, -17, 1], [0, -16.4, 1.1], [4, -17, 1], [7.6, -19.6, 0.5]], stimme(GOLD, 0.3), { glanz: 0.7 });
  kehle(b, -34, 12.4, 8, stein);
  for (const s of [-1, 1]) b.form(kurve([[s * 9, -42, 1], [s * 13.6, -42, 1], [s * 16, -51, 1], [s * 12.4, -47.4], [s * 9.6, -47]]), { f: stein, rund: 1.6, ao: 0.4, aoR: 2 });
  if (zu) rolle(b, { x: 0, y: -49.4, w: 13.4, r: 5.2, tuch: PAPYRUS, borte: stimme(PAPYRUS, 0.8), band: LACK.g, stab: HOLZ.d, knauf: stimme(GOLD, 0.1), seed: 8, zipfel: 0, weben: 2.6 });
  sandfuss(b, 21, 6); schale(-21, 3, 0.9, 82, 1.3);
}
