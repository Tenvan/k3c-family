// Behang der Tafel (Königswald): gewebtes Tuch mit doppelter Borte, gestickter Baumreihe und Fransen.
import { fbm, glatt, glied, hash2, hex, kurve, mix3, zufall, type Ebenen, type Gl, type RGB } from '../../core';
import { GOLD, stimme } from '../shared/build/materials';
import { ton } from './kit';
import { backen, blatt } from './light';

const TUCH = ton('#182a2e', '#0c1517', '#31504f');
/**
 * Gewebter Behang: Nachtwald und Fluss, Borte aus Goldfaden, unten eine gestickte Baumreihe; Ursprung = Mitte der Oberkante.
 * `flach` = halbe Bildhöhe: eine Borte dicht am Rand, damit die Schrift mindestens 28 Punkte behält.
 */
export function behang(W: number, H: number, flach = false): Ebenen {
  const b = blatt(W, H), w = W / 2, r = zufall(5);
  const webe = (x: number, y: number): RGB => { const n = fbm(x / 60, y / 40, 3, 3) - 0.5, faden = 0.05 * Math.sin(y * 2.3 + 2 * fbm(x / 20, y / 9, 2, 8)) + 0.04 * Math.sin(x * 2.1); return mix3(stimme(TUCH, n * 1.5 + faden * 2.2), hex('#16262b'), 0.25 + 0.3 * glatt(0, H, y)); };
  b.form(kurve([[-w, 0, 1], [w, 0, 1], [w - 2.4, H * 0.5], [w + 1.2, H, 1], [w * 0.5, H + 2.2], [0, H + 0.4], [-w * 0.5, H + 2.6], [-w - 1.6, H, 1], [-w + 2, H * 0.5]], true, 8), { f: webe, rund: 5, ao: 0, win: 0 });
  // Falten des hängenden Tuchs
  for (let i = 0; i < 9; i++) { const x = -w + ((i + 0.5 + (r() - 0.5) * 0.5) / 9) * W, l = H * (0.7 + 0.4 * r()), n = (r() - 0.5) * 18; b.wulst(glied([[x, 0, 4], [x + n * 0.5, l * 0.6, 10], [x + n, l, 3]]), i % 2 ? 0.8 : -0.8, 11, i % 2 ? 0.3 : -0.3); }
  for (let i = 0; i < Math.round(W / 74); i++) { const x = -w + 37 + i * 74; for (const [d, l] of [[-9, 34], [0, 52], [10, 30]]) b.wulst(glied([[x + d * 0.3, 0, 2], [x + d, l * 0.6, 3.4], [x + d * 1.7, l, 0.6]]), d ? -0.7 : 0.9, 3.4, d ? -0.34 : 0.3); }
  b.dunkle([[-w, 0], [w, 0], [w, 7], [-w, 7]], 0.55, 6);
  // Gestickte Baumreihe, kaum heller als der Grund
  for (let i = 0; i < 46; i++) { const x = -w + 24 + r() * (W - 48), h = 16 + 62 * r() * glatt(0.25, 1, Math.abs(x) / w) , y = H - 13; const f = mix3(hex('#1b3236'), hex('#2f4f4c'), r()); b.form([[x - h * 0.24, y], [x - h * 0.1, y - h * 0.42], [x - h * 0.15, y - h * 0.4], [x, y - h], [x + h * 0.15, y - h * 0.4], [x + h * 0.1, y - h * 0.42], [x + h * 0.24, y]], { f, rund: 1.4, ao: 0, a: 0.75, win: 1.2 }); }
  // Doppelte Borte: Goldfaden außen kräftig, innen fein und von Hand geführt
  const zug = (d: number, br: number, f: RGB, seed: number): void => { const l: Gl[] = [], q: [number, number][] = [[-w + d, d * 0.8 + 4], [w - d, d * 0.8 + 4], [w - d, H - d], [-w + d, H - d], [-w + d, d * 0.8 + 4]]; for (let s = 0; s < 4; s++) { const [x0, y0] = q[s], [x1, y1] = q[s + 1], n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 16); for (let i = 0; i < n; i++) { const t = i / n; l.push([x0 + (x1 - x0) * t + (hash2(i, seed + s) - 0.5) * 1.1, y0 + (y1 - y0) * t + (hash2(i, seed + s + 9) - 0.5) * 1.1, br * (0.8 + 0.4 * hash2(i, seed + 3))]); } } l.push(l[0]); b.form(glied(l, 2), { f, rund: 1.4, glanz: 0.7, ao: 0.5, aoR: 2.4 }); };
  b.strich([[-w + 3.4, 2, 2.6], [-w + 4.4, H * 0.5, 2.6], [-w + 2.4, H - 2, 2.6]], hex('#7d5a24'), { nur: true }); b.strich([[w - 3.4, 2, 2.6], [w - 4.4, H * 0.5, 2.6], [w - 2.4, H - 2, 2.6]], hex('#7d5a24'), { nur: true });
  if (flach) zug(6.5, 1.3, GOLD.g, 4); else { zug(8.5, 1.5, GOLD.g, 4); zug(13, 0.6, mix3(GOLD.g, TUCH.g, 0.45), 7); }
  // Fransen
  for (let i = 0; i < W / 5.4; i++) { const x = -w + 4 + i * 5.4 + (r() - 0.5) * 1.6, l = 8 + r() * 3.4; b.strich([[x, H - 0.6, 1.25], [x + (r() - 0.5) * 1.4, H + l * 0.6, 1.4], [x + (r() - 0.5) * 2.4, H + l, 0.5]], stimme(GOLD, -0.5 + r() * 0.9), { ao: 0.2, aoR: 1.4, glanz: 0.3 }); }
  return backen(b);
}
