// Rückenbanner der Helden (B-1418): Meister aus dem Teehaus und Ritter der Tafelrunde tragen es im Kampf; Fußpunkt = Fuß der Figur, Blick nach rechts.
// Die Stange steckt hinter dem Rücken, das Spiel zeichnet das Banner vor der Figur und verdeckt so den Ansatz.
import { fbm, glied, kurve, type Pt } from '../../core';
import { GOLD, LEINEN, stimme, type Ton } from '../shared/build/materials';
import { Haus } from '../houses/sheet';
import { balken, stange } from '../houses/timber';
import { BAMBUS_ALT, LACK, ton } from '../houses-sengoku/stuffs';
import { EICHE } from '../houses-britannien/stuffs';
import { KOENIG } from '../houses-britannien/troops';
import { film } from './common';

const N = 10, WEISS = ton('#e6dcc6', '#a2937a', '#fffaea'), VIOLETT: Ton = ton('#5b3f7c', '#2c1c44', '#9474b8');
const kreis = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 20 }, (_v, i) => [x + Math.cos(i * 0.31416) * r, y + Math.sin(i * 0.31416) * r]);

/** Schmales, hohes Banner an der Stange mit violettem Rand und Kirschblüte. */
function meister(i: number): Haus {
  const h = new Haus(80, 190), t = (i / N) * 6.2832, w = (v: number) => Math.sin(v * 4.2 - t) * 2.6 * v, X = -10, oben = -172;
  stange(h, [[X + 2, -40, 1.7], [X - 4, oben, 1.3]], 5, BAMBUS_ALT);
  balken(h, [X - 27, oben + 5, X - 2, oben + 4], 1.1, 7, LACK);
  const tuch = (r: number): Pt[] => { const a: Pt[] = [], b: Pt[] = []; for (let k = 0; k <= 6; k++) { const v = k / 6, y = oben + 6 + r + v * (62 - 2 * r); a.push([X - 5 - r + v + w(v) * 0.3, y, k % 6 ? 0 : 1]); b.unshift([X - 26 + r + w(v), y, k % 6 ? 0 : 1]); } return [...a, ...b]; };
  h.form(kurve(tuch(0), true, 3), { f: (x, y) => stimme(VIOLETT, (fbm(x / 5, y / 8, 2, 3) - 0.5) + Math.sin(x * 0.4 + y * 0.09 - t) * 0.4), rund: 2, ao: 0.5, aoR: 3 }).leuchte([0.05, 0.03, 0.08]);
  h.form(kurve(tuch(2.6), true, 3), { f: (x, y) => stimme(WEISS, Math.sin(x * 0.4 + y * 0.09 - t) * 0.45), rund: 1.5, ao: 0 }).leuchte([0.13, 0.12, 0.1]);
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57, x = X - 15 + w(0.4) * 0.6, y = oben + 27; h.form(glied([[x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4, 1.2], [x + Math.cos(a) * 4.8, y + Math.sin(a) * 4.8, 2.3]]), { f: [0.78, 0.3, 0.42], rund: 1, ao: 0 }); }
  for (const v of [0.68, 0.84]) h.strich([[X - 20 + w(v), oben + 6 + v * 60, 1.4], [X - 10 + w(v) * 0.5, oben + 6 + v * 60 - 1, 1.4]], LACK.g);
  return h;
}

/** Lanze mit goldgesäumtem Schwalbenschwanz, darauf das goldene Rad der Tafelrunde. */
function ritter(i: number): Haus {
  const h = new Haus(80, 190), t = (i / N) * 6.2832, w = (v: number) => Math.sin(v * 4.6 - t) * 3.4 * v, X = -10, oben = -170;
  stange(h, [[X + 2, -40, 1.9], [X - 3, oben, 1.5]], 5, EICHE);
  h.form([[X - 6, oben + 2], [X - 3.2, oben - 13], [X, oben + 2]], { f: stimme(LEINEN, 0.8), rund: 1.4, glanz: 0.9, ao: 0.4, aoR: 2 });
  const tuch = (r: number): Pt[] => { const a: Pt[] = [], b: Pt[] = []; for (let k = 0; k <= 5; k++) { const v = k / 5; a.push([X - 4 - r - v * (35 - 2.6 * r), oben + 5 + r + w(v), k % 5 ? 0 : 1]); b.unshift([X - 4 - r - v * (35 - 2.6 * r), oben + 32 - r + w(v) + v * 2, k % 5 ? 0 : 1]); } return [...a, [X - 29, oben + 19 + w(0.7), 1], ...b]; };
  h.form(kurve(tuch(0), true, 3), { f: (x, y) => stimme(GOLD, 0.2 + Math.sin(x * 0.35 + y * 0.05 + t) * 0.4), rund: 2, ao: 0.5, aoR: 3, glanz: 0.4 }).leuchte([0.14, 0.09, 0.02]);
  h.form(kurve(tuch(2.4), true, 3), { f: (x, y) => stimme(KOENIG, Math.sin(x * 0.35 + y * 0.05 + t) * 0.5), rund: 1.5, ao: 0 }).leuchte([0.05, 0.08, 0.16]);
  const x = X - 15, y = oben + 18.5 + w(0.35);
  h.form(kreis(x, y, 8), { f: GOLD.h, rund: 1.4, ao: 0, glanz: 0.6 }).leuchte([0.3, 0.2, 0.06]).form(kreis(x, y, 5.8), { f: stimme(KOENIG, 0.2), rund: 1, ao: 0 });
  for (let k = 0; k < 4; k++) h.strich([[x - Math.cos(k * 0.7854) * 6.6, y - Math.sin(k * 0.7854) * 6.6, 0.9], [x + Math.cos(k * 0.7854) * 6.6, y + Math.sin(k * 0.7854) * 6.6, 0.9]], GOLD.h);
  return h;
}

export const helden = [film('objekte/banner-meister', 1, { stand: [N, 8, meister] }), film('objekte/banner-tafelritter', 1, { stand: [N, 8, ritter] })];
