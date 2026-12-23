// Pflanzen an den Häusern: Setzling, Kräuterstaude, hängendes Kräuterbündel, Topf, Beet, Flechtzaun.
import { glied, kurve, mix3, zufall, type RGB } from '../../core';
import { HOLZ, SEIL, stimme, type Ton } from '../shared/build/materials';
import type { Haus } from './sheet';
import { fleckig, GRUEN, maser, RINDE } from './tones';
import { stange } from './timber';

/** Ein Blatt: Spitzoval vom Ansatz (x, y) in Richtung w. */
function blatt(h: Haus, x: number, y: number, w: number, l: number, f: RGB, d = 0.3): void {
  const X = x + Math.cos(w) * l, Y = y + Math.sin(w) * l;
  h.strich([[x, y, 0.4], [(x + X) / 2, (y + Y) / 2, l * d], [X, Y, 0.3]], f, { rund: 1.2, ao: 0.28, aoR: 1.5, win: w });
}

/** Junger Baum mit Stütze: schlanker Stamm, Krone aus einzelnen Blättern. `t` färbt das Laub. */
export function setzling(h: Haus, x: number, y: number, hoch: number, s: number, t: Ton = GRUEN, breit = 0.3): void {
  const r = zufall(s), n = (r() - 0.5) * 4, my = y - hoch * 0.66, b = hoch * breit;
  stange(h, [[x + 4, y, 1.1], [x + 4, y - hoch * 0.52, 1]], s, HOLZ);
  stange(h, [[x, y + 1, 1.8], [x + n * 0.4, y - hoch * 0.4, 1.4], [x + n, y - hoch * 0.86, 0.6]], s + 1, RINDE);
  h.strich([[x - 1, y - hoch * 0.36, 1], [x + 5, y - hoch * 0.38, 1]], SEIL);
  for (let i = 0; i < 5; i++) {
    const q = i % 2 ? 1 : -1, v = y - hoch * (0.42 + i * 0.09);
    h.strich([[x + n * 0.5, v, 0.8], [x + q * b * 0.7, v - hoch * 0.1, 0.4]], RINDE.g);
  }
  const zahl = Math.round(hoch * b * 0.12) + 24;
  for (let i = 0; i < zahl; i++) {
    const lage = i / zahl, a = r() * 6.283, q = Math.sqrt(r()), X = x + n + Math.cos(a) * q * b, Y = my + Math.sin(a) * q * hoch * 0.33, oben = (my - Y) / (hoch * 0.33);
    blatt(h, X, Y, Math.atan2(Y - my + 5, X - x - n) + (r() - 0.5) * 1.2, 4 + r() * 3.4, stimme(t, -0.45 + lage * 1.3 + oben * 0.4 + (r() - 0.5) * 0.4), 0.34);
  }
}

/** Kräuterstaude im Beet; `bluete` setzt Tupfer obenauf. */
export function kraut(h: Haus, x: number, y: number, hoch: number, s: number, t: Ton = GRUEN, bluete?: RGB): void {
  const r = zufall(s);
  for (let i = 0; i < 13; i++) {
    const w = -1.57 + (r() - 0.5) * 1.9, l = hoch * (0.5 + r() * 0.55), X = x + Math.cos(w) * l * 0.7, Y = y + Math.sin(w) * l;
    h.strich([[x, y, 0.8], [(x + X) / 2, (y + Y) / 2 - 1, 0.7], [X, Y, 0.3]], stimme(t, -0.3), { ao: 0.2, aoR: 1 });
    for (const u of [0.5, 0.75, 1]) blatt(h, x + (X - x) * u, y + (Y - y) * u, w + (r() - 0.5) * 1.8, 3.4 + r() * 2.2, stimme(t, (r() - 0.2) * 1.4), 0.32);
    if (bluete && i % 2) h.strich([[X - 0.6, Y - 1, 1.3], [X + 0.6, Y - 1.2, 1.3]], mix3(bluete, [1, 1, 1], r() * 0.3), { ao: 0.2, aoR: 1 });
  }
}

