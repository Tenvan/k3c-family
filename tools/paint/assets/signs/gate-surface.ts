// Die großen Schilder vor den Gattern der Reittiere an der Oberfläche (B-1433): Königswald, Ägypten, Sengoku, Britannien. Auf dem Brett
// bleibt Platz für den Preis, den das Spiel aus `digits.ts` daraufsetzt. `zu` = die Tafel hängt eingerollt daran.
import { fbm, glied, hex, kurve, mix3, zufall, type Gl } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { bemoost, EISEN, GOLD, HOLZ, quer, stimme } from '../shared/build/materials';
import { balken } from '../shared/build/timber';
import { spiralzug } from '../things-worlds/carving';
import { GRAUSTEIN, LEDER, WAID } from './britannien';
import { LEIN, NACHT } from './forest';
import { BRONZE, flamme, fleck, LACK, niete, ring, rolle, ton, type Schildblatt } from './kit';
import { giebel, laterne } from './lantern';
import { KALK, kehle, LAPIS, PAPYRUS, sandfuss } from './nile';
import { bambus, JADE, lampion, SCHWARZ } from './sengoku';

export function waldGatter(b: Schildblatt, zu: boolean): void {
  for (const s of [-1, 1]) balken(b, [s * 34, 9], [s * 33, -92], 3.8, 12 + s);
  b.grund(kurve([[-40, -20, 1], [-40.6, -73, 1], [40, -74.4, 1], [40.8, -21, 1]], true, 4), { f: quer(5, HOLZ), rund: 2.4, ao: 0.55, aoR: 3, win: 0 });
  for (const y of [-56, -38]) b.wulst(glied([[-40, y, 0.7], [40, y - 0.8, 0.7]]), -0.9, 0.9, -0.5);
  // Dunkel gebeiztes Feld, darin Münze und Zahl
  b.platte(kurve([[-35, -25, 1], [-35.5, -68, 1], [35.1, -69, 1], [35.5, -26, 1]], true, 4), { f: (x, y) => mix3(hex('#1d2a26'), hex('#30423a'), fbm(x / 14, y / 3, 3, 4)), hoch: -0.9, fuge: 0.5 });
  if (zu) rolle(b, { x: 0, y: -84, w: 26, r: 7, tuch: LEIN, vorn: NACHT, borte: GOLD.g, band: hex('#33508a'), stab: HOLZ.d, seed: 5, zipfel: 5.4 });
  giebel(b, 0, -93, 46, 16, 2.8, HOLZ, 9);
  for (const s of [-1, 1]) for (const y of [-26, -68]) niete(b, s * 38, y, 1.2, stimme(EISEN, 0.4));
  laterne(b, 43, -91, 1.3, EISEN, [1, 0.68, 0.28], 130, 1.35);
  fussgras(b, -44, -22, 24, 3, 12); fussgras(b, 22, 44, 22, 8, 12);
}

export function nilGatter(b: Schildblatt, zu: boolean): void {
  const stein = fleck(KALK, 5, 7), schale = (x: number, y: number, s: number, r: number, k: number) => {
    b.form(kurve([[x - 8 * s, y - 6 * s, 1], [x - 5 * s, y - 1.6 * s], [x, y], [x + 5 * s, y - 1.6 * s], [x + 8 * s, y - 6 * s, 1]]), { f: fleck(BRONZE, 4), rund: 3, glanz: 0.8, ao: 0.5, aoR: 2 });
    flamme(b, x, y - 5 * s, 13 * s, 0.95); ring(b, x, y - 5.8 * s, 8 * s, 0.9 * s, stimme(GOLD, 0.2), 0.8); b.licht(x, y - 11 * s, r, k);
  };
  b.form(kurve([[-42, 8, 1], [-38.5, -74, 1], [38.5, -74, 1], [42, 8, 1]]), { f: stein, rund: 5, ao: 0.3 });
  b.grund(kurve([[-36.4, -25, 1], [-35, -66, 1], [35, -66, 1], [36.4, -25, 1]], true, 3), { f: (x, y) => mix3(hex('#4a3522'), hex('#6d4f30'), fbm(x / 6, y / 5, 3, 7)), rund: 2, flach: -0.8, ao: 0 });
  b.form([[-40.6, -9], [-40, -18], [40, -18], [40.6, -9]], { f: LAPIS.g, rund: 1.4, ao: 0.2, aoR: 1 });
  for (let i = -4; i <= 4; i++) b.strich([[i * 8 - 3, -10.6, 0.8], [i * 8, -16, 1], [i * 8 + 3, -10.6, 0.8]], stimme(GOLD, 0.4), { glanz: 0.6 });
  kehle(b, -74, 41, 12, stein);
  for (const s of [-1, 1]) b.form(kurve([[s * 28, -86, 1], [s * 35, -86, 1], [s * 40, -100, 1], [s * 33, -95], [s * 28, -94]]), { f: stein, rund: 2, ao: 0.4, aoR: 2 });
  if (zu) rolle(b, { x: 0, y: -96.5, w: 30, r: 7.4, tuch: PAPYRUS, borte: stimme(PAPYRUS, 0.8), band: LACK.g, stab: HOLZ.d, knauf: stimme(GOLD, 0.1), seed: 8, zipfel: 0, weben: 3 });
  sandfuss(b, 48, 9); schale(-47, 4, 1.2, 128, 1.35);
}

