// Römischer Späher: blasses Gesicht im Schatten des Helms, Wangenklappe, Nackenschirm und roter Rosshaarkamm.
import { glied, hex, kurve, mix, mix3, zufall, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { stoff } from '../foes/tones';
import { blech, BLASS, BLASS_D, BRONZE, BRONZE_D, ROT, ROT_D, ROT_H, STAHL, STAHL_D } from './tones';

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 60, v: -4, l: 14 }, { u: 96, v: -5, l: 9 }];

/** Kamm als Bürste aus Rosshaar; `weh` legt ihn nach hinten. */
function kamm(b: Fellblatt, K: Abb, weh: number): void {
  const r = zufall(41), B = 24;
  const fuss = (t: number): [number, number] => [mix(74, -112, t), -122 - 34 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 46 * t ** 3];
  b.form(kurve(F([[84, -118], [30, -160], [-40, -160], [-100, -122], [-150, -40, 1], [-170 - weh, -112], [-120 - weh * 0.6, -196], [-30 - weh * 0.4, -232], [50, -214], [92, -170]], K)), { f: ROT_D, rund: 14, ao: 0.3, win: 1.6 });
  for (let q = 0; q < 2; q++) for (let i = 0; i < B; i++) {
    const t = (i + r()) / B, [x, y] = fuss(t), l = (62 + r() * 18) * (q ? 0.75 : 1), w = mix(0.62, 2.35, t) + (r() - 0.5) * 0.16 + weh * 0.004, bx = x + Math.cos(w) * l, by = y - Math.sin(w) * l;
    b.haar(G([[x, y, 10], [(x + bx) / 2, (y + by) / 2, 9], [bx - weh * 0.5, by + Math.abs(weh) * 0.1, 3]], K), mix3(ROT_D, ROT, 0.4 + r() * 0.6), mix3(ROT, ROT_H, r()), { nk: 0.7, lk: 0.85 + 0.15 * q });
  }
  b.form(glied(G([[80, -112, 9], [20, -148, 10], [-50, -146, 10], [-108, -104, 9]], K)), { f: blech(BRONZE, BRONZE_D, 5, K(0, 0)), rund: 9, ao: 0.4, aoR: 8 });
}

function gesicht(b: Fellblatt, K: Abb, maul: number): void {
  const f = stoff(BLASS, BLASS_D, 26, 31, K(0, 0)), t = maul * 14;
  b.feinform(kurve(F([[-10, -60], [92, -58], [100, -22], [98, 4], [128, 38], [106, 48], [104, 66], [96 - t * 0.2, 98 + t], [62 - t * 0.4, 122 + t], [16, 100], [-16, 40]], K)), { f, rund: 26, ao: 0.4, win: 1.2, lk: 0.86 });
  // Schatten unter dem Stirnschirm, eingefallene Wange, Mund
  b.feinform(kurve(F([[26, -52], [98, -50], [104, -6], [84, 14], [36, 12]], K)), { f: hex('#170d16'), rund: 10, ao: 0, lk: 0.45 }, 0.8);
  b.wulst(glied(G([[100, -8, 9], [120, 34, 10]], K)), 0.9, 9, 0.14).wulst(glied(G([[58, 40, 9], [70, 78, 8]], K)), -0.8, 9, -0.16);
  b.haar(G([[74, 70, 2], [94, 68 + t * 0.4, 5 + t * 0.4], [106, 68, 2]], K), hex('#2a1418'));
}

export function kopf(b: Fellblatt, K: Abb, maul: number, weh: number): void {
  const m = K(0, 0), stahl = blech(STAHL, STAHL_D, 12, m), bronze = blech(BRONZE, BRONZE_D, 15, m);
  // Nackenschirm in drei Rippen
  b.form(kurve(F([[-70, 20], [-104, 30], [-164, 84, 1], [-150, 104], [-84, 92], [-40, 78]], K)), { f: stahl, rund: 14, ao: 0.4, win: 0.5 });
  for (let i = 0; i < 2; i++) b.strich(G([[-60, 44 + i * 20, 4], [-104, 54 + i * 18, 5], [-146, 84 + i * 8, 3]], K), STAHL_D, { nur: true, ao: 0.2, aoR: 4 });
  gesicht(b, K, maul);
  kamm(b, K, weh);
  const haube: Pt[] = [[92, -46], [86, -98], [36, -138], [-36, -140], [-92, -104], [-112, -40], [-104, 34], [-60, 48], [-36, 0], [20, -30]];
  b.form(kurve(F(haube, K)), { f: stahl, rund: 50, ao: 0.5, win: 1.9, glanz: 0.35 });
  b.wulst(glied(G([[60, -92, 10], [0, -112, 13], [-64, -88, 10]], K)), 0.6, 12, 0.18);
  // Wangenklappe
  b.form(kurve(F([[-34, -14], [18, -18], [40, 12], [34, 44], [66, 74], [58, 108], [16, 118], [-18, 82], [-38, 34]], K)), { f: bronze, rund: 16, ao: 0.6, win: 1.3, glanz: 0.3 });
  b.wulst(glied(G([[-8, 16, 12], [8, 56, 12], [30, 88, 9]], K)), 0.8, 11, 0.14);
  b.form(glied(G([[-24, -14, 13], [-16, -10, 12]], K)), { f: BRONZE, rund: 9, ao: 0.4, aoR: 6, glanz: 0.5 });
  // Stirnband mit vorstehendem Schirm
  b.form(kurve(F([[-108, -36], [-30, -52], [60, -66], [128, -58, 1], [130, -42, 1], [60, -40], [-20, -26], [-104, -8]], K)), { f: bronze, rund: 10, ao: 0.5, aoR: 10, win: 0.1, glanz: 0.45 });
}
