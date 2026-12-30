// Die Tafel am Gatter im Eisenstollen (B-1433): ein Lamellentor aus Eisen statt des Tuchs, in den Fugen steht Glut. Gleiche Teile und Maße wie
// `banner.ts`; jede Zeile der Tafel hat ihre eigene Latte (`hud/boardsteed.rs`).
import { fbm, glatt, glied, hash2, hex, kurve, mix3, zufall, type Bewegung, type Ebenen, type Pt, type Stueck } from '../../core';
import { stimme } from '../shared/build/materials';
import { balken } from './gauges';
import { fleck, niete, Schildblatt, ton } from './kit';
import { backen, blatt, DICHTE, stueckchen } from './light';

const E = ton('#434852', '#20232a', '#8b94a2');
/** Halb so breit wie die Tafel: Das Spiel dehnt die Mitte (`hud/drawboard.rs`, `Wide`), Enden und Nieten bleiben. Spart Bildspeicher. */
const BREIT = 464, VOLL = [66, 64, 47, 49] as const, FLACH = [58, 38, 43] as const;

function lamellen(W: number, latten: readonly number[]): Ebenen {
  const H = latten.reduce((a, c) => a + c, 0), b = blatt(W, H), w = W / 2, T = ton('#363a42', '#1b1d23', '#6d7480');
  b.form([[-w + 5, 2], [w - 5, 2], [w - 5, H - 3], [-w + 5, H - 3]], { f: (x, y) => { const n = 0.6 + 0.9 * fbm(x / 34, y / 8, 3, 5); return [Math.min(1, n * 1.3), n * 0.5, n * 0.1]; }, rund: 1, ao: 0 });
  let y = 0;
  latten.forEach((h, i) => {
    const y0 = y + 1.6, y1 = y + h - 1.6, s = 11 + i * 7, e = (n: number) => (hash2(i, n, 3) - 0.5) * 2.4, r = zufall(s);
    b.form([[-w + 4 + e(1), y0], [-w + e(2), y0 + 4], [-w + e(3), y1 - 4], [-w + 4 + e(4), y1], [w - 4 + e(5), y1], [w + e(6), y1 - 4], [w + e(7), y0 + 4], [w - 4 + e(8), y0]], {
      f: (X, Y) => mix3(stimme(T, (fbm(X / 90 + s, Y / 2.6, 3, s) - 0.5) * 1.1 + (fbm(X / 130 + s, Y / 30, 2, s + 2) - 0.5) * 0.7 + 0.55 * glatt(y0 + 7, y0, Y) - 0.7 * glatt(y1 - 9, y1, Y)), hex('#5a3222'), 0.55 * glatt(0.5, 0.76, fbm(X / 34, Y / 14, 3, s + 5)) * glatt(w * 0.6, w, Math.abs(X))), rund: 3.2, glanz: 0.4, ao: 0.2, aoR: 2, win: 0,
    });
    // Kratzer und Hammerspuren, sparsam
    for (let q = 0; q < 7; q++) { const x = (r() - 0.5) * W * 0.94, Y = y0 + 4 + r() * (h - 11), l = 8 + r() * 26; b.wulst(glied([[x, Y, 0.3], [x + l * 0.5, Y + (r() - 0.5) * 2, 0.6], [x + l, Y + (r() - 0.5) * 3, 0.2]]), -0.6, 0.7, -0.22); }
    for (const q of [-1, 1]) for (const v of h > 50 ? [0.25, 0.75] : [0.5]) niete(b, q * (w - 13), y0 + (y1 - y0) * v, 4, stimme(T, 0.5), 0.9);
    y += h;
  });
  return backen(b);
}
/** Welle des Tors mit Zahnrädern an den Enden, Mitte (0, 0). */
function welle(W: number): Ebenen {
  const b = blatt(W, 30, 60, 20), w = W / 2 + 10;
  b.form(glied([[-w, 0, 9], [w, 0, 9]]), { f: fleck(E, 5, 16, 1.7), rund: 8, ao: 0.5, aoR: 5, win: 0, glanz: 0.7 });
  for (const v of [-4, 0, 4]) b.wulst(glied([[-w, v, 0.6], [w, v, 0.6]]), -0.9, 1, -0.4);
  for (const s of [-1, 1]) {
    const x = s * (w + 5);
    b.form(kurve(Array.from({ length: 20 }, (_v, i): Pt => { const a = (i / 20) * 6.283, r = i % 2 ? 14 : 17.6; return [x + Math.cos(a) * r * 0.62, Math.sin(a) * r, 1]; }), true, 2), { f: fleck(ton('#5a4a44', '#2b2422', '#8d7467'), 4, 5), rund: 3, glanz: 0.7, ao: 0.5, aoR: 4 });
    niete(b, x, 0, 5, stimme(E, 0.8), 1);
  }
  return backen(b);
}
/** Walze am unteren Ende, solange das Tor noch läuft. */
function walze(W: number, r: number): Ebenen {
  const b = blatt(W, 40, 40, 10), w = W / 2;
  b.form(glied([[-w - 4, 0, r], [w + 4, 0, r]]), { f: fleck(E, 4, 12, 1.6), rund: r * 0.95, ao: 0.6, aoR: 8, win: 0, glanz: 0.7 });
  for (const v of [-0.6, -0.1, 0.45]) b.wulst(glied([[-w, r * v, 0.8], [w, r * v, 0.8]]), -1, 1.2, -0.7);
  for (const s of [-1, 1]) niete(b, s * (w + 5), 0, r * 0.55, stimme(E, 0.5), 0.9);
  return backen(b);
}
function mast(h: number): Ebenen {
  const b = new Schildblatt(40, 10, h + 10, 2.4 * DICHTE);
  b.form(glied([[0, -4, 3.8], [0.8, h / 2, 4], [0, h + 4, 4.2]]), { f: (x, y) => stimme(E, (fbm(x / 2.6 + 3, y / 34, 3, 3) - 0.5) * 2.1), rund: 3.4, ao: 0, win: 1.57, glanz: 0.6 });
  for (let y = 14; y < h; y += 26) niete(b, 0, y, 1.8, stimme(E, 0.8));
  return backen(b);
}
const huelse = (): Ebenen => stueckchen(40, 26, 16, (b) => {
  b.form([[-7.6, -13], [7.6, -13], [8.6, 8], [-8.6, 8]], { f: fleck(E, 5, 5), rund: 3, glanz: 0.7, ao: 0.6, aoR: 4 });
  for (const y of [-11.4, 5.6]) b.form(glied([[-9.6, y, 2.3], [0, y + 1, 2.5], [9.6, y, 2.3]]), { f: stimme(E, 0.3), rund: 2, glanz: 0.9, ao: 0.6, aoR: 3 });
  for (const x of [-5, 5]) niete(b, x, -2.6, 1.7, stimme(E, 0.9));
});

const still = (male: () => Ebenen): Bewegung => ({ frames: 1, fps: 1, male });
export const platten: Stueck[] = [{
  id: 'anzeige/tafel-eisen', masstab: DICHTE,
  bewegungen: {
    tuch: still(() => lamellen(BREIT, VOLL)), 'tuch-flach': still(() => lamellen(BREIT, FLACH)),
    holz: still(() => welle(BREIT)),
    rolle: still(() => walze(BREIT, 12)),
    mast: still(() => mast(560)), huelse: still(huelse), ...balken(true),
  },
}];
