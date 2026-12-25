// Elefant: Rumpf mit hoher Kuppe, Säulenbeine mit Zehennägeln, Schwanz mit Quaste; die Haut ist grau, warm bestäubt und voller Falten.
import { fbm, glatt, hex, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Abb } from '../king/chain';
import type { Figurenblatt } from '../king/sheet';
import type { Elefant, Saeule } from './elephantPose';

const HAUT = hex('#827c79');
const HAUT_H = hex('#b7aea4');
export const HAUT_D = hex('#4a4242');
const STAUB = hex('#a0764f');

/** Haut in Ruhelage: gewölkt, oben heller, Beine und Bauch mit rötlichem Staub. */
export function haut(x: number, y: number, k = 1): RGB {
  const n = fbm(x / 70 + 11, y / 60 + 11, 3, 5) - 0.5, f = fbm(x / 13, y / 7, 2, 9) - 0.5, c = mix3(HAUT, n > 0 ? HAUT_H : HAUT_D, Math.abs(n) * 1.1), d = mix3(c, STAUB, 0.26 * glatt(560, 940, y)), h = k * (1 + 0.16 * f + 0.1 * glatt(360, 120, y));
  return [d[0] * h, d[1] * h, d[2] * h];
}
const fern = (x: number, y: number): RGB => mix3(haut(x, y, 0.6), hex('#2b313c'), 0.36);

/** Feine Hautfalte. */
export const runzel = (b: Figurenblatt, m: Abb, p: Gl[], k = 1): void => {
  b.falte(p.map(([x, y, w]): Gl => [x, y, w * 1.4]), m, -0.5 * k, 4, -0.22 * k).zug(p, m, HAUT_D, { a: 0.38 * k, nur: true });
};

const RUMPF: Pt[] = [
  [180, 262], [204, 208], [262, 160], [346, 126], [450, 108], [560, 106], [670, 118], [760, 140], [840, 150], [910, 176], [968, 250], [980, 380], [954, 510], [900, 606], [820, 664],
  [700, 694], [560, 712], [430, 704], [320, 672], [236, 600], [184, 490], [164, 370],
];
export function rumpf(b: Figurenblatt, e: Elefant): void {
  const { R } = e, r = zufall(21);
  b.teil('rumpf').flaeche(RUMPF, R, { f: (X, Y) => haut(X, Y), rund: 130, win: (X, Y) => 0.2 + (Y - 400) / 900 + 0.3 * Math.sin(X / 90) });
  // Schulter, Rippenbogen, Flanke, Becken, Wirbelkamm
  b.falte([[800, 230, 40], [830, 380, 76], [800, 520, 60]], R, 0.6, 40, 0.1).falte([[712, 240, 14], [730, 420, 20], [716, 600, 14]], R, -0.6, 26, -0.18);
  b.falte([[420, 260, 16], [452, 440, 22], [420, 610, 16]], R, -0.7, 28, -0.2).falte([[290, 230, 50], [262, 380, 70], [280, 520, 50]], R, 0.55, 40, 0.1);
  b.falte([[230, 196, 10], [350, 136, 14], [560, 118, 14], [760, 150, 12]], R, 0.6, 14, 0.14).falte([[430, 696, 20], [580, 704, 24], [740, 680, 16]], R, -0.4, 24, -0.3);
  for (let i = 0; i < 46; i++) {
    const x = 210 + 700 * r(), y = 220 + 420 * r(), l = 26 + 40 * r(), s = (r() - 0.5) * 20;
    runzel(b, R, [[x, y, 1.2], [x + s, y + l * 0.5, 2.2], [x + s * 0.4, y + l, 0.9]], 0.7);
  }
  // Hängende Falten an Flanke und Keule
  for (let i = 0; i < 7; i++) runzel(b, R, [[420 + i * 7, 560 + i * 12, 1.4], [370 + i * 5, 590 + i * 13, 2.6], [320, 580 + i * 15, 1]], 0.9);
}

export function schwanz(b: Figurenblatt, e: Elefant): void {
  const r = zufall(22), m = e.schwanz;
  b.teil('rumpf').glied([[186, 256, 17], [166, 330, 13], [158, 430, 9], [156, 520, 8]], m, { f: (x, y) => haut(x, y, 0.85), rund: 10 });
  for (let i = 0; i < 26; i++) {
    const v = r() - 0.5;
    b.zug([[157 + v * 8, 500 + r() * 26, 4], [156 + v * 26, 552, 5], [152 + v * 34, 596 + 26 * r(), 0.8]], m, mix3(hex('#1c1718'), hex('#5a4a40'), r()));
  }
}