/** Gebündelte Kräuter, kopfüber an einer Schnur. */
export function buendel(h: Haus, x: number, y: number, lang: number, s: number, t: Ton = GRUEN): void {
  const r = zufall(s);
  h.strich([[x, y - 5, 0.6], [x, y + 3, 0.6]], SEIL);
  for (let i = 0; i < 20; i++) {
    const w = 1.57 + (r() - 0.5) * 0.9, l = lang * (0.55 + r() * 0.45), X = x + Math.cos(w) * l, Y = y + Math.sin(w) * l;
    h.strich([[x, y, 0.8], [X, Y, 0.5]], stimme(t, -0.5), { ao: 0.2, aoR: 1 });
    blatt(h, x + (X - x) * 0.7, y + (Y - y) * 0.7, w + (r() - 0.5) * 1.3, 4 + r() * 2.4, stimme(t, (r() - 0.45) * 1.5), 0.32);
  }
  h.strich([[x - 2, y + 3.4, 1.2], [x + 2, y + 3.4, 1.2]], SEIL, { ao: 0.4, aoR: 1 });
}

/** Tontopf mit Rand. */
export function topf(h: Haus, x: number, y: number, b: number, s: number): void {
  const w = b / 2, ton: Ton = { g: [0.6, 0.33, 0.2], d: [0.34, 0.17, 0.11], h: [0.78, 0.49, 0.31] };
  h.form(kurve([[x - w * 0.66, y, 1], [x - w * 0.94, y - b * 0.72, 1], [x + w * 0.94, y - b * 0.72, 1], [x + w * 0.66, y, 1]], true, 3), { f: fleckig(ton, s, 6), rund: w * 0.7, ao: 0.5, aoR: 3, win: 0 });
  h.strich([[x - w, y - b * 0.76, 1.8], [x + w, y - b * 0.76, 1.8]], stimme(ton, 0.35), { ao: 0.5, aoR: 1.6 });
}

/** Hochbeet: dunkle Erde in einem Rahmen aus Brettern. */
export function beet(h: Haus, x0: number, x1: number, y: number, hoch: number, s: number, t: Ton = HOLZ): void {
  h.form(kurve([[x0 + 2, y - hoch + 2, 1], [(x0 + x1) / 2, y - hoch - 3], [x1 - 2, y - hoch + 2, 1], [x1 - 2, y, 1], [x0 + 2, y, 1]], true, 5), { f: fleckig({ g: [0.21, 0.15, 0.11], d: [0.1, 0.07, 0.05], h: [0.34, 0.25, 0.18] }, s, 5), rund: 3, ao: 0.5, aoR: 4 });
  for (let i = 0; i < Math.round(hoch / 6); i++) stange(h, [[x0, y - 3 - i * 6, 3], [x1, y - 3 - i * 6 + 0.5, 3]], s + i, t);
  for (const q of [x0 + 2, (x0 + x1) / 2, x1 - 2]) stange(h, [[q, y + 1, 2.4], [q, y - hoch - 2, 2.2]], s + q, t);
}

/** Flechtzaun aus Weidenruten zwischen Pflöcken. */
export function flechtzaun(h: Haus, x0: number, x1: number, y: number, hoch: number, s: number, t: Ton = HOLZ): void {
  const r = zufall(s), n = Math.max(2, Math.round((x1 - x0) / 13)), px = (i: number) => x0 + ((x1 - x0) * i) / n;
  for (let i = 0; i <= n; i++) stange(h, [[px(i), y + 1, 1.7], [px(i) + (r() - 0.5) * 2, y - hoch - 4 - r() * 4, 1.4]], s + i, t);
  for (let l = 0; l * 3.6 < hoch; l++) for (let i = 0; i < n; i++) {
    const v = y - 3 - l * 3.6 + (r() - 0.5), q = (i + l) % 2 ? 1.2 : -1.2;
    h.form(glied([[px(i) - 1, v, 1.3], [(px(i) + px(i + 1)) / 2, v + q, 1.6], [px(i + 1) + 1, v, 1.3]]), { f: maser(s + l * 9 + i, t, 0, (r() - 0.4) * 0.8), rund: 1.3, ao: 0.4, aoR: 1.4, win: 0 });
  }
}
