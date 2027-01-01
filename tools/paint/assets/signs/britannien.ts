// Britannien: bemooster Menhir, Bronzereif, Lederrolle, Runenlicht.
import { glied, hex, kurve, mix3, zufall, type Gl, type RGB } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { bemoost, HOLZ, stimme } from '../shared/build/materials';
import { spiralzug } from '../things-worlds/carving';
import { BRONZE, fleck, rolle, ton, type Schildblatt } from './kit';

export const LEDER = ton('#7a5233', '#3f281a', '#a87a50'), GRAUSTEIN = ton('#7f847f', '#474c4c', '#b2b6aa'), WAID: RGB = [0.36, 0.72, 1];

export function britannien(b: Schildblatt, zu: boolean): void {
  const moos = (s: number, y0: number, y1: number, k = 0.75) => bemoost(fleck(GRAUSTEIN, s, 6), s, y0, y1, k), rune = (x: number, y: number, r: number, d: number, l: number) => {
    const z = spiralzug({ x, y, r, d, n: 2 }); b.strich(z.map(([X, Y, D]): Gl => [X - 0.4, Y - 0.5, D * 1.5]), hex('#1a2430'), { a: 0.85 }); b.form(glied(z), { f: hex('#7fc4ff'), rund: 0.6, ao: 0 }).leuchte([WAID[0] * l, WAID[1] * l, WAID[2] * l]);
  };
  const flechten = (n: number, w: number, h: number, seed: number) => { const r = zufall(seed); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 2 * w, y = -r() * h; b.strich([[x, y, 1.6], [x + (r() - 0.5) * 3, y + 2.2 + r() * 2, 0.6]], mix3(hex('#4d6130'), hex('#93a052'), r()), { nur: true, a: 0.8 }); } };
  b.form(kurve([[-18, 8, 1], [-18.6, -10], [-17, -34], [-16, -47, 1], [-9, -53, 1], [2, -56, 1], [11, -61, 1], [16, -54, 1], [17.4, -34], [18.6, -10], [18, 8, 1]], true, 6), { f: moos(3, -26, 4), rund: 9, ao: 0.3 });
  b.wulst(glied([[-15, -46, 0.6], [-7, -49, 1], [10, -56, 0.6]]), 0.8, 1.4, 0.2);
  b.wulst(glied([[-8, -52, 1], [-5, -40, 1.6], [-8, -24, 1]]), -0.7, 1.4, -0.3);
  flechten(30, 15, 56, 4); rune(0.4, -15.4, 7.6, 1, 0.9);
  if (zu) rolle(b, { x: 0, y: -39, w: 13.4, r: 5.2, tuch: LEDER, borte: stimme(BRONZE, 0.3), band: stimme(BRONZE, 0), stab: HOLZ.d, knauf: stimme(BRONZE, 0.2), seed: 31, zipfel: 6 }); b.licht(0, -16, 62, 1.1, undefined, WAID);
  fussgras(b, -20, 20, 34, 23, 11);
}