type Glied = [x: number, y: number, breite: number, k: number];
const VORN: Glied[] = [[800, 330, 92, 0], [802, 460, 92, 0], [796, 580, 78, 0], [794, 690, 63, 0], [802, 770, 59, 0.4], [802, 830, 55, 0.9], [800, 880, 53, 1.4], [802, 926, 54, 2]];
const HINTEN: Glied[] = [[286, 330, 100, 0], [288, 440, 112, 0], [306, 560, 98, 0.1], [328, 660, 78, 0.6], [312, 740, 62, 1], [292, 840, 53, 1], [286, 890, 52, 1.6], [288, 926, 54, 2]];

/** Umriss der Fußsäule um den Fußpunkt: nach unten leicht ausgestellt, unten eben. */
export const SOHLE: Pt[] = [[-42, -88], [40, -88], [54, -54], [64, -14], [63, 0, 1], [-60, 0, 1], [-62, -14], [-54, -54]];
/** Flache Sohle mit hellen Zehennägeln; das Beinglied endet darüber, sonst schaut seine runde Kappe unten heraus. */
function sohle(b: Figurenblatt, { fuss: [x, y], fw }: Saeule, lk: number, nah: boolean): void {
  const c = Math.cos(fw), s = Math.sin(fw), an = (u: number, v: number): [number, number] => [x + u * c - v * s, y + u * s + v * c];
  b.form(kurve(SOHLE.map(([u, v, e]): Pt => [...an(u, v), e])), { f: (X, Y) => (nah ? haut : fern)(X - x + 286, Y - y + 990, 0.92), rund: 48, lk, ao: 0, win: 1.5 + fw });
  b.strich([[...an(-58, -3), 3], [...an(60, -3), 3]], hex('#33291f'), { lk, a: 0.7 });
  for (const [u, w] of [[52, 8], [30, 11], [4, 11]]) b.form(kurve(([[-w, -4], [-w * 0.8, -20], [0, -25], [w * 0.8, -20], [w, -4]] as Pt[]).map(([a, v]): Pt => an(u + a, v))), { f: nah ? hex('#d8c4a2') : hex('#6c6258'), rund: 8, lk, ao: 0.4, aoR: 5, glanz: 0.3 });
}
function bein(b: Figurenblatt, B: Saeule, form: Glied[], nah: boolean, ruhe: number): void {
  const { kette } = B, G = (p: Glied[]): Gl[] => p.map(([x, y, w, k]) => [...kette.punkt(x, y, k), w]), E: Abb = (x, y) => [x, y], lk = nah ? 1 : 0.4;
  b.glied(G(form), E, { f: (X, Y) => (nah ? haut : fern)(...kette.ruhe(X, Y)), rund: 48, lk, ao: nah ? 0.42 : 0.2, aoR: 30, win: 1.5 + kette.d[1] });
  sohle(b, B, lk, nah);
  if (!nah) return;
  const [kx, ky] = form[4], r = zufall(ruhe), q = (u: number, v: number, w: number, k: number): Gl => [...kette.punkt(u, v, k), w];
  b.falte([q(kx + 20, ky - 40, 26, 0.3), q(kx + 24, ky + 10, 24, 0.7)], E, 0.55, 18, 0.1);
  // Ringfalten um Knie, Fessel und Schaft
  for (let i = 0; i < 17; i++) {
    const y = mix(500, 940, (i + r() * 0.6) / 17), k = y < ky ? glatt(ky - 100, ky, y) * 0.5 : 0.5 + 0.5 * glatt(ky, ky + 70, y) + glatt(900, 950, y), w = mix(74, 44, glatt(500, 860, y)), x = kx + (form === HINTEN ? mix(-10, -22, glatt(700, 860, y)) : 0), dy = 7 + 8 * r();
    runzel(b, E, [q(x - w * 0.9, y - dy, 1, k), q(x - w * 0.1, y + dy * 0.7, 2.6, k), q(x + w * 0.9, y - dy * 0.6, 1, k)], 0.95);
  }
}
export function hinterbein(b: Figurenblatt, B: Saeule, nah: boolean): void {
  bein(b.teil(nah ? 'hinterbein' : 'hinterbeinFern'), B, HINTEN, nah, 23);
}
export function vorderbein(b: Figurenblatt, B: Saeule, nah: boolean): void {
  bein(b.teil(nah ? 'vorderbein' : 'vorderbeinFern'), B, VORN, nah, 24);
}