export function sengokuGatter(b: Schildblatt, zu: boolean): void {
  const dach = ton('#3a3532', '#1b1817', '#6d655e');
  for (const s of [-1, 1]) { balken(b, [s * 34, 9], [s * 34, -90], 3.4, 21 + s, { ton: LACK }); ring(b, s * 34, -12, 3.8, 1.5, SCHWARZ.g, 0.5); }
  b.grund(kurve([[-39.4, -19, 1], [-39.4, -72, 1], [39.4, -72, 1], [39.4, -19, 1]], true, 3), { f: (x, y) => stimme(SCHWARZ, (fbm(x / 18, y / 5, 3, 8) - 0.5) * 1.4), rund: 2.4, ao: 0.6, aoR: 3, glanz: 0.45, win: 0 });
  for (const q of [[[-36.6, -22, 0.8], [36.6, -22, 0.8]], [[-36.6, -69, 0.8], [36.6, -69, 0.8]], [[-36.6, -22, 0.8], [-36.6, -69, 0.8]], [[36.6, -22, 0.8], [36.6, -69, 0.8]]] as Gl[][]) b.strich(q, stimme(LACK, 0.2), { glanz: 0.4 });
  if (zu) rolle(b, { x: 0, y: -83, w: 25, r: 6.6, tuch: JADE, vorn: ton('#33463f', '#18231f', '#5f7a6a'), borte: hex('#e6d3a4'), band: LACK.g, stab: SCHWARZ.g, knauf: SCHWARZ.h, seed: 15, zipfel: 5 });
  giebel(b, 0, -91.5, 49, 15, 2.9, dach, 3, 1);
  b.strich([[-5, -107.4, 2], [5, -107.4, 2]], stimme(LACK, 0.1), { ao: 0.4, aoR: 1.4 });
  lampion(b, 45, -90, 1.2, 130, 1.45);
  bambus(b, -46, 6, 40, -5, 5); bambus(b, -41.5, 7, 27, -8, 6); fussgras(b, -44, -20, 14, 13, 9); fussgras(b, 20, 42, 14, 14, 9);
}

export function britannienGatter(b: Schildblatt, zu: boolean): void {
  const moos = (s: number, y0: number, y1: number, k = 0.75) => bemoost(fleck(GRAUSTEIN, s, 6), s, y0, y1, k), rune = (x: number, y: number, r: number, d: number, l: number) => {
    const z = spiralzug({ x, y, r, d, n: 2 }); b.strich(z.map(([X, Y, D]): Gl => [X - 0.4, Y - 0.5, D * 1.5]), hex('#1a2430'), { a: 0.85 }); b.form(glied(z), { f: hex('#7fc4ff'), rund: 0.6, ao: 0 }).leuchte([WAID[0] * l, WAID[1] * l, WAID[2] * l]);
  };
  const flechten = (n: number, w: number, h: number, seed: number) => { const r = zufall(seed); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 2 * w, y = -r() * h; b.strich([[x, y, 1.6], [x + (r() - 0.5) * 3, y + 2.2 + r() * 2, 0.6]], mix3(hex('#4d6130'), hex('#93a052'), r()), { nur: true, a: 0.8 }); } };
  b.form(kurve([[-41, 9, 1], [-42, -20], [-38.6, -62], [-34, -88], [-18, -101], [4, -105.6], [24, -98.4], [35.6, -84], [39.4, -58], [42, -18], [41, 9, 1]]), { f: moos(3, -40, 4), rund: 14, ao: 0.3 });
  b.wulst(glied([[-30, -90, 1.4], [-34, -60, 2.2], [-31, -22, 1.4]]), -0.7, 2, -0.3).wulst(glied([[28, -92, 1], [33, -70, 1.6], [31, -56, 1]]), -0.6, 1.6, -0.25);
  b.grund(kurve([[-35.4, -24], [-36, -62], [-32, -67], [32, -68], [35.8, -63], [36, -25], [32, -21], [-32, -20]], true, 5), { f: (x, y) => mix3(hex('#2c3336'), hex('#475055'), fbm(x / 7, y / 6, 3, 7)), rund: 3, flach: -1, ao: 0 });
  b.strich([[-35.4, -62, 1], [-32, -67, 1], [32, -68, 1], [35.6, -63, 1]], stimme(BRONZE, 0.1), { glanz: 0.7 }); b.strich([[-35.4, -24, 1], [-32, -20.4, 1], [32, -21, 1], [35.8, -25, 1]], stimme(BRONZE, -0.1), { glanz: 0.7 });
  flechten(70, 36, 98, 4);
  if (zu) rolle(b, { x: 0, y: -80, w: 27, r: 7, tuch: LEDER, borte: stimme(BRONZE, 0.3), band: stimme(BRONZE, 0), stab: HOLZ.d, knauf: stimme(BRONZE, 0.2), seed: 31, zipfel: 4.6 });
  rune(-25, -9, 6.6, 1, 0.9); rune(25, -9, 6.6, 1, 0.9); rune(0, -8.6, 6.6, 1, 0.9);
  b.licht(0, -8, 104, 1.1, undefined, WAID); b.licht(0, -46, 66, 0.35);
  fussgras(b, -50, 50, 60, 23, 13);
}
