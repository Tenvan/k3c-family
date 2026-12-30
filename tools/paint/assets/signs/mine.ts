// Mine: Stempel und Kappe mit Eisenband, Sackleinen, Grubenlampe.
import { hex, kurve } from '../../core';
import { EISEN, HOLZ_FRISCH, SEIL_D, stimme } from '../shared/build/materials';
import { balken } from '../shared/build/timber';
import { BRONZE, fleck, niete, rolle, ton, type Schildblatt } from './kit';
import { laterne } from './lantern';

const SACK = ton('#a58a5e', '#5f4c30', '#cdb486');

export function mine(b: Schildblatt, zu: boolean): void {
  const alt = ton('#7a5636', '#3c281a', '#b08455'), eisenband = (x: number, y: number, w: number) => { b.form([[x - w, y - 2.2], [x + w, y - 2.2], [x + w, y + 2.2], [x - w, y + 2.2]], { f: fleck(EISEN, 9, 4), rund: 1.4, glanz: 0.6, ao: 0.5, aoR: 1.6 }); niete(b, x, y, 1.1, stimme(EISEN, 0.7)); };
  balken(b, [-1, 8], [0, -59], 4.4, 33, { ton: alt });
  b.form(kurve([[-4.4, -58, 1], [-3, -62.6, 1], [4, -61.6, 1], [4.4, -58, 1]]), { f: stimme(HOLZ_FRISCH, 0.1), rund: 1.6, ao: 0 });
  eisenband(-0.6, -9, 5.4); eisenband(0, -53.6, 5.2);
  if (zu) rolle(b, { x: 0, y: -37.4, w: 14.6, r: 5.8, tuch: SACK, band: SEIL_D, stab: EISEN.g, knauf: stimme(EISEN, 0.5), borte: hex('#c94f2c'), seed: 51, zipfel: 9.6, weben: 1.6 });
  balken(b, [2, -50], [18, -54.6], 1.3, 5, { ton: EISEN });
  laterne(b, 17, -54, 1.12, BRONZE, [1, 0.72, 0.3], 84, 1.35);
  for (const [x, r, s] of [[-9, 4.6, 1], [7, 5.4, 2], [12.6, 3, 3], [-14, 2.8, 4]]) b.form(kurve([[x - r, 7], [x - r * 0.8, 2 - r * 0.6], [x, 3 - r * 1.3, 1], [x + r * 0.8, 2 - r * 0.4], [x + r, 7]]), { f: fleck(ton('#5d5048', '#2c2420', '#97826e'), s, 3), rund: 2.4, ao: 0.4, aoR: 2 });
}
